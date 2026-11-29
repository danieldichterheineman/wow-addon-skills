#!/usr/bin/env node
// Finds unused code in a World of Warcraft addon, for cleaning up. Reads Lua with the same parser as
// check-addon.mjs (luaparse, Lua 5.1) and reports:
//   1. members of the addon's shared table (ns) that are defined but never used
//   2. members that are used but never defined (may be an error)
//   3. local variables and functions that occur only once (that is, unused)
// The script does not run the code and changes nothing. A finding is a question, not a verdict: a
// function may be called by another addon, and a variable may be a template for future use. Read
// the findings before anything is removed.
//
// Usage: node find-unused.mjs <addon folder>
// Exit code 0 (the script only reports).

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const luaparse = require("./vendor/luaparse.cjs");

const target = process.argv[2];
if (!target || !existsSync(resolve(target)) || !statSync(resolve(target)).isDirectory()) {
  console.error("Usage: node find-unused.mjs <addon folder>");
  process.exit(1);
}
const root = resolve(target);

// All .lua files except libraries (Libs) and hidden folders.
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

const defs = {};      // name → [file:line]
const refs = {};      // name → [file:line]
const locals = [];    // [file, name, line]
const counts = {};    // file → { name → count }

function analyze(path) {
  const file = relative(root, path);
  let ast;
  try {
    ast = luaparse.parse(readFileSync(path, "utf8"), { luaVersion: "5.1", locations: true });
  } catch (error) {
    console.error(`Could not read ${file}: ${error.message}`);
    return;
  }
  counts[file] = {};
  const count = (name) => { counts[file][name] = (counts[file][name] || 0) + 1; };

  // The name of the addon's shared table: the second value in "local addonName, ns = ...".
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
        // The property name (after the dot) is not a variable.
        if (isShared(node)) (refs[node.identifier.name] ||= []).push(`${file}:${line(node)}`);
        walk(node.base);
        return;
      case "AssignmentStatement":
        node.variables.forEach((v) => {
          if (isShared(v)) {
            (defs[v.identifier.name] ||= []).push(`${file}:${line(v)}`);
            count(shared); // the table itself is used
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
  console.error("Found no .lua files.");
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

section("Members of the shared table that are defined but never used:",
  Object.entries(defs).sort().filter(([name]) => !refs[name])
    .map(([name, where]) => `${name.padEnd(30)} ${where.join(", ")}`));
section("Members that are used but never defined (check that they exist, e.g. in another addon):",
  Object.entries(refs).sort().filter(([name]) => !defs[name])
    .map(([name, where]) => `${name.padEnd(30)} ${where.slice(0, 3).join(", ")}`));
section("Local variables and functions that occur only once (unused):",
  locals.filter(([file, name]) => counts[file][name] === 1 && !name.startsWith("_"))
    .map(([file, name, row]) => `${file}:${row}  ${name}`));

console.log(found === 0 ? "\nNothing unused was found." : "\nRead the findings before anything is removed: a finding is a question, not a verdict.");
