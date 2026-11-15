#!/usr/bin/env node
// Kontrollerar ett World of Warcraft-addons översättningar mot de engelska texterna i koden.
// Läser Lua med samma tolk som check-addon.mjs (luaparse, Lua 5.1) och kör ingenting.
//
// Förutsätter mönstret i wow-maintain/references/translations.md: koden skriver L["Engelsk
// text"], och varje språk är en fil i mappen Locales (t.ex. Locales/deDE.lua) med en tabell
// { ["Engelsk text"] = "översättning", ... }. En fil som bara byter några texter ovanpå ett
// annat språk (t.ex. esMX ovanpå esES, med CopyTable) kontrolleras bara för de texter den har.
//
// Skriptet rapporterar:
//   ✖ fel:       syntaxfel, och %s/%d som inte står i samma ordning som i engelskan
//                (string.format ger då fel text eller ett felmeddelande i spelet)
//   ⚠ varningar: texter som saknas (de visas på engelska; addonets namn ur TOC-filen räknas
//                inte) och översättningar av texter som inte längre finns i koden (engelskan
//                har ändrats – översätt igen)
//   ℹ tips:      "Alt-click" översatt utan "Alt-" (ns.KeyText byter "Alt-" mot "Option-" på Mac)
//
// Användning:
//   node check-locales.mjs <addonmapp>          kontrollerar alla språk
//   node check-locales.mjs <addonmapp> --keys   skriver ut de engelska texterna, en per rad,
//                                               t.ex. som underlag för en ny översättning
// Slutkod 1 om något fel hittades, annars 0.

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const luaparse = require("./vendor/luaparse.cjs");

const args = process.argv.slice(2);
const target = args.find((arg) => !arg.startsWith("--"));
if (!target || !existsSync(resolve(target)) || !statSync(resolve(target)).isDirectory()) {
  console.error("Användning: node check-locales.mjs <addonmapp> [--keys]");
  process.exit(1);
}
const root = resolve(target);
const localesDir = join(root, "Locales");

// Alla .lua-filer utom bibliotek (Libs), dolda mappar och översättningarna.
function codeFiles(folder) {
  const result = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "Libs") continue;
    const full = join(folder, entry.name);
    if (entry.isDirectory()) {
      if (full !== localesDir) result.push(...codeFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".lua") && entry.name !== "Locales.lua") {
      result.push(full);
    }
  }
  return result.sort();
}

function parse(path) {
  return luaparse.parse(readFileSync(path, "utf8"), { luaVersion: "5.1", locations: true });
}

// Går igenom ett syntaxträd och anropar visit för varje nod.
function walk(node, visit) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) return node.forEach((child) => walk(child, visit));
  visit(node);
  for (const key of Object.keys(node)) if (key !== "loc") walk(node[key], visit);
}

// Strängens text som den står i källkoden, utan citattecken (t.ex. med \" kvar).
const rawText = (literal) => literal.raw.slice(1, -1);

// 1. De engelska texterna: varje L["..."] i koden.
const keys = new Map(); // text → första platsen
for (const path of codeFiles(root)) {
  let ast;
  try {
    ast = parse(path);
  } catch (error) {
    console.error(`Kunde inte läsa ${relative(root, path)}: ${error.message} (kör check-addon.mjs)`);
    continue;
  }
  walk(ast, (node) => {
    // L["..."] eller ns.L["..."]
    const isL = (node.base?.type === "Identifier" && node.base.name === "L")
      || (node.base?.type === "MemberExpression" && node.base.identifier.name === "L");
    if (node.type === "IndexExpression" && isL && node.index.type === "StringLiteral") {
      const text = rawText(node.index);
      if (!keys.has(text)) keys.set(text, `${relative(root, path)}:${node.loc.start.line}`);
    }
  });
}

if (args.includes("--keys")) {
  for (const text of keys.keys()) console.log(text);
  process.exit(0);
}

// Addonets namn (## Title i TOC-filen) översätts inte, så det räknas inte som saknat.
let title = null;
for (const name of readdirSync(root)) {
  if (!name.endsWith(".toc")) continue;
  const match = readFileSync(join(root, name), "utf8").match(/^##\s*Title:\s*(.+?)\s*$/m);
  if (match) title = match[1].replace(/\|c[0-9a-fA-F]{8}|\|r/g, "");
}

// 2. Översättningarna.
if (!existsSync(localesDir)) {
  console.log(`Ingen mapp Locales i ${relative(process.cwd(), root) || "."} – addonet har inga översättningar än.`);
  console.log(`Engelska texter i koden: ${keys.size}.`);
  process.exit(0);
}

const placeholders = (text) => (text.match(/%[sd]/g) || []).join(" ");
let errors = 0;
let warnings = 0;
let tips = 0;
const report = (kind, where, message) => {
  const mark = { fel: "✖ FEL     ", varning: "⚠ VARNING ", tips: "ℹ TIPS    " }[kind];
  console.log(`${mark} ${where}  ${message}`);
  if (kind === "fel") errors++;
  else if (kind === "varning") warnings++;
  else tips++;
};

const files = readdirSync(localesDir).filter((name) => name.endsWith(".lua")).sort();
const summary = [];
for (const name of files) {
  const file = `Locales${sep}${name}`;
  const source = readFileSync(join(localesDir, name), "utf8");
  let ast;
  try {
    ast = luaparse.parse(source, { luaVersion: "5.1", locations: true });
  } catch (error) {
    report("fel", file, `syntaxfel: ${error.message}`);
    continue;
  }
  const found = new Map(); // engelsk text → { value, line }
  walk(ast, (node) => {
    if (node.type === "TableKey" && node.key.type === "StringLiteral" && node.value.type === "StringLiteral") {
      found.set(rawText(node.key), { value: rawText(node.value), line: node.loc.start.line });
    }
  });
  const partial = /CopyTable/.test(source); // ändringar ovanpå ett annat språk
  for (const [text, { value, line }] of found) {
    const where = `${file}:${line}`;
    if (!keys.has(text)) {
      report("varning", where, `texten finns inte längre i koden: "${text}"`);
    }
    if (placeholders(text) !== placeholders(value)) {
      report("fel", where, `%s/%d skiljer sig: "${text}" (${placeholders(text) || "inga"}) → "${value}" (${placeholders(value) || "inga"})`);
    }
    if (/Alt-click/.test(text) && !/Alt-/.test(value)) {
      report("tips", where, `"Alt-" saknas, så Mac kan inte visa "Option-": "${value}"`);
    }
  }
  let missing = 0;
  if (!partial) {
    for (const [text, place] of keys) {
      if (!found.has(text) && text !== title) {
        missing++;
        report("varning", file, `saknas (visas på engelska): "${text}" (${place})`);
      }
    }
  }
  summary.push(`${name}: ${found.size} texter${partial ? " (ändringar ovanpå ett annat språk)" : `, ${missing} saknas`}`);
}

console.log("");
for (const line of summary) console.log(line);
console.log(`\nEngelska texter i koden: ${keys.size}. Klart: ${errors} fel, ${warnings} varningar, ${tips} tips.`);
process.exit(errors > 0 ? 1 : 0);
