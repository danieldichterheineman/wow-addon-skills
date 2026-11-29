#!/usr/bin/env node
// Reviews a World of Warcraft addon: the TOC file, the files it lists, syntax errors in Lua 5.1,
// accidental global variables, removed APIs, what Midnight blocks and code that
// makes the game's own buttons and windows the addon's ("taint").
// The Lua code is read with the parser luaparse (vendor/luaparse.cjs, MIT) without running it.
// The script finds common mistakes but does not replace a test in the game: logic errors and
// wrong use of APIs only show there.
//
// Usage: node check-addon.mjs <addon folder> [--release] [--apis] [--names]
// With --release it also checks what is needed to publish, e.g. on CurseForge.
// With --apis it lists all APIs, Blizzard tables, methods and events the addon uses.
// With --names it lists all names the addon makes global – what must be renamed in an
// own copy of someone else's addon.
// Exit code 0 = no errors, 1 = errors found, 2 = the folder could not be read.

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, basename, dirname, relative, resolve, sep } from "node:path";
import { createRequire } from "node:module";

// The Lua parser. If the file is missing the script falls back on a simpler rule of thumb.
let luaparse = null;
try {
  luaparse = createRequire(import.meta.url)("./vendor/luaparse.cjs");
} catch {
  luaparse = null;
}

const TOC_SUFFIXES = [
  "Mainline", "Classic", "Standard", "Forever", "Camelot", "Mists", "Cata", "Wrath",
  "TBC", "Vanilla", "Plunderstorm", "WoWLabs", "WoWHack",
];
const CLASSIC_SUFFIXES = ["Classic", "Mists", "Cata", "Wrath", "TBC", "Vanilla"];
// WoW Forever is called Camelot in Blizzard's code and belongs to the family _Mainline, like retail.
const FOREVER_SUFFIXES = ["Forever", "Camelot"];
const CATEGORIES = [
  "Action Bars", "Auctions", "Buffs & Debuffs", "Chat", "Collections", "Combat",
  "Data Broker", "Development Tools", "Dungeons & Raids", "Equipment",
  "Expansion Features", "Housing", "Inventory", "Libraries", "Loot", "Map", "Media",
  "Minigames", "Other", "Pet Battles", "Professions", "PvP", "Quests", "Roleplay",
  "UI Overhaul", "Unit Frames", "User Interface",
];
const TOC_VARIABLES = /\[(Family|Game|TextLocale|RegionalTextLocale)\]/i;
// Global functions that exist in Classic but were removed in retail in 11.0.2. They do not
// exist in WoW Forever either, which runs on the retail client (checked in 1.60.1).
const REMOVED_IN_RETAIL = {
  GetAddOnMetadata: "C_AddOns.GetAddOnMetadata",
  GetSpellInfo: "C_Spell.GetSpellInfo (returns a table)",
  UnitAura: "C_UnitAuras.GetAuraDataByIndex",
  InterfaceOptions_AddCategory: "Settings.RegisterAddOnCategory (Settings-API:t)",
  InterfaceOptionsFrame_OpenToCategory: "Settings.OpenToCategory(category:GetID())",
};
const SKIPPED_FOLDERS = new Set([".git", ".github", ".release", "node_modules"]);

const findings = [];
function report(level, file, line, message) {
  findings.push({ level, file, line, message });
}

// ---------------------------------------------------------------------------
// Helper functions
// ---------------------------------------------------------------------------

function listFiles(folder) {
  const result = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (SKIPPED_FOLDERS.has(entry.name)) continue;
    const full = join(folder, entry.name);
    if (entry.isDirectory()) result.push(...listFiles(full));
    else result.push(full);
  }
  return result;
}

