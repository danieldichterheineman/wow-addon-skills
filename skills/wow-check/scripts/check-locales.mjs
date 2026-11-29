#!/usr/bin/env node
// Checks a World of Warcraft addon's translations against the English texts in the code.
// Reads Lua with the same parser as check-addon.mjs (luaparse, Lua 5.1) and runs nothing.
//
// Assumes the pattern in wow-maintain/references/translations.md: the code writes L["English
// text"], and every language is a file in the folder Locales (e.g. Locales/deDE.lua) with a table
// { ["English text"] = "translation", ... }. A file that only changes some texts on top of another
// language (e.g. esMX on top of esES, with CopyTable) is checked only for the texts it has.
//
// The script reports:
//   ✖ errors:   syntax errors, and %s/%d that are not in the same order as in the English
//               (string.format then gives the wrong text or an error message in the game)
//   ⚠ warnings: missing texts (they show in English; the addon's name from the TOC file does
//               not count) and translations of texts no longer in the code (the English has
//               changed – translate again)
//   ℹ tips:     "Alt-click" translated without "Alt-" (ns.KeyText replaces "Alt-" with "Option-" on a Mac)
//
// Usage:
//   node check-locales.mjs <addon folder>          checks all languages
//   node check-locales.mjs <addon folder> --keys   prints the English texts, one per line,
//                                                  e.g. as the basis for a new translation
// Exit code 1 if an error was found, otherwise 0.

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const luaparse = require("./vendor/luaparse.cjs");

const args = process.argv.slice(2);
const target = args.find((arg) => !arg.startsWith("--"));
if (!target || !existsSync(resolve(target)) || !statSync(resolve(target)).isDirectory()) {
  console.error("Usage: node check-locales.mjs <addon folder> [--keys]");
  process.exit(1);
}
const root = resolve(target);
const localesDir = join(root, "Locales");

// All .lua files except libraries (Libs), hidden folders and the translations.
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

// Walks a syntax tree and calls visit for every node.
function walk(node, visit) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) return node.forEach((child) => walk(child, visit));
  visit(node);
  for (const key of Object.keys(node)) if (key !== "loc") walk(node[key], visit);
}

// The string's text as it stands in the source code, without quotes (e.g. with \" kept).
const rawText = (literal) => literal.raw.slice(1, -1);

// 1. The English texts: every L["..."] in the code.
const keys = new Map(); // text → the first place
for (const path of codeFiles(root)) {
  let ast;
  try {
    ast = parse(path);
  } catch (error) {
    console.error(`Could not read ${relative(root, path)}: ${error.message} (run check-addon.mjs)`);
    continue;
  }
  walk(ast, (node) => {
    // L["..."] or ns.L["..."]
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

// The addon's name (## Title in the TOC file) is not translated, so it does not count as missing.
let title = null;
for (const name of readdirSync(root)) {
  if (!name.endsWith(".toc")) continue;
  const match = readFileSync(join(root, name), "utf8").match(/^##\s*Title:\s*(.+?)\s*$/m);
  if (match) title = match[1].replace(/\|c[0-9a-fA-F]{8}|\|r/g, "");
}

// 2. The translations.
if (!existsSync(localesDir)) {
  console.log(`No Locales folder in ${relative(process.cwd(), root) || "."} – the addon has no translations yet.`);
  console.log(`English texts in the code: ${keys.size}.`);
  process.exit(0);
}

const placeholders = (text) => (text.match(/%[sd]/g) || []).join(" ");
let errors = 0;
let warnings = 0;
let tips = 0;
const report = (kind, where, message) => {
  const mark = { error: "✖ ERROR  ", warning: "⚠ WARNING", tip: "ℹ TIP    " }[kind];
  console.log(`${mark} ${where}  ${message}`);
  if (kind === "error") errors++;
  else if (kind === "warning") warnings++;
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
    report("error", file, `syntax error: ${error.message}`);
    continue;
  }
  const found = new Map(); // English text → { value, line }
  walk(ast, (node) => {
    if (node.type === "TableKey" && node.key.type === "StringLiteral" && node.value.type === "StringLiteral") {
      found.set(rawText(node.key), { value: rawText(node.value), line: node.loc.start.line });
    }
  });
  const partial = /CopyTable/.test(source); // changes on top of another language
  for (const [text, { value, line }] of found) {
    const where = `${file}:${line}`;
    if (!keys.has(text)) {
      report("warning", where, `the text is no longer in the code: "${text}"`);
    }
    if (placeholders(text) !== placeholders(value)) {
      report("error", where, `%s/%d differ: "${text}" (${placeholders(text) || "none"}) → "${value}" (${placeholders(value) || "none"})`);
    }
    if (/Alt-click/.test(text) && !/Alt-/.test(value)) {
      report("tip", where, `"Alt-" is missing, so a Mac cannot show "Option-": "${value}"`);
    }
  }
  let missing = 0;
  if (!partial) {
    for (const [text, place] of keys) {
      if (!found.has(text) && text !== title) {
        missing++;
        report("warning", file, `missing (shown in English): "${text}" (${place})`);
      }
    }
  }
  summary.push(`${name}: ${found.size} texts${partial ? " (changes on top of another language)" : `, ${missing} missing`}`);
}

console.log("");
for (const line of summary) console.log(line);
console.log(`\nEnglish texts in the code: ${keys.size}. Done: ${errors} errors, ${warnings} warnings, ${tips} tips.`);
process.exit(errors > 0 ? 1 : 0);
