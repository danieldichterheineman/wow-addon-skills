#!/usr/bin/env node
// Hittar oanvänd kod i ett World of Warcraft-addon, för städning. Läser Lua med samma tolk som
// check-addon.mjs (luaparse, Lua 5.1) och rapporterar:
//   1. medlemmar i addonets delade tabell (ns) som definieras men aldrig används
//   2. medlemmar som används men aldrig definieras (kan vara ett fel)
//   3. lokala variabler och funktioner som bara förekommer en gång (alltså oanvända)
// Skriptet kör inte koden och ändrar ingenting. Ett fynd är en fråga, inte ett facit: en
// funktion kan anropas av ett annat addon, och en variabel kan vara en mall för framtida
// bruk. Läs fynden innan något tas bort.
//
// Användning: node find-unused.mjs <addonmapp>
// Slutkod 0 (skriptet rapporterar bara).

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const luaparse = require("./vendor/luaparse.cjs");

const target = process.argv[2];
if (!target || !existsSync(resolve(target)) || !statSync(resolve(target)).isDirectory()) {
  console.error("Användning: node find-unused.mjs <addonmapp>");
  process.exit(1);
}
const root = resolve(target);

// Alla .lua-filer utom bibliotek (Libs) och dolda mappar.
function luaFiles(folder) {
  const result = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "Libs") continue;
    const full = join(folder, entry.name);
    if (entry.isDirectory()) result.push(...luaFiles(full));
    else if (entry.isFile() && entry.name.endsWith(".lua")) result.push(full);
  }
  return result.sort();
}

const defs = {};      // namn → [fil:rad]
const refs = {};      // namn → [fil:rad]
const locals = [];    // [fil, namn, rad]
const counts = {};    // fil → { namn → antal }

function analyze(path) {
  const file = relative(root, path);
  let ast;
  try {
    ast = luaparse.parse(readFileSync(path, "utf8"), { luaVersion: "5.1", locations: true });
  } catch (error) {
    console.error(`Kunde inte läsa ${file}: ${error.message}`);
    return;
  }
  counts[file] = {};
  const count = (name) => { counts[file][name] = (counts[file][name] || 0) + 1; };

  // Namnet på addonets delade tabell: andra värdet i "local addonName, ns = ...".
  let shared = "ns";
  for (const statement of ast.body) {
    if (statement.type === "LocalStatement" && statement.init.length > 0 && statement.init[0].type === "VarargLiteral"
      && statement.variables[1]) {
      shared = statement.variables[1].name;
      break;
    }
  }
  const isShared = (n) => n && n.type === "MemberExpression" && n.base && n.base.type === "Identifier"
    && n.base.name === shared;

  const line = (n) => (n.loc ? n.loc.start.line : 0);
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) { node.forEach(walk); return; }
    switch (node.type) {
      case "Identifier":
        count(node.name);
        return;
      case "MemberExpression":
        // Egenskapsnamnet (efter punkten) är ingen variabel.
        if (isShared(node)) (refs[node.identifier.name] ||= []).push(`${file}:${line(node)}`);
        walk(node.base);
        return;
      case "AssignmentStatement":
        node.variables.forEach((v) => {
          if (isShared(v)) {
            (defs[v.identifier.name] ||= []).push(`${file}:${line(v)}`);
            count(shared); // själva tabellen används
          } else {
            walk(v);
          }
        });
        walk(node.init);
        return;
      case "FunctionDeclaration":
        if (isShared(node.identifier)) {
          (defs[node.identifier.identifier.name] ||= []).push(`${file}:${line(node)}`);
          count(shared);
        } else if (node.identifier && node.identifier.type === "Identifier" && node.isLocal) {
          locals.push([file, node.identifier.name, line(node)]);
          count(node.identifier.name);
        } else if (node.identifier) {
          walk(node.identifier);
        }
        walk(node.parameters);
        walk(node.body);
        return;
      case "LocalStatement":
        node.variables.forEach((v) => locals.push([file, v.name, line(v)]));
        break;
      default:
        break;
    }
    for (const key of Object.keys(node)) {
      if (key !== "loc" && key !== "range") walk(node[key]);
    }
  };
  walk(ast);
}

const files = luaFiles(root);
if (files.length === 0) {
  console.error("Hittade inga .lua-filer.");
  process.exit(1);
}
files.forEach(analyze);

let found = 0;
const section = (title, lines) => {
  if (lines.length === 0) return;
  found += lines.length;
  console.log(`\n${title}`);
  lines.forEach((l) => console.log("  " + l));
};

section("Medlemmar i den delade tabellen som definieras men aldrig används:",
  Object.entries(defs).sort().filter(([name]) => !refs[name])
    .map(([name, where]) => `${name.padEnd(30)} ${where.join(", ")}`));
section("Medlemmar som används men aldrig definieras (kontrollera att de finns, t.ex. i ett annat addon):",
  Object.entries(refs).sort().filter(([name]) => !defs[name])
    .map(([name, where]) => `${name.padEnd(30)} ${where.slice(0, 3).join(", ")}`));
section("Lokala variabler och funktioner som bara förekommer en gång (oanvända):",
  locals.filter(([file, name]) => counts[file][name] === 1 && !name.startsWith("_"))
    .map(([file, name, row]) => `${file}:${row}  ${name}`));

console.log(found === 0 ? "\nInget oanvänt hittades." : "\nLäs fynden innan något tas bort: ett fynd är en fråga, inte ett facit.");