// Compares paths ignoring case and slashes, as the game does on Windows.
function normalizePath(path) {
  return path.replace(/\\/g, "/").replace(/^\.\//, "").toLowerCase();
}

// Replaces comments (and the strings' content, if keepStrings is false) with
// spaces, but keeps line breaks so that the line numbers hold. Then the rest of
// the review can look at plain code.
function stripLua(source, keepStrings = false) {
  let out = "";
  let i = 0;
  const blank = (text) => text.replace(/[^\n]/g, " ");
  while (i < source.length) {
    const rest = source.slice(i);
    const longOpen = rest.match(/^\[(=*)\[/);
    if (rest.startsWith("--")) {
      const longComment = rest.slice(2).match(/^\[(=*)\[/);
      if (longComment) {
        const close = "]" + longComment[1] + "]";
        const end = source.indexOf(close, i + 2 + longComment[0].length);
        const stop = end === -1 ? source.length : end + close.length;
        out += blank(source.slice(i, stop));
        i = stop;
      } else {
        const end = source.indexOf("\n", i);
        const stop = end === -1 ? source.length : end;
        out += blank(source.slice(i, stop));
        i = stop;
      }
    } else if (longOpen) {
      const close = "]" + longOpen[1] + "]";
      const end = source.indexOf(close, i + longOpen[0].length);
      const stop = end === -1 ? source.length : end + close.length;
      out += keepStrings ? source.slice(i, stop) : '""' + blank(source.slice(i + 2, stop));
      i = stop;
    } else if (rest[0] === '"' || rest[0] === "'") {
      const quote = rest[0];
      let j = i + 1;
      while (j < source.length && source[j] !== quote && source[j] !== "\n") {
        j += source[j] === "\\" ? 2 : 1;
      }
      const stop = Math.min(j + 1, source.length);
      out += keepStrings ? source.slice(i, stop) : quote + blank(source.slice(i + 1, stop - 1)) + quote;
      i = stop;
    } else {
      out += source[i];
      i += 1;
    }
  }
  return out;
}

function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

// Which game version an Interface number applies to. Source: the page "TOC format" on
// warcraft.wiki.gg (november 2026).
// - retail: 110000 and up (The War Within and Midnight)
// - WoW Forever: version 1.60 and up, that is 16000–19999 (1.60.1 = 16001). Classic Era
//   is on 1.15 (115xx), so they are not mixed up.
// - Classic: the rest, e.g. 11509 (Vanilla) and 50504 (Mists), but also old
//   retail numbers such as 100207.
function clientOf(value) {
  const number = Number(value);
  if (number >= 110000) return "retail";
  if (number >= 16000 && number < 20000) return "forever";
  return "classic";
}

// The game versions in plain text for the heading, e.g. "retail and WoW Forever".
function describeClients(clients) {
  const labels = [];
  if (clients.has("retail")) labels.push("retail");
  if (clients.has("forever")) labels.push("WoW Forever");
  if (clients.has("classic")) labels.push(labels.length > 0 ? "Classic" : "Classic or an unknown version");
  if (labels.length === 0) return "unknown version";
  if (labels.length === 1) return labels[0];
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

// ---------------------------------------------------------------------------
// TOC-filer
// ---------------------------------------------------------------------------

function parseToc(path) {
  const raw = readFileSync(path);
  const result = {
    path,
    directives: {},
    files: [],
    hasBom: raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf,
  };
  const lines = raw.toString("utf8").replace(/^﻿/, "").split(/\r?\n/);
  let firstContentLine = null;
  lines.forEach((text, index) => {
    const lineNumber = index + 1;
    if (text.length > 1024) {
      report("warning", path, lineNumber, "The line is longer than 1024 characters – the game ignores the rest.");
    }
    const trimmed = text.trim();
    if (trimmed === "") return;
    if (firstContentLine === null) firstContentLine = { text: trimmed, lineNumber };
    if (text.startsWith("##")) {
      const match = text.match(/^##\s*([^:]+?)\s*:\s*(.*)$/);
      if (!match) {
        report("warning", path, lineNumber, "The line starts with ## but has no colon – it is not read as a directive.");
        return;
      }
      const key = match[1].replace(/\s*\[[^\]]*\]\s*$/, "");
      const value = match[2].replace(/(\s*\[[^\]]*\])+\s*$/, "").trim();
      (result.directives[key] ||= []).push({ value, lineNumber });
    } else if (text.startsWith("#")) {
      // kommentar
    } else {
      const file = trimmed.replace(/(\s*\[[^\]]*\s[^\]]*\])+\s*$/, "").trim();
      result.files.push({ file, lineNumber });
    }
  });
  if (firstContentLine && firstContentLine.text.startsWith("#") && !firstContentLine.text.startsWith("##")) {
    report("warning", path, firstContentLine.lineNumber,
      "The first line is a comment. In 12.0.7 that made the game skip all directives – start with ## Interface:.");
  }
  if (result.hasBom) {
    report("info", path, 1, "The file starts with a BOM. Preferably save as UTF-8 without BOM.");
  }
  return result;
}

function directive(toc, key) {
  const entries = toc.directives[key];
  return entries ? entries[entries.length - 1] : undefined;
}

function listDirective(toc, key) {
  return (toc.directives[key] || []).flatMap((entry) =>
    entry.value.split(",").map((name) => name.trim()).filter(Boolean));
}

function checkToc(toc, addonFolder, addonName, existing) {
  const path = toc.path;
  const interfaceEntry = directive(toc, "Interface");
  const clients = new Set();
  if (!interfaceEntry) {
    report("error", path, 1, "## Interface: is missing – the game does not know which version the addon is built for.");
  } else {
    const values = interfaceEntry.value.split(",").map((value) => value.trim());
    for (const value of values) {
      if (!/^\d{5,6}$/.test(value)) {
        report("error", path, interfaceEntry.lineNumber, `The Interface value "${value}" is not a number like 120105.`);
      } else {
        clients.add(clientOf(value));
      }
    }
  }
  // A TOC file with a game version in its name is read only by that game version.
  const suffix = basename(path, ".toc").slice(addonName.length + 1).toLowerCase();
  const hasSuffix = (names) => names.some((name) => name.toLowerCase() === suffix);
  if (hasSuffix(CLASSIC_SUFFIXES)) {
    clients.clear();
    clients.add("classic");
  } else if (hasSuffix(FOREVER_SUFFIXES)) {
    if (clients.size > 0 && !clients.has("forever")) {
      report("warning", path, interfaceEntry.lineNumber,
        `Only WoW Forever reads this TOC file, but ## Interface: ${interfaceEntry.value} is not a Forever number (such as 16001). The game then shows the addon as out of date.`);
    }
    clients.clear();
    clients.add("forever");
  } else if (clients.size === 0) {
    clients.add("retail"); // unknown version: review as retail, the most common
  }

  if (!directive(toc, "Title")) report("error", path, 1, "## Title: is missing – the addon gets no name in the addon list.");
  if (!directive(toc, "Notes")) report("warning", path, 1, "## Notes: is missing – no description in the addon list.");
  if (!directive(toc, "Version")) report("warning", path, 1, "## Version: is missing.");
  if (!directive(toc, "Author")) report("info", path, 1, "## Author: is missing.");

  const category = directive(toc, "Category");
  if (!category) {
    report("info", path, 1, "## Category: is missing – the addon ends up without a category in the addon list.");
  } else if (!CATEGORIES.includes(category.value)) {
    report("warning", path, category.lineNumber,
      `The category "${category.value}" is not among the recommended ones (see the page Addon Categories on warcraft.wiki.gg).`);
  }

  if (toc.files.length === 0) report("error", path, 1, "The TOC file lists no files – the addon does nothing.");
  for (const { file, lineNumber } of toc.files) {
    if (TOC_VARIABLES.test(file)) {
      report("info", path, lineNumber, `"${file}" contains a variable – check yourself that the files exist.`);
      continue;
    }
    if (!/\.(lua|xml)$/i.test(file)) {
      report("warning", path, lineNumber, `"${file}" is neither .lua nor .xml – only such files should be listed.`);
    }
    const match = existing.get(normalizePath(file));
    if (!match) {
      report("error", path, lineNumber, `The file "${file}" does not exist in the addon folder.`);
    } else if (match.relative !== file.replace(/\\/g, "/")) {
      report("warning", path, lineNumber,
        `"${file}" is spelled "${match.relative}" on disk. Use exactly the same spelling.`);
    }
  }

  return { clients };
}

// Files an XML file loads through <Script file="..."/> and <Include file="..."/>.
function xmlIncludes(xmlPath, addonFolder) {
  const included = [];
  let text;
  try {
    text = readFileSync(xmlPath, "utf8");
  } catch {
    return included;
  }
  const pattern = /<(?:Script|Include)\b[^>]*\bfile\s*=\s*"([^"]+)"/gi;
  for (const match of text.matchAll(pattern)) {
    const full = join(dirname(xmlPath), match[1].replace(/\\/g, "/"));
    included.push(normalizePath(relative(addonFolder, full).split(sep).join("/")));
  }
  return included;
}

// ---------------------------------------------------------------------------
// Lua-filer
// ---------------------------------------------------------------------------

// Makes the parser's error messages easier to understand. The original stays in parentheses.
const SYNTAX_HINTS = [
  [/'end' expected/, "an end is missing – a function, if, for or while is not closed"],
  [/'then' expected/, "then is missing after if or elseif"],
  [/'do' expected/, "do is missing after for or while"],
  [/'\)' expected/, "a closing parenthesis ) is missing"],
  [/'\}' expected/, "a closing brace } is missing"],
  [/'\]' expected/, "a closing bracket ] is missing"],
  [/'=' expected/, "Lua expected an = here – often a misspelled word or something that does not exist in Lua 5.1"],
  [/unfinished string/, "a string lacks its closing quote"],
  [/unfinished long (string|comment)/, "a long string or comment is not closed with ]]"],
  [/<expression> expected/, "a value is missing, or here is a character that does not exist in Lua 5.1"],
  [/unexpected symbol/, "a character in the wrong place"],
  [/<name> expected/, "a name is missing"],
];

function describeSyntaxError(error) {
  const original = String(error.message || error).replace(/^\[\d+:\d+\]\s*/, "");
  const hint = SYNTAX_HINTS.find(([pattern]) => pattern.test(original));
  const column = error.column !== undefined ? ` (tecken ${error.column + 1})` : "";
  return `Syntax error${column}: ${hint ? hint[1] : "the code cannot be read"}. (${original})`;
}

function isAllowedGlobal(name, context) {
  return context.allowedGlobals.has(name) ||
    /^SLASH_[A-Z0-9_]+\d+$/.test(name) ||
    /^BINDING_(HEADER|NAME|CATEGORY)_\w+$/.test(name);
}

// Walks the parser's tree and finds every assignment to a global variable and
// every global function. Reads of globals (e.g. print) are allowed and do not count.
function checkGlobalsFromTree(path, tree, context) {
  const visit = (node) => {
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (!node || typeof node !== "object") return;
    if (node.type === "AssignmentStatement") {
      for (const variable of node.variables) {
        if (variable.type === "Identifier" && !variable.isLocal && !isAllowedGlobal(variable.name, context)) {
          report("warning", path, variable.loc.start.line,
            `"${variable.name}" becomes a global variable. Write local in front, or put it in ns.`);
        }
      }
    } else if (node.type === "FunctionDeclaration" && !node.isLocal && node.identifier &&
        node.identifier.type === "Identifier" && !node.identifier.isLocal &&
        !isAllowedGlobal(node.identifier.name, context)) {
      report("warning", path, node.identifier.loc.start.line,
        `The function "${node.identifier.name}" becomes global. Write local function, or put it in ns.`);
    }
    for (const [key, value] of Object.entries(node)) {
      if (key !== "loc" && key !== "range" && value && typeof value === "object") visit(value);
    }
  };
  visit(tree.body);
}

// Finds names read as globals but declared with local further down in the file, e.g. a
// function that calls the helper updateMarker before the line "local function updateMarker".
// Lua decides at compile time whether a name is local: everything above the declaration reads the
// global variable, which is nil in the game. The error only shows when the code runs.
function checkEarlyLocals(path, tree) {
  // Declarations at the file's top level: name → lines where they are declared.
  const declarations = new Map();
  const declare = (identifier) => {
    if (!identifier || identifier.type !== "Identifier") return;
    if (!declarations.has(identifier.name)) declarations.set(identifier.name, []);
    declarations.get(identifier.name).push(identifier.loc.start.line);
  };
  for (const statement of tree.body) {
    if (statement.type === "LocalStatement") statement.variables.forEach(declare);
    else if (statement.type === "FunctionDeclaration" && statement.isLocal) declare(statement.identifier);
  }
  if (declarations.size === 0) return;

  const reported = new Set();
  const visit = (node, skip) => {
    if (Array.isArray(node)) {
      node.forEach((child) => visit(child, skip));
      return;
    }
    if (!node || typeof node !== "object") return;
    // Assignments to globals are already reported by checkGlobalsFromTree.
    if (node.type === "Identifier" && node.isLocal === false && !skip.has(node)) {
      const line = node.loc.start.line;
      const later = (declarations.get(node.name) || []).find((declared) => declared > line);
      const key = `${node.name}:${line}`;
      if (later && !reported.has(key)) {
        reported.add(key);
        report("warning", path, line,
          `"${node.name}" is used before the local declaration on line ${later} and is nil in the game ` +
          `– declare it higher up or as \`local ${node.name}\` first.`);
      }
    }
    const targets = new Set();
    if (node.type === "AssignmentStatement") node.variables.forEach((variable) => targets.add(variable));
    if (node.type === "FunctionDeclaration" && node.identifier) targets.add(node.identifier);
    for (const [key, value] of Object.entries(node)) {
      if (key !== "loc" && key !== "range" && value && typeof value === "object") visit(value, targets);
    }
  };
  visit(tree.body, new Set());
}

// The standard libraries in Lua 5.1. They are not WoW APIs and are not listed by --apis.
const LUA_BUILTINS = new Set([
  "assert", "collectgarbage", "error", "getfenv", "getmetatable", "ipairs", "load", "loadstring",
  "next", "pairs", "pcall", "rawequal", "rawget", "rawset", "select", "setfenv", "setmetatable",
  "tonumber", "tostring", "type", "unpack", "xpcall", "_G",
  "string", "table", "math", "coroutine", "bit", "os", "debug",
]);
const EVENT_FUNCTIONS = new Set(["RegisterEvent", "RegisterUnitEvent", "UnregisterEvent"]);
// String methods such as ("text"):format() – Lua, not WoW.
const STRING_METHODS = new Set([
  "byte", "char", "find", "format", "gmatch", "gsub", "len", "lower", "match", "rep", "reverse",
  "sub", "upper",
]);

// The name of a chain such as C_Timer.After, if it starts with a global variable.
function globalChain(node) {
  if (node.type === "Identifier") return node.isLocal ? null : node.name;
  if (node.type === "MemberExpression" && node.indexer === ".") {
    const base = globalChain(node.base);
    return base ? `${base}.${node.identifier.name}` : null;
  }
  return null;
}

function remember(map, name, path, line) {
  const entry = map.get(name);
  if (entry) entry.count += 1;
  else map.set(name, { count: 1, path, line });
}

// Collects calls, methods, Blizzard tables and events for --apis.
// Collects names the addon makes global: for --names, and so that --apis does not show
// the addon's own functions as if they were Blizzard's.
function collectNames(path, tree, names) {
  const literal = (node) => (node && node.type === "StringLiteral" ? node.raw.replace(/^["']|["']$/g, "") : null);
  const visit = (node) => {
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (!node || typeof node !== "object") return;
    const line = node.loc ? node.loc.start.line : 0;
    if (node.type === "AssignmentStatement") {
      node.variables.forEach((variable, index) => {
        if (variable.type === "Identifier" && !variable.isLocal) {
          if (/^SLASH_/.test(variable.name)) {
            const command = literal(node.init[index]);
            remember(names.slash, command ? `${variable.name} = "${command}"` : variable.name, path, line);
          } else {
            remember(names.globals, variable.name, path, line);
          }
        } else if (variable.type === "IndexExpression" && variable.base.type === "Identifier" && literal(variable.index)) {
          if (variable.base.name === "SlashCmdList") remember(names.slash, `SlashCmdList["${literal(variable.index)}"]`, path, line);
          if (variable.base.name === "_G") remember(names.globals, literal(variable.index), path, line);
        } else if (variable.type === "MemberExpression" && variable.indexer === "." && variable.base.type === "Identifier") {
          if (variable.base.name === "SlashCmdList") remember(names.slash, `SlashCmdList.${variable.identifier.name}`, path, line);
          if (variable.base.name === "_G") remember(names.globals, variable.identifier.name, path, line);
        }
      });
    } else if (node.type === "FunctionDeclaration" && !node.isLocal && node.identifier &&
        node.identifier.type === "Identifier" && !node.identifier.isLocal) {
      remember(names.globals, node.identifier.name, path, line);
    } else if (node.type === "CallExpression" || node.type === "StringCallExpression") {
      const callee = node.base;
      const functionName = callee.type === "Identifier" ? callee.name
        : callee.type === "MemberExpression" ? callee.identifier.name : null;
      const args = node.arguments || (node.argument ? [node.argument] : []);
      if (functionName === "CreateFrame" && literal(args[1]) && !literal(args[1]).startsWith("$")) {
        remember(names.frames, literal(args[1]), path, line);
      }
      if (functionName === "RegisterAddonMessagePrefix" && literal(args[0])) {
        remember(names.prefixes, literal(args[0]), path, line);
      }
    }
    for (const [key, value] of Object.entries(node)) {
      if (key !== "loc" && key !== "range" && value && typeof value === "object") visit(value);
    }
  };
  visit(tree.body);
}

// Named frames and key bindings in XML files.
function collectXmlNames(path, names) {
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return;
  }
  text = text.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, " "));
  for (const match of text.matchAll(/<(\w+)\b[^>]*?\sname\s*=\s*"([^"]+)"/g)) {
    const [, tag, name] = match;
    if (name.startsWith("$")) continue; // relativt namn, t.ex. $parentTitle
    remember(tag === "Binding" ? names.bindings : names.frames, name, path, lineOf(text, match.index));
  }
}

