#!/usr/bin/env node
// Granskar ett World of Warcraft-addon: TOC-filen, filerna den listar, syntaxfel i Lua 5.1,
// oavsiktliga globala variabler, borttagna API:er, sådant som Midnight spärrar och kod som
// gör spelets egna knappar och fönster till addonets ("taint").
// Lua-koden läses med tolkaren luaparse (vendor/luaparse.cjs, MIT) utan att köras.
// Skriptet hittar vanliga misstag men ersätter inte ett test i spelet: logiska fel och
// fel användning av API:er syns först där.
//
// Användning: node check-addon.mjs <addonmapp> [--release] [--apis] [--names]
// Med --release kontrolleras också det som behövs för att publicera, t.ex. på CurseForge.
// Med --apis listas alla API:er, Blizzard-tabeller, metoder och events som addonet använder.
// Med --names listas alla namn som addonet gör globala – det som måste döpas om i en
// egen kopia av någon annans addon.
// Slutkod 0 = inga fel, 1 = fel hittades, 2 = mappen gick inte att läsa.

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, basename, dirname, relative, resolve, sep } from "node:path";
import { createRequire } from "node:module";

// Lua-tolkaren. Saknas filen faller skriptet tillbaka på en enklare tumregel.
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
// WoW Forever heter Camelot i Blizzards kod och hör till familjen _Mainline, som retail.
const FOREVER_SUFFIXES = ["Forever", "Camelot"];
const CATEGORIES = [
  "Action Bars", "Auctions", "Buffs & Debuffs", "Chat", "Collections", "Combat",
  "Data Broker", "Development Tools", "Dungeons & Raids", "Equipment",
  "Expansion Features", "Housing", "Inventory", "Libraries", "Loot", "Map", "Media",
  "Minigames", "Other", "Pet Battles", "Professions", "PvP", "Quests", "Roleplay",
  "UI Overhaul", "Unit Frames", "User Interface",
];
const TOC_VARIABLES = /\[(Family|Game|TextLocale|RegionalTextLocale)\]/i;
// Globala funktioner som finns i Classic men är borttagna i retail sedan 11.0.2. De finns
// inte heller i WoW Forever, som körs på retail-klienten (kontrollerat i 1.60.1).
const REMOVED_IN_RETAIL = {
  GetAddOnMetadata: "C_AddOns.GetAddOnMetadata",
  GetSpellInfo: "C_Spell.GetSpellInfo (returnerar en tabell)",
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
// Hjälpfunktioner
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

// Jämför sökvägar utan hänsyn till skiftläge och snedstreck, som spelet gör i Windows.
function normalizePath(path) {
  return path.replace(/\\/g, "/").replace(/^\.\//, "").toLowerCase();
}

// Byter ut kommentarer (och strängarnas innehåll, om keepStrings är falskt) mot
// blanksteg, men behåller radbrytningar så att radnumren stämmer. Då kan resten av
// granskningen titta på ren kod.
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

// Vilken spelversion ett Interface-nummer gäller. Källa: sidan "TOC format" på
// warcraft.wiki.gg (november 2026).
// - retail: 110000 och uppåt (The War Within och Midnight)
// - WoW Forever: version 1.60 och uppåt, alltså 16000–19999 (1.60.1 = 16001). Classic Era
//   ligger på 1.15 (115xx), så de blandas inte ihop.
// - Classic: resten, t.ex. 11509 (Vanilla) och 50504 (Mists), men också gamla
//   retail-nummer som 100207.
function clientOf(value) {
  const number = Number(value);
  if (number >= 110000) return "retail";
  if (number >= 16000 && number < 20000) return "forever";
  return "classic";
}

// Spelversionerna i klartext för rubriken, t.ex. "retail och WoW Forever".
function describeClients(clients) {
  const labels = [];
  if (clients.has("retail")) labels.push("retail");
  if (clients.has("forever")) labels.push("WoW Forever");
  if (clients.has("classic")) labels.push(labels.length > 0 ? "Classic" : "Classic eller okänd version");
  if (labels.length === 0) return "okänd version";
  if (labels.length === 1) return labels[0];
  return `${labels.slice(0, -1).join(", ")} och ${labels[labels.length - 1]}`;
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
      report("warning", path, lineNumber, "Raden är längre än 1024 tecken – resten ignoreras av spelet.");
    }
    const trimmed = text.trim();
    if (trimmed === "") return;
    if (firstContentLine === null) firstContentLine = { text: trimmed, lineNumber };
    if (text.startsWith("##")) {
      const match = text.match(/^##\s*([^:]+?)\s*:\s*(.*)$/);
      if (!match) {
        report("warning", path, lineNumber, "Raden börjar med ## men saknar kolon – den läses inte som direktiv.");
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
      "Första raden är en kommentar. I 12.0.7 fick det spelet att hoppa över alla direktiv – börja med ## Interface:.");
  }
  if (result.hasBom) {
    report("info", path, 1, "Filen börjar med en BOM. Spara helst som UTF-8 utan BOM.");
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
    report("error", path, 1, "## Interface: saknas – spelet vet inte vilken version addonet är byggt för.");
  } else {
    const values = interfaceEntry.value.split(",").map((value) => value.trim());
    for (const value of values) {
      if (!/^\d{5,6}$/.test(value)) {
        report("error", path, interfaceEntry.lineNumber, `Interface-värdet "${value}" är inte ett tal som 120105.`);
      } else {
        clients.add(clientOf(value));
      }
    }
  }
  // En TOC-fil med en spelversion i namnet läses bara av den spelversionen.
  const suffix = basename(path, ".toc").slice(addonName.length + 1).toLowerCase();
  const hasSuffix = (names) => names.some((name) => name.toLowerCase() === suffix);
  if (hasSuffix(CLASSIC_SUFFIXES)) {
    clients.clear();
    clients.add("classic");
  } else if (hasSuffix(FOREVER_SUFFIXES)) {
    if (clients.size > 0 && !clients.has("forever")) {
      report("warning", path, interfaceEntry.lineNumber,
        `Bara WoW Forever läser den här TOC-filen, men ## Interface: ${interfaceEntry.value} är inget Forever-nummer (som 16001). Spelet visar då addonet som inaktuellt.`);
    }
    clients.clear();
    clients.add("forever");
  } else if (clients.size === 0) {
    clients.add("retail"); // okänd version: granska som retail, det vanligaste
  }

  if (!directive(toc, "Title")) report("error", path, 1, "## Title: saknas – addonet får inget namn i addonlistan.");
  if (!directive(toc, "Notes")) report("warning", path, 1, "## Notes: saknas – ingen beskrivning i addonlistan.");
  if (!directive(toc, "Version")) report("warning", path, 1, "## Version: saknas.");
  if (!directive(toc, "Author")) report("info", path, 1, "## Author: saknas.");

  const category = directive(toc, "Category");
  if (!category) {
    report("info", path, 1, "## Category: saknas – addonet hamnar utan kategori i addonlistan.");
  } else if (!CATEGORIES.includes(category.value)) {
    report("warning", path, category.lineNumber,
      `Kategorin "${category.value}" finns inte bland de rekommenderade (se sidan Addon Categories på warcraft.wiki.gg).`);
  }

  if (toc.files.length === 0) report("error", path, 1, "TOC-filen listar inga filer – addonet gör ingenting.");
  for (const { file, lineNumber } of toc.files) {
    if (TOC_VARIABLES.test(file)) {
      report("info", path, lineNumber, `"${file}" innehåller en variabel – kontrollera själv att filerna finns.`);
      continue;
    }
    if (!/\.(lua|xml)$/i.test(file)) {
      report("warning", path, lineNumber, `"${file}" är varken .lua eller .xml – bara sådana filer ska listas.`);
    }
    const match = existing.get(normalizePath(file));
    if (!match) {
      report("error", path, lineNumber, `Filen "${file}" finns inte i addonmappen.`);
    } else if (match.relative !== file.replace(/\\/g, "/")) {
      report("warning", path, lineNumber,
        `"${file}" skrivs "${match.relative}" på disken. Använd exakt samma stavning.`);
    }
  }

  return { clients };
}

// Filer som en XML-fil laddar via <Script file="..."/> och <Include file="..."/>.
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

// Gör tolkarens felmeddelanden begripligare. Originalet står kvar inom parentes.
const SYNTAX_HINTS = [
  [/'end' expected/, "ett end saknas – en function, if, for eller while avslutas inte"],
  [/'then' expected/, "then saknas efter if eller elseif"],
  [/'do' expected/, "do saknas efter for eller while"],
  [/'\)' expected/, "en högerparentes ) saknas"],
  [/'\}' expected/, "en högerklammer } saknas"],
  [/'\]' expected/, "en hakparentes ] saknas"],
  [/'=' expected/, "Lua väntade sig ett = här – ofta ett felstavat ord eller något som inte finns i Lua 5.1"],
  [/unfinished string/, "en text saknar sitt avslutande citattecken"],
  [/unfinished long (string|comment)/, "en lång text eller kommentar avslutas inte med ]]"],
  [/<expression> expected/, "ett värde saknas, eller här står ett tecken som inte finns i Lua 5.1"],
  [/unexpected symbol/, "ett tecken på fel ställe"],
  [/<name> expected/, "ett namn saknas"],
];

function describeSyntaxError(error) {
  const original = String(error.message || error).replace(/^\[\d+:\d+\]\s*/, "");
  const hint = SYNTAX_HINTS.find(([pattern]) => pattern.test(original));
  const column = error.column !== undefined ? ` (tecken ${error.column + 1})` : "";
  return `Syntaxfel${column}: ${hint ? hint[1] : "koden går inte att läsa"}. (${original})`;
}

function isAllowedGlobal(name, context) {
  return context.allowedGlobals.has(name) ||
    /^SLASH_[A-Z0-9_]+\d+$/.test(name) ||
    /^BINDING_(HEADER|NAME|CATEGORY)_\w+$/.test(name);
}

// Går igenom tolkarens träd och hittar varje tilldelning till en global variabel och
// varje global funktion. Läsningar av globaler (t.ex. print) är tillåtna och räknas inte.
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
            `"${variable.name}" blir en global variabel. Skriv local framför, eller lägg den i ns.`);
        }
      }
    } else if (node.type === "FunctionDeclaration" && !node.isLocal && node.identifier &&
        node.identifier.type === "Identifier" && !node.identifier.isLocal &&
        !isAllowedGlobal(node.identifier.name, context)) {
      report("warning", path, node.identifier.loc.start.line,
        `Funktionen "${node.identifier.name}" blir global. Skriv local function, eller lägg den i ns.`);
    }
    for (const [key, value] of Object.entries(node)) {
      if (key !== "loc" && key !== "range" && value && typeof value === "object") visit(value);
    }
  };
  visit(tree.body);
}