function collectApis(path, tree, apis) {
  const visit = (node) => {
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (!node || typeof node !== "object") return;
    const line = node.loc ? node.loc.start.line : 0;
    if (["CallExpression", "StringCallExpression", "TableCallExpression"].includes(node.type)) {
      const callee = node.base;
      const args = node.arguments || (node.argument ? [node.argument] : []);
      if (callee.type === "MemberExpression" && callee.indexer === ":") {
        const owner = globalChain(callee.base);
        const method = callee.identifier.name;
        if (owner || !STRING_METHODS.has(method)) {
          remember(apis.methods, owner ? `${owner}:${method}` : `:${method}`, path, line);
        }
      } else {
        const name = globalChain(callee);
        if (name && !LUA_BUILTINS.has(name.split(".")[0])) remember(apis.calls, name, path, line);
      }
      const functionName = callee.type === "MemberExpression" ? callee.identifier.name
        : callee.type === "Identifier" ? callee.name : null;
      const first = Array.isArray(args) ? args[0] : args;
      if (EVENT_FUNCTIONS.has(functionName) && first && first.type === "StringLiteral") {
        remember(apis.events, first.raw.replace(/^["']|["']$/g, ""), path, line);
      }
    } else if (node.type === "MemberExpression" && node.indexer === "." &&
        node.base.type === "Identifier" && !node.base.isLocal &&
        ["Enum", "Constants"].includes(node.base.name)) {
      remember(apis.tables, `${node.base.name}.${node.identifier.name}`, path, line);
    }
    for (const [key, value] of Object.entries(node)) {
      if (key !== "loc" && key !== "range" && value && typeof value === "object") visit(value);
    }
  };
  visit(tree.body);
}

// ---------------------------------------------------------------------------
// Taint: code that makes the game's own parts the addon's
// ---------------------------------------------------------------------------
// When the addon's code creates or changes something the game's own code later uses, the
// game counts it as the addon's ("tainted"). The game then refuses to do protected things with it, e.g.
// use an item or open a window in combat, and shows "blocked from an action".
// Every rule here builds on an error seen in the game or in Blizzard's source code – see
// the skill wow-combat-and-taint.

// Functions that open the game's bags. The game builds the bag's slots when it opens, and if the
// addon does it the slots become the addon's.
const BAG_OPENERS = new Set([
  "OpenAllBags", "ToggleAllBags", "OpenBag", "ToggleBag", "OpenBackpack", "ToggleBackpack",
  "OpenAllBagsMatchingContext",
]);
// The game's tables that addons may write into.
const WRITABLE_GAME_TABLES = new Set(["SlashCmdList", "UISpecialFrames", "_G"]);

function checkTaint(path, tree, ownGlobals) {
  const isOwn = (name) => ownGlobals.has(name) || LUA_BUILTINS.has(name) ||
    /^(SLASH_|BINDING_)/.test(name);
  // The root of a chain such as Frame.Field.Other, if it is a global variable.
  const globalRoot = (node) => {
    let current = node;
    while (current && (current.type === "MemberExpression" || current.type === "IndexExpression")) current = current.base;
    return current && current.type === "Identifier" && !current.isLocal ? current.name : null;
  };
  const describe = (node) => {
    if (node.type === "Identifier") return node.name;
    if (node.type === "MemberExpression") return `${describe(node.base)}${node.indexer}${node.identifier.name}`;
    if (node.type === "IndexExpression") return `${describe(node.base)}[...]`;
    return "?";
  };
  let secureButtonNoted = false;
  const visit = (node) => {
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (!node || typeof node !== "object") return;
    const line = node.loc ? node.loc.start.line : 0;
    if (node.type === "CallExpression") {
      const callee = node.base;
      const args = node.arguments || [];
      const text = (index) => (args[index] && args[index].type === "StringLiteral"
        ? args[index].raw.replace(/^["']|["']$/g, "") : null);
      if (callee.type === "Identifier" && !callee.isLocal) {
        if (BAG_OPENERS.has(callee.name)) {
          report("warning", path, line,
            `${callee.name} opens the game's bag from the addon's code. The game then builds the bag's slots in the addon's name and can later block clicks on items (e.g. disenchant). Let a secure button click the game's own bag button – see the skill wow-combat-and-taint.`);
        } else if (callee.name === "StaticPopup_Show") {
          report("warning", path, line,
            "StaticPopup is shared with the game's own questions, and an addon that shows its question there can get the game's questions blocked. Build an own box – see wow-ui-frames/references/dialogs.md.");
        } else if (callee.name === "RegisterGameMenuEscHandler") {
          report("warning", path, line,
            "RegisterGameMenuEscHandler puts the addon's function in a list the game's protected code reads when Esc is pressed, and the game can then block its own menu. Close windows with UISpecialFrames instead.");
        } else if (callee.name === "CreateFrame" && !secureButtonNoted && /Secure\w*Template/.test(text(3) || "")) {
          secureButtonNoted = true;
          report("info", path, line,
            "A secure frame: change its attributes, position and visibility only outside combat, and do not put it in a window the game moves or shows – see the skill wow-combat-and-taint.");
        }
      } else if (callee.type === "MemberExpression" && callee.indexer === ":") {
        const owner = globalRoot(callee.base);
        const method = callee.identifier.name;
        if (owner === "HelpTip" && method === "Show") {
          report("warning", path, line,
            "HelpTip:Show borrows the game's shared tip boxes, which the game's own code also shows and hides. Create own boxes from the template HelpTipTemplate – see the skill wow-combat-and-taint.");
        } else if (method === "SetScript" && owner && !isOwn(owner) && callee.base.type !== "CallExpression") {
          report("warning", path, line,
            `SetScript on the game's frame ${describe(callee.base)} replaces the game's own code${text(0) ? ` for ${text(0)}` : ""}. Use HookScript, which runs the addon's code after the game's.`);
        }
      }
    } else if (node.type === "AssignmentStatement") {
      node.variables.forEach((variable, index) => {
        if (variable.type !== "MemberExpression" && variable.type !== "IndexExpression") return;
        const root = globalRoot(variable);
        if (!root || isOwn(root) || WRITABLE_GAME_TABLES.has(root)) return;
        const value = node.init[index];
        if (root === "StaticPopupDialogs") {
          report("warning", path, line,
            "StaticPopupDialogs is shared with the game's own questions, and an addon that puts its question there can get the game's questions blocked. Build an own box – see wow-ui-frames/references/dialogs.md.");
        } else if (value && value.type === "FunctionDeclaration") {
          report("warning", path, line,
            `${describe(variable)} is overwritten with an own function. Never overwrite the game's functions – use hooksecurefunc or HookScript.`);
        } else {
          report("info", path, line,
            `${describe(variable)} is a field in the game's own table. The value becomes the addon's, and the game's code that reads it can be blocked (taint). Keep it in the addon's own table if possible.`);
        }
      });
    }
    for (const [key, value] of Object.entries(node)) {
      if (key !== "loc" && key !== "range" && value && typeof value === "object") visit(value);
    }
  };
  visit(tree.body);
}

function checkLua(path, context) {
  const source = readFileSync(path, "utf8");
  const code = stripLua(source);
  const codeWithStrings = stripLua(source, true);

  // The syntax, with the same grammar as WoW (Lua 5.1).
  let tree = null;
  if (luaparse) {
    try {
      tree = luaparse.parse(source.replace(/^\uFEFF/, ""), { luaVersion: "5.1", scope: true, locations: true });
    } catch (error) {
      report("error", path, error.line || 0, describeSyntaxError(error));
      report("info", path, 0, "Global variables in the file are checked once the syntax error is fixed.");
    }
  }

  const syntax = [
    [/\bgoto\b/g, "goto does not exist in Lua 5.1."],
    [/::[A-Za-z_]\w*::/g, "Labels (::name::) do not exist in Lua 5.1."],
    [/\/\//g, "Integer division (//) does not exist in Lua 5.1 – use math.floor(a / b)."],
    [/<<|>>/g, "Bit shifts do not exist in Lua 5.1 – use bit.lshift/bit.rshift."],
    [/&/g, "& does not exist in Lua 5.1 – use bit.band."],
    [/\|/g, "| does not exist in Lua 5.1 – use bit.bor (in strings | is a color code and fine)."],
    [/~(?!=)/g, "~ does not exist in Lua 5.1 – use bit.bxor or bit.bnot."],
  ];
  for (const [pattern, message] of syntax) {
    for (const match of code.matchAll(pattern)) {
      report("error", path, lineOf(code, match.index), message);
    }
  }
  for (const match of code.matchAll(/\btable\.unpack\b/g)) {
    report("warning", path, lineOf(code, match.index), "Use unpack instead of table.unpack (Lua 5.1).");
  }

  if (context.isRetail) {
    for (const match of codeWithStrings.matchAll(/RegisterEvent\s*\(\s*["']COMBAT_LOG_EVENT(_UNFILTERED)?["']/g)) {
      report("error", path, lineOf(codeWithStrings, match.index),
        "The combat log is blocked for addons since Midnight, also in WoW Forever – registering the event gives an error.");
    }
    for (const [name, replacement] of Object.entries(REMOVED_IN_RETAIL)) {
      const pattern = new RegExp(`(^|[^.:\\w])${name}\\s*\\(`, "g");
      for (const match of code.matchAll(pattern)) {
        report("error", path, lineOf(code, match.index + match[1].length),
          `${name} does not exist in retail or WoW Forever – use ${replacement}.`);
      }
    }
  }

  for (const match of code.matchAll(/\bSendChatMessage\s*\(/g)) {
    report("info", path, lineOf(code, match.index),
      "SendChatMessage sends text to other players. Make sure it never happens automatically or often.");
  }
  for (const match of codeWithStrings.matchAll(/["']OnUpdate["']/g)) {
    report("info", path, lineOf(codeWithStrings, match.index),
      "OnUpdate runs every frame. Limit how often the code does something, or use C_Timer.");
  }

  const isLibrary = context.isLibraryFile(path);
  if (tree) {
    // Libraries in Libs/ define globals on purpose (e.g. LibStub) and are not checked.
    if (!isLibrary) checkGlobalsFromTree(path, tree, context);
    if (!isLibrary) checkEarlyLocals(path, tree);
    if (context.apis) collectApis(path, tree, context.apis);
    if (!isLibrary) {
      collectNames(path, tree, context.ownNames);
      context.trees.push({ path, tree });
    }
    if (context.names && !context.isLibraryFile(path)) collectNames(path, tree, context.names);
  }
  else if (!luaparse && !isLibrary) checkGlobalsByRule(path, code, context);
  // On a syntax error the check of globals is skipped – fix the syntax first.
  return code;
}

// Fallback if the parser is missing: looks for assignments to names that are never declared
// local in the file. A rule of thumb – it only sees assignments at the start of a line.
function checkGlobalsByRule(path, code, context) {
  const declared = new Set(["_G", "self"]);
  const addNames = (list) => list.split(",").map((name) => name.trim())
    .filter((name) => /^[A-Za-z_]\w*$/.test(name)).forEach((name) => declared.add(name));

  for (const match of code.matchAll(/\blocal\s+function\s+([A-Za-z_]\w*)/g)) declared.add(match[1]);
  for (const match of code.matchAll(/\blocal\s+(?!function\b)([A-Za-z_][\w\s,]*?)(?=\s*(?:=|;|\n|$))/g)) addNames(match[1]);
  for (const match of code.matchAll(/\bfunction\b[^(\n]*\(([^)]*)\)/g)) addNames(match[1].replace("...", ""));
  for (const match of code.matchAll(/\bfor\s+([A-Za-z_][\w\s,]*?)\s+in\b/g)) addNames(match[1]);
  for (const match of code.matchAll(/\bfor\s+([A-Za-z_]\w*)\s*=/g)) declared.add(match[1]);

  const isAllowed = (name) => declared.has(name) || isAllowedGlobal(name, context);

  // Lines inside a table ({ name = value }) are fields, not variables, and are skipped.
  let braceDepth = 0;
  const lines = code.split("\n");
  lines.forEach((text, index) => {
    const depthAtStart = braceDepth;
    braceDepth += (text.match(/\{/g) || []).length - (text.match(/\}/g) || []).length;
    if (depthAtStart > 0) return;
    const assignment = text.match(/^\s*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*=(?!=)/);
    if (assignment && !/^\s*(local|return|if|elseif|while|until|and|or|not)\b/.test(text)) {
      for (const name of assignment[1].split(",").map((part) => part.trim())) {
        if (!isAllowed(name)) {
          report("warning", path, index + 1,
            `"${name}" probably becomes a global variable. Add local, or put it in ns.`);
        }
      }
    }
    const globalFunction = text.match(/^\s*function\s+([A-Za-z_]\w*)\s*\(/);
    if (globalFunction && !isAllowed(globalFunction[1])) {
      report("warning", path, index + 1,
        `The function "${globalFunction[1]}" becomes global. Write local function, or put it in ns.`);
    }
  });
}

// ---------------------------------------------------------------------------
// Huvudprogram
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const releaseMode = args.includes("--release");
const apisMode = args.includes("--apis");
const namesMode = args.includes("--names");
const target = args.find((arg) => !arg.startsWith("--"));
if (!target) {
  console.error("Usage: node check-addon.mjs <addon folder> [--release] [--apis] [--names]");
  process.exit(2);
}
const addonFolder = resolve(target);
if (!existsSync(addonFolder) || !statSync(addonFolder).isDirectory()) {
  console.error(`Cannot find a folder: ${addonFolder}`);
  process.exit(2);
}
const addonName = basename(addonFolder);
const allFiles = listFiles(addonFolder);
const existing = new Map(allFiles.map((full) => {
  const rel = relative(addonFolder, full).split(sep).join("/");
  return [normalizePath(rel), { full, relative: rel }];
}));

// TOC-filerna
const tocPaths = allFiles.filter((full) => dirname(full) === addonFolder && full.toLowerCase().endsWith(".toc"));
const validTocs = [];
for (const tocPath of tocPaths) {
  const name = basename(tocPath, ".toc");
  const valid = name === addonName ||
    TOC_SUFFIXES.some((suffix) => name === `${addonName}_${suffix}`);
  if (valid) validTocs.push(tocPath);
  else report("warning", tocPath, 1,
    `The TOC file is not named "${addonName}.toc" or "${addonName}_<GameVersion>.toc" – the game does not read it. The folder and the TOC file must have the same name.`);
}
if (validTocs.length === 0) {
  report("error", addonFolder, 0, `No TOC file named "${addonName}.toc" – the game does not find the addon.`);
}

const tocs = validTocs.map(parseToc);
const context = {
  clients: new Set(), // "retail", "forever" and "classic", according to the TOC files
  isRetail: false, // the retail checks apply (retail or WoW Forever)
  allowedGlobals: new Set(),
  apis: apisMode ? { calls: new Map(), methods: new Map(), tables: new Map(), events: new Map() } : null,
  names: apisMode || namesMode
    ? { globals: new Map(), slash: new Map(), frames: new Map(), prefixes: new Map(), bindings: new Map() }
    : null,
  // The addon's own global names and read files, for the taint check after all files have been read.
  ownNames: { globals: new Map(), slash: new Map(), frames: new Map(), prefixes: new Map(), bindings: new Map() },
  trees: [],
  // Libraries (e.g. LibStub and Ace3 in Libs/) are built to be shared and are not renamed.
  isLibraryFile: (path) => /(^|\/)libs?\//i.test(relative(addonFolder, path).split(sep).join("/")),
};
const listed = new Set();
for (const toc of tocs) {
  const { clients } = checkToc(toc, addonFolder, addonName, existing);
  clients.forEach((client) => context.clients.add(client));
  for (const key of ["SavedVariables", "SavedVariablesPerCharacter"]) {
    listDirective(toc, key).forEach((name) => context.allowedGlobals.add(name));
  }
  for (const key of ["AddonCompartmentFunc", "AddonCompartmentFuncOnEnter", "AddonCompartmentFuncOnLeave"]) {
    listDirective(toc, key).forEach((name) => context.allowedGlobals.add(name));
  }
  for (const { file } of toc.files) {
    const normalized = normalizePath(file);
    listed.add(normalized);
    const match = existing.get(normalized);
    if (match && /\.xml$/i.test(file)) xmlIncludes(match.full, addonFolder).forEach((name) => listed.add(name));
  }
}
// WoW Forever runs on the retail client, so the retail checks apply there too.
context.isRetail = context.clients.has("retail") || context.clients.has("forever");

// Lua-filerna
const luaFiles = allFiles.filter((full) => full.toLowerCase().endsWith(".lua"));
let allCode = "";
for (const luaFile of luaFiles) allCode += "\n" + checkLua(luaFile, context);
for (const xmlFile of allFiles.filter((full) => full.toLowerCase().endsWith(".xml"))) {
  if (context.isLibraryFile(xmlFile)) continue;
  collectXmlNames(xmlFile, context.ownNames);
  if (context.names) collectXmlNames(xmlFile, context.names);
}

// Taint: needs all of the addon's own names, so it runs when all files have been read.
const ownGlobals = new Set([...context.allowedGlobals, ...context.ownNames.globals.keys(),
  ...context.ownNames.frames.keys()]);
for (const { path, tree } of context.trees) checkTaint(path, tree, ownGlobals);

// Files that exist but are not loaded
for (const [normalized, { full, relative: rel }] of existing) {
  if (!/\.(lua|xml)$/i.test(rel)) continue;
  if (normalized === "bindings.xml") continue; // laddas automatiskt
  if (!listed.has(normalized)) {
    report("warning", full, 0, `"${rel}" is not in the TOC file (or in an XML file the TOC file loads) – it is never loaded.`);
  }
}

// SavedVariables and the addon compartment
for (const toc of tocs) {
  for (const key of ["SavedVariables", "SavedVariablesPerCharacter"]) {
    for (const name of listDirective(toc, key)) {
      if (!new RegExp(`\\b${name}\\b`).test(allCode)) {
        report("warning", toc.path, toc.directives[key][0].lineNumber,
          `${key} "${name}" is not used in any Lua file.`);
      }
    }
  }
  for (const key of ["AddonCompartmentFunc", "AddonCompartmentFuncOnEnter", "AddonCompartmentFuncOnLeave"]) {
    for (const name of listDirective(toc, key)) {
      const defined = new RegExp(`(^|\\n)\\s*function\\s+${name}\\s*\\(|(^|\\n)\\s*${name}\\s*=\\s*function`).test(allCode);
      if (!defined) {
        report("error", toc.path, toc.directives[key][0].lineNumber,
          `${key} points to "${name}", but no global function with that name exists.`);
      }
    }
  }
}

// Template placeholders left behind
for (const full of allFiles) {
  if (!/\.(lua|xml|toc|md)$/i.test(full)) continue;
  readFileSync(full, "utf8").split("\n").forEach((text, index) => {
    if (/\{\{[A-Z_]+\}\}/.test(text)) report("error", full, index + 1, "A template placeholder ({{...}}) is left.");
  });
}

// Release mode: what CurseForge and the players need
if (releaseMode) {
  const rootFiles = new Set(readdirSync(addonFolder));
  const findRoot = (names) => names.find((name) => rootFiles.has(name));
  const mainToc = tocs.find((toc) => basename(toc.path) === `${addonName}.toc`) || tocs[0];

  if (!findRoot(["LICENSE", "LICENSE.md", "LICENSE.txt"])) {
    report("warning", addonFolder, 0,
      "LICENSE is missing. Choose a license on CurseForge and put the same license in the folder, e.g. MIT.");
  }

  const changelogName = findRoot(["CHANGELOG.md", "CHANGELOG.txt", "CHANGELOG"]);
  const changelog = changelogName ? readFileSync(join(addonFolder, changelogName), "utf8") : null;
  if (!changelog) {
    report("error", addonFolder, 0, "CHANGELOG.md is missing. CurseForge requires a changelog for every file.");
  } else if (/^#+\s*Unreleased\b/im.test(changelog)) {
    report("warning", join(addonFolder, changelogName), 0,
      "The changelog still has the heading Unreleased. Replace it with the version number before the version is released.");
  }

  if (mainToc) {
    const versionEntry = directive(mainToc, "Version");
    if (!versionEntry) {
      report("error", mainToc.path, 1, "## Version: is missing – every release needs a version number.");
    } else if (versionEntry.value.includes("@project-version@")) {
      report("info", mainToc.path, versionEntry.lineNumber,
        "The version is set by the BigWigs packager from the tag. Do not build the zip file by hand.");
    } else if (changelog && !changelog.includes(versionEntry.value)) {
      report("error", join(addonFolder, changelogName), 0,
        `The changelog does not mention version ${versionEntry.value} from the TOC file.`);
    }

    const title = directive(mainToc, "Title");
    if (title) {
      const plain = title.value.replace(/\|c[0-9a-fA-F]{8}|\|r/g, "");
      if (/\b(wow|warcraft|addons?)\b/i.test(plain) || /\d+\.\d+/.test(plain)) {
        report("warning", mainToc.path, title.lineNumber,
          `The title "${plain}" contains the game's name, the word addon or a version number. CurseForge does not approve such project names.`);
      }
    }

    const projectId = directive(mainToc, "X-Curse-Project-ID");
    if (projectId && !/^\d+$/.test(projectId.value)) {
      report("error", mainToc.path, projectId.lineNumber,
        `X-Curse-Project-ID "${projectId.value}" should be the project's id from CurseForge – digits only.`);
    }
  }

  for (const full of allFiles) {
    const rel = relative(addonFolder, full).split(sep).join("/");
    if (/^WTF\//i.test(rel) || /(^|\/)SavedVariables\//i.test(rel)) {
      report("error", full, 0, "Saved game data (WTF, SavedVariables) is in the addon folder and must not be published.");
    } else if (/\.zip$/i.test(rel)) {
      report("warning", full, 0, "A zip file is in the addon folder. Put built files in .release/ instead.");
    }
  }

  if (rootFiles.has(".pkgmeta")) {
    const pkgmeta = readFileSync(join(addonFolder, ".pkgmeta"), "utf8");
    for (const name of ["AGENTS.md", "CLAUDE.md"].filter((file) => rootFiles.has(file))) {
      const escaped = name.replace(".", "\\.");
      if (!new RegExp(`^\\s*-\\s*["']?${escaped}["']?\\s*$`, "m").test(pkgmeta)) {
        report("warning", join(addonFolder, ".pkgmeta"), 0,
          `${name} is not under ignore: in .pkgmeta and would go to the players.`);
      }
    }
  }
}

if (!luaparse) {
  report("info", addonFolder, 0,
    "The Lua parser (vendor/luaparse.cjs) is missing, so the syntax is not checked and globals are only checked with a rule of thumb.");
}

// Output
const symbols = { error: "✖ ERROR", warning: "⚠ WARNING", info: "ℹ TIP" };
const order = { error: 0, warning: 1, info: 2 };
findings.sort((a, b) => order[a.level] - order[b.level] || a.file.localeCompare(b.file) || a.line - b.line);
console.log(`Reviewing ${addonName} (${describeClients(context.clients)}` +
  `${releaseMode ? ", release mode" : ""})\n`);
for (const { level, file, line, message } of findings) {
  const where = relative(addonFolder, file) || addonName;
  console.log(`${symbols[level]}  ${where}${line ? `:${line}` : ""}  ${message}`);
}
const count = (level) => findings.filter((finding) => finding.level === level).length;
if (context.apis) {
  // The addon's own global functions and variables are not Blizzard APIs.
  for (const name of context.allowedGlobals) context.apis.calls.delete(name);
  for (const name of context.names.globals.keys()) context.apis.calls.delete(name);
  const sections = [
    ["Functions and namespaces", context.apis.calls],
    ["Methods (on frames and other objects)", context.apis.methods],
    ["Enum and Constants", context.apis.tables],
    ["Events", context.apis.events],
  ];
  console.log("\nAPIs and events the addon uses – verify them with wow-api-lookup:");
  if (!luaparse) console.log("  (needs the Lua parser in vendor/luaparse.cjs)");
  for (const [title, map] of sections) {
    if (map.size === 0) continue;
    console.log(`\n  ${title} (${map.size}):`);
    for (const [name, { count: uses, path, line }] of [...map].sort(([a], [b]) => a.localeCompare(b))) {
      console.log(`    ${name}  ×${uses}  (first in ${relative(addonFolder, path)}:${line})`);
    }
  }
}
if (namesMode) {
  const savedVariables = new Set();
  const tocLines = [];
  for (const toc of tocs) {
    for (const [key, label] of [["SavedVariables", "per account"], ["SavedVariablesPerCharacter", "per character"]]) {
      for (const name of listDirective(toc, key)) {
        savedVariables.add(name);
        tocLines.push(`Saved settings: ${name} (${label})`);
      }
    }
    for (const key of ["X-Curse-Project-ID", "X-Wago-ID", "X-WoWI-ID"]) {
      const entry = directive(toc, key);
      if (entry) tocLines.push(`Project id – remove in an own copy: ## ${key}: ${entry.value}`);
    }
  }
  const mainToc = tocs.find((toc) => basename(toc.path) === `${addonName}.toc`) || tocs[0];
  const title = mainToc && directive(mainToc, "Title");
  for (const name of savedVariables) context.names.globals.delete(name);

  console.log("\nNames the addon makes global – rename them in an own copy (libraries in Libs/ do not count):\n");
  console.log(`  Folder and TOC file: ${addonName} (${tocs.map((toc) => basename(toc.path)).join(", ") || "missing"})`);
  if (title) console.log(`  Title: ${title.value}`);
  for (const line of [...new Set(tocLines)]) console.log(`  ${line}`);
  const sections = [
    ["Slash commands", context.names.slash],
    ["Global functions and variables", context.names.globals],
    ["Named frames", context.names.frames],
    ["Addon messages (prefix)", context.names.prefixes],
    ["Key bindings", context.names.bindings],
  ];
  if (!luaparse) console.log("  (the Lua part needs the parser in vendor/luaparse.cjs)");
  for (const [heading, map] of sections) {
    if (map.size === 0) continue;
    console.log(`\n  ${heading} (${map.size}):`);
    for (const [name, { path, line }] of [...map].sort(([a], [b]) => a.localeCompare(b))) {
      console.log(`    ${name}  (${relative(addonFolder, path)}:${line})`);
    }
  }
}
console.log(`\nDone: ${count("error")} errors, ${count("warning")} warnings, ${count("info")} tips.`);
process.exit(count("error") > 0 ? 1 : 0);