// Hittar namn som läses som globaler men deklareras med local längre ner i filen, t.ex. en
// funktion som anropar hjälpfunktionen updateMarker innan raden "local function updateMarker".
// Lua bestämmer vid kompileringen om ett namn är lokalt: allt ovanför deklarationen läser den
// globala variabeln, som är nil i spelet. Felet syns först när koden körs.
function checkEarlyLocals(path, tree) {
  // Deklarationer på filens översta nivå: namn → rader där de deklareras.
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
    // Tilldelningar till globaler rapporteras redan av checkGlobalsFromTree.
    if (node.type === "Identifier" && node.isLocal === false && !skip.has(node)) {
      const line = node.loc.start.line;
      const later = (declarations.get(node.name) || []).find((declared) => declared > line);
      const key = `${node.name}:${line}`;
      if (later && !reported.has(key)) {
        reported.add(key);
        report("warning", path, line,
          `"${node.name}" används innan den lokala deklarationen på rad ${later} och är nil i spelet ` +
          `– deklarera den högre upp eller som \`local ${node.name}\` först.`);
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

// Standardbiblioteken i Lua 5.1. De är inte WoW-API:er och listas inte av --apis.
const LUA_BUILTINS = new Set([
  "assert", "collectgarbage", "error", "getfenv", "getmetatable", "ipairs", "load", "loadstring",
  "next", "pairs", "pcall", "rawequal", "rawget", "rawset", "select", "setfenv", "setmetatable",
  "tonumber", "tostring", "type", "unpack", "xpcall", "_G",
  "string", "table", "math", "coroutine", "bit", "os", "debug",
]);
const EVENT_FUNCTIONS = new Set(["RegisterEvent", "RegisterUnitEvent", "UnregisterEvent"]);
// Strängmetoder som ("text"):format() – Lua, inte WoW.
const STRING_METHODS = new Set([
  "byte", "char", "find", "format", "gmatch", "gsub", "len", "lower", "match", "rep", "reverse",
  "sub", "upper",
]);

// Namnet på en kedja som C_Timer.After, om den börjar med en global variabel.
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

// Samlar anrop, metoder, Blizzard-tabeller och events för --apis.
// Samlar namn som addonet gör globala: för --names, och för att --apis inte ska visa
// addonets egna funktioner som om de vore Blizzards.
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

// Namngivna ramar och tangentbindningar i XML-filer.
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
// Taint: kod som gör spelets egna delar till addonets
// ---------------------------------------------------------------------------
// När addonets kod skapar eller ändrar något som spelets egen kod sedan använder, räknar
// spelet det som addonets ("tainted"). Spelet vägrar då göra skyddade saker med det, t.ex.
// använda en sak eller öppna ett fönster i strid, och visar "blocked from an action".
// Varje regel här bygger på ett fel som setts i spelet eller i Blizzards källkod – se
// skillen wow-combat-and-taint.

// Funktioner som öppnar spelets väskor. Spelet bygger väskans rutor när den öppnas, och gör
// addonet det blir rutorna addonets.
const BAG_OPENERS = new Set([
  "OpenAllBags", "ToggleAllBags", "OpenBag", "ToggleBag", "OpenBackpack", "ToggleBackpack",
  "OpenAllBagsMatchingContext",
]);
// Spelets tabeller som addons får skriva i.
const WRITABLE_GAME_TABLES = new Set(["SlashCmdList", "UISpecialFrames", "_G"]);

function checkTaint(path, tree, ownGlobals) {
  const isOwn = (name) => ownGlobals.has(name) || LUA_BUILTINS.has(name) ||
    /^(SLASH_|BINDING_)/.test(name);
  // Roten i en kedja som Ram.Fält.Annat, om den är en global variabel.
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
            `${callee.name} öppnar spelets väska från addonets kod. Spelet bygger då väskans rutor i addonets namn och kan sedan blockera klick på saker (t.ex. disenchant). Låt en säker knapp klicka på spelets egen väskknapp – se skillen wow-combat-and-taint.`);
        } else if (callee.name === "StaticPopup_Show") {
          report("warning", path, line,
            "StaticPopup delas med spelets egna frågor, och ett addon som visar sin fråga där kan få spelets frågor blockerade. Bygg en egen ruta – se wow-ui-frames/references/dialogs.md.");
        } else if (callee.name === "RegisterGameMenuEscHandler") {
          report("warning", path, line,
            "RegisterGameMenuEscHandler lägger addonets funktion i en lista som spelets skyddade kod läser när Esc trycks, och spelet kan då blockera sin egen meny. Stäng fönster med UISpecialFrames i stället.");
        } else if (callee.name === "CreateFrame" && !secureButtonNoted && /Secure\w*Template/.test(text(3) || "")) {
          secureButtonNoted = true;
          report("info", path, line,
            "En säker ram: ändra dess attribut, plats och synlighet bara utanför strid, och lägg den inte i ett fönster som spelet flyttar eller visar – se skillen wow-combat-and-taint.");
        }
      } else if (callee.type === "MemberExpression" && callee.indexer === ":") {
        const owner = globalRoot(callee.base);
        const method = callee.identifier.name;
        if (owner === "HelpTip" && method === "Show") {
          report("warning", path, line,
            "HelpTip:Show lånar spelets delade tipsrutor, som spelets egen kod också visar och döljer. Skapa egna rutor av mallen HelpTipTemplate – se skillen wow-combat-and-taint.");
        } else if (method === "SetScript" && owner && !isOwn(owner) && callee.base.type !== "CallExpression") {
          report("warning", path, line,
            `SetScript på spelets ram ${describe(callee.base)} ersätter spelets egen kod${text(0) ? ` för ${text(0)}` : ""}. Använd HookScript, som kör addonets kod efter spelets.`);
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
            "StaticPopupDialogs delas med spelets egna frågor, och ett addon som lägger sin fråga där kan få spelets frågor blockerade. Bygg en egen ruta – se wow-ui-frames/references/dialogs.md.");
        } else if (value && value.type === "FunctionDeclaration") {
          report("warning", path, line,
            `${describe(variable)} skrivs över med en egen funktion. Skriv aldrig över spelets funktioner – använd hooksecurefunc eller HookScript.`);
        } else {
          report("info", path, line,
            `${describe(variable)} är ett fält i spelets egen tabell. Värdet blir addonets, och spelets kod som läser det kan bli blockerad (taint). Spara det i addonets egen tabell om det går.`);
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

  // Syntaxen, med samma grammatik som WoW (Lua 5.1).
  let tree = null;
  if (luaparse) {
    try {
      tree = luaparse.parse(source.replace(/^\uFEFF/, ""), { luaVersion: "5.1", scope: true, locations: true });
    } catch (error) {
      report("error", path, error.line || 0, describeSyntaxError(error));
      report("info", path, 0, "Globala variabler i filen kontrolleras när syntaxfelet är rättat.");
    }
  }

  const syntax = [
    [/\bgoto\b/g, "goto finns inte i Lua 5.1."],
    [/::[A-Za-z_]\w*::/g, "Etiketter (::namn::) finns inte i Lua 5.1."],
    [/\/\//g, "Heltalsdivision (//) finns inte i Lua 5.1 – använd math.floor(a / b)."],
    [/<<|>>/g, "Bitskift finns inte i Lua 5.1 – använd bit.lshift/bit.rshift."],
    [/&/g, "& finns inte i Lua 5.1 – använd bit.band."],
    [/\|/g, "| finns inte i Lua 5.1 – använd bit.bor (i strängar är | en färgkod och okej)."],
    [/~(?!=)/g, "~ finns inte i Lua 5.1 – använd bit.bxor eller bit.bnot."],
  ];
  for (const [pattern, message] of syntax) {
    for (const match of code.matchAll(pattern)) {
      report("error", path, lineOf(code, match.index), message);
    }
  }
  for (const match of code.matchAll(/\btable\.unpack\b/g)) {
    report("warning", path, lineOf(code, match.index), "Använd unpack i stället för table.unpack (Lua 5.1).");
  }

  if (context.isRetail) {
    for (const match of codeWithStrings.matchAll(/RegisterEvent\s*\(\s*["']COMBAT_LOG_EVENT(_UNFILTERED)?["']/g)) {
      report("error", path, lineOf(codeWithStrings, match.index),
        "Stridsloggen är spärrad för addons sedan Midnight, även i WoW Forever – att registrera eventet ger ett fel.");
    }
    for (const [name, replacement] of Object.entries(REMOVED_IN_RETAIL)) {
      const pattern = new RegExp(`(^|[^.:\\w])${name}\\s*\\(`, "g");
      for (const match of code.matchAll(pattern)) {
        report("error", path, lineOf(code, match.index + match[1].length),
          `${name} finns inte i retail eller WoW Forever – använd ${replacement}.`);
      }
    }
  }

  for (const match of code.matchAll(/\bSendChatMessage\s*\(/g)) {
    report("info", path, lineOf(code, match.index),
      "SendChatMessage skickar text till andra spelare. Se till att det aldrig sker automatiskt eller ofta.");
  }
  for (const match of codeWithStrings.matchAll(/["']OnUpdate["']/g)) {
    report("info", path, lineOf(codeWithStrings, match.index),
      "OnUpdate körs varje bildruta. Begränsa hur ofta koden gör något, eller använd C_Timer.");
  }

  const isLibrary = context.isLibraryFile(path);
  if (tree) {
    // Bibliotek i Libs/ definierar globaler med flit (t.ex. LibStub) och kontrolleras inte.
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
  // Vid syntaxfel hoppas kontrollen av globaler över – rätta syntaxen först.
  return code;
}

// Reserv om tolkaren saknas: letar efter tilldelningar till namn som aldrig deklareras
// lokalt i filen. En tumregel – den ser bara tilldelningar först på en rad.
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

  // Rader inuti en tabell ({ namn = värde }) är fält, inte variabler, och hoppas över.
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
            `"${name}" blir troligen en global variabel. Lägg till local, eller lägg den i ns.`);
        }
      }
    }
    const globalFunction = text.match(/^\s*function\s+([A-Za-z_]\w*)\s*\(/);
    if (globalFunction && !isAllowed(globalFunction[1])) {
      report("warning", path, index + 1,
        `Funktionen "${globalFunction[1]}" blir global. Skriv local function, eller lägg den i ns.`);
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
  console.error("Användning: node check-addon.mjs <addonmapp> [--release]");
  process.exit(2);
}
const addonFolder = resolve(target);
if (!existsSync(addonFolder) || !statSync(addonFolder).isDirectory()) {
  console.error(`Hittar ingen mapp: ${addonFolder}`);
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
    `TOC-filen heter inte "${addonName}.toc" eller "${addonName}_<Spelversion>.toc" – spelet läser den inte. Mappen och TOC-filen måste ha samma namn.`);
}
if (validTocs.length === 0) {
  report("error", addonFolder, 0, `Ingen TOC-fil med namnet "${addonName}.toc" – spelet hittar inte addonet.`);
}

const tocs = validTocs.map(parseToc);
const context = {
  clients: new Set(), // "retail", "forever" och "classic", enligt TOC-filerna
  isRetail: false, // retail-kontrollerna gäller (retail eller WoW Forever)
  allowedGlobals: new Set(),
  apis: apisMode ? { calls: new Map(), methods: new Map(), tables: new Map(), events: new Map() } : null,
  names: apisMode || namesMode
    ? { globals: new Map(), slash: new Map(), frames: new Map(), prefixes: new Map(), bindings: new Map() }
    : null,
  // Addonets egna globala namn och inlästa filer, för taint-kontrollen efter att alla filer lästs.
  ownNames: { globals: new Map(), slash: new Map(), frames: new Map(), prefixes: new Map(), bindings: new Map() },
  trees: [],
  // Bibliotek (t.ex. LibStub och Ace3 i Libs/) är byggda för att delas och döps inte om.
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
// WoW Forever körs på retail-klienten, så retail-kontrollerna gäller där också.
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

// Taint: kräver addonets alla egna namn, så den körs när alla filer är lästa.
const ownGlobals = new Set([...context.allowedGlobals, ...context.ownNames.globals.keys(),
  ...context.ownNames.frames.keys()]);
for (const { path, tree } of context.trees) checkTaint(path, tree, ownGlobals);

// Filer som finns men inte laddas
for (const [normalized, { full, relative: rel }] of existing) {
  if (!/\.(lua|xml)$/i.test(rel)) continue;
  if (normalized === "bindings.xml") continue; // laddas automatiskt
  if (!listed.has(normalized)) {
    report("warning", full, 0, `"${rel}" står inte i TOC-filen (eller i en XML-fil som TOC-filen laddar) – den laddas aldrig.`);
  }
}

// SavedVariables och addonfacket
for (const toc of tocs) {
  for (const key of ["SavedVariables", "SavedVariablesPerCharacter"]) {
    for (const name of listDirective(toc, key)) {
      if (!new RegExp(`\\b${name}\\b`).test(allCode)) {
        report("warning", toc.path, toc.directives[key][0].lineNumber,
          `${key} "${name}" används inte i någon Lua-fil.`);
      }
    }
  }
  for (const key of ["AddonCompartmentFunc", "AddonCompartmentFuncOnEnter", "AddonCompartmentFuncOnLeave"]) {
    for (const name of listDirective(toc, key)) {
      const defined = new RegExp(`(^|\\n)\\s*function\\s+${name}\\s*\\(|(^|\\n)\\s*${name}\\s*=\\s*function`).test(allCode);
      if (!defined) {
        report("error", toc.path, toc.directives[key][0].lineNumber,
          `${key} pekar på "${name}", men ingen global funktion med det namnet finns.`);
      }
    }
  }
}

// Mallplatshållare som blivit kvar
for (const full of allFiles) {
  if (!/\.(lua|xml|toc|md)$/i.test(full)) continue;
  readFileSync(full, "utf8").split("\n").forEach((text, index) => {
    if (/\{\{[A-Z_]+\}\}/.test(text)) report("error", full, index + 1, "En mallplatshållare ({{...}}) är kvar.");
  });
}

// Publiceringsläge: det som CurseForge och spelarna behöver
if (releaseMode) {
  const rootFiles = new Set(readdirSync(addonFolder));
  const findRoot = (names) => names.find((name) => rootFiles.has(name));
  const mainToc = tocs.find((toc) => basename(toc.path) === `${addonName}.toc`) || tocs[0];

  if (!findRoot(["LICENSE", "LICENSE.md", "LICENSE.txt"])) {
    report("warning", addonFolder, 0,
      "LICENSE saknas. Välj licens på CurseForge och lägg samma licens i mappen, t.ex. MIT.");
  }

  const changelogName = findRoot(["CHANGELOG.md", "CHANGELOG.txt", "CHANGELOG"]);
  const changelog = changelogName ? readFileSync(join(addonFolder, changelogName), "utf8") : null;
  if (!changelog) {
    report("error", addonFolder, 0, "CHANGELOG.md saknas. CurseForge kräver en ändringslogg för varje fil.");
  } else if (/^#+\s*Unreleased\b/im.test(changelog)) {
    report("warning", join(addonFolder, changelogName), 0,
      "Ändringsloggen har kvar rubriken Unreleased. Byt den mot versionsnumret innan versionen släpps.");
  }

  if (mainToc) {
    const versionEntry = directive(mainToc, "Version");
    if (!versionEntry) {
      report("error", mainToc.path, 1, "## Version: saknas – varje release behöver ett versionsnummer.");
    } else if (versionEntry.value.includes("@project-version@")) {
      report("info", mainToc.path, versionEntry.lineNumber,
        "Versionen sätts av BigWigs packager utifrån taggen. Bygg inte zip-filen för hand.");
    } else if (changelog && !changelog.includes(versionEntry.value)) {
      report("error", join(addonFolder, changelogName), 0,
        `Ändringsloggen nämner inte version ${versionEntry.value} från TOC-filen.`);
    }

    const title = directive(mainToc, "Title");
    if (title) {
      const plain = title.value.replace(/\|c[0-9a-fA-F]{8}|\|r/g, "");
      if (/\b(wow|warcraft|addons?)\b/i.test(plain) || /\d+\.\d+/.test(plain)) {
        report("warning", mainToc.path, title.lineNumber,
          `Titeln "${plain}" innehåller spelets namn, ordet addon eller ett versionsnummer. CurseForge godkänner inte sådana projektnamn.`);
      }
    }

    const projectId = directive(mainToc, "X-Curse-Project-ID");
    if (projectId && !/^\d+$/.test(projectId.value)) {
      report("error", mainToc.path, projectId.lineNumber,
        `X-Curse-Project-ID "${projectId.value}" ska vara projektets id från CurseForge – bara siffror.`);
    }
  }

  for (const full of allFiles) {
    const rel = relative(addonFolder, full).split(sep).join("/");
    if (/^WTF\//i.test(rel) || /(^|\/)SavedVariables\//i.test(rel)) {
      report("error", full, 0, "Sparad speldata (WTF, SavedVariables) ligger i addonmappen och får inte publiceras.");
    } else if (/\.zip$/i.test(rel)) {
      report("warning", full, 0, "En zip-fil ligger i addonmappen. Lägg byggda filer i .release/ i stället.");
    }
  }

  if (rootFiles.has(".pkgmeta")) {
    const pkgmeta = readFileSync(join(addonFolder, ".pkgmeta"), "utf8");
    for (const name of ["AGENTS.md", "CLAUDE.md"].filter((file) => rootFiles.has(file))) {
      const escaped = name.replace(".", "\\.");
      if (!new RegExp(`^\\s*-\\s*["']?${escaped}["']?\\s*$`, "m").test(pkgmeta)) {
        report("warning", join(addonFolder, ".pkgmeta"), 0,
          `${name} står inte under ignore: i .pkgmeta och skulle följa med till spelarna.`);
      }
    }
  }
}

if (!luaparse) {
  report("info", addonFolder, 0,
    "Lua-tolkaren (vendor/luaparse.cjs) saknas, så syntaxen är inte kontrollerad och globaler kontrolleras bara med en tumregel.");
}

// Utskrift
const symbols = { error: "✖ FEL", warning: "⚠ VARNING", info: "ℹ TIPS" };
const order = { error: 0, warning: 1, info: 2 };
findings.sort((a, b) => order[a.level] - order[b.level] || a.file.localeCompare(b.file) || a.line - b.line);
console.log(`Granskar ${addonName} (${describeClients(context.clients)}` +
  `${releaseMode ? ", publiceringsläge" : ""})\n`);
for (const { level, file, line, message } of findings) {
  const where = relative(addonFolder, file) || addonName;
  console.log(`${symbols[level]}  ${where}${line ? `:${line}` : ""}  ${message}`);
}
const count = (level) => findings.filter((finding) => finding.level === level).length;
if (context.apis) {
  // Addonets egna globala funktioner och variabler är inga Blizzard-API:er.
  for (const name of context.allowedGlobals) context.apis.calls.delete(name);
  for (const name of context.names.globals.keys()) context.apis.calls.delete(name);
  const sections = [
    ["Funktioner och namnrymder", context.apis.calls],
    ["Metoder (på ramar och andra objekt)", context.apis.methods],
    ["Enum och Constants", context.apis.tables],
    ["Events", context.apis.events],
  ];
  console.log("\nAPI:er och events som addonet använder – verifiera dem med wow-api-lookup:");
  if (!luaparse) console.log("  (kräver Lua-tolkaren i vendor/luaparse.cjs)");
  for (const [title, map] of sections) {
    if (map.size === 0) continue;
    console.log(`\n  ${title} (${map.size}):`);
    for (const [name, { count: uses, path, line }] of [...map].sort(([a], [b]) => a.localeCompare(b))) {
      console.log(`    ${name}  ×${uses}  (först i ${relative(addonFolder, path)}:${line})`);
    }
  }
}
if (namesMode) {
  const savedVariables = new Set();
  const tocLines = [];
  for (const toc of tocs) {
    for (const [key, label] of [["SavedVariables", "per konto"], ["SavedVariablesPerCharacter", "per karaktär"]]) {
      for (const name of listDirective(toc, key)) {
        savedVariables.add(name);
        tocLines.push(`Sparade inställningar: ${name} (${label})`);
      }
    }
    for (const key of ["X-Curse-Project-ID", "X-Wago-ID", "X-WoWI-ID"]) {
      const entry = directive(toc, key);
      if (entry) tocLines.push(`Projekt-id – ta bort i en egen kopia: ## ${key}: ${entry.value}`);
    }
  }
  const mainToc = tocs.find((toc) => basename(toc.path) === `${addonName}.toc`) || tocs[0];
  const title = mainToc && directive(mainToc, "Title");
  for (const name of savedVariables) context.names.globals.delete(name);

  console.log("\nNamn som addonet gör globala – döp om dem i en egen kopia (bibliotek i Libs/ räknas inte):\n");
  console.log(`  Mapp och TOC-fil: ${addonName} (${tocs.map((toc) => basename(toc.path)).join(", ") || "saknas"})`);
  if (title) console.log(`  Titel: ${title.value}`);
  for (const line of [...new Set(tocLines)]) console.log(`  ${line}`);
  const sections = [
    ["Slash-kommandon", context.names.slash],
    ["Globala funktioner och variabler", context.names.globals],
    ["Namngivna ramar", context.names.frames],
    ["Addonmeddelanden (prefix)", context.names.prefixes],
    ["Tangentbindningar", context.names.bindings],
  ];
  if (!luaparse) console.log("  (Lua-delen kräver tolkaren i vendor/luaparse.cjs)");
  for (const [heading, map] of sections) {
    if (map.size === 0) continue;
    console.log(`\n  ${heading} (${map.size}):`);
    for (const [name, { path, line }] of [...map].sort(([a], [b]) => a.localeCompare(b))) {
      console.log(`    ${name}  (${relative(addonFolder, path)}:${line})`);
    }
  }
}
console.log(`\nKlart: ${count("error")} fel, ${count("warning")} varningar, ${count("info")} tips.`);
process.exit(count("error") > 0 ? 1 : 0);
