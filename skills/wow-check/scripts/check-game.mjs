#!/usr/bin/env node
// Checks an addon against the game's own interface code (the GitHub repository
// Gethe/wow-ui-source), and after a patch tells what has changed in exactly what the addon
// relies on.
//
// The script does three things:
//   1. Does everything exist? Every function, event, template, frame, enum and font the addon
//      uses is looked up in the files the game version actually loads (the TOC files'
//      conditions are followed). A method Blizzard's documentation does not cover counts as
//      existing if the game's own code calls it (x:Name(...)), and is then shown on its own line.
//   2. What has changed? Every item gets a fingerprint (a checksum of its code or
//      documentation). The fingerprints are saved in the addon's folder, in
//      .wow-check/game-baseline.json. Next time they are compared, and the script shows only
//      what is new, gone or changed.
//   3. Watching. .wow-check/watch.txt lists functions, files and folders in the game's code
//      that the addon relies on without calling them (e.g. a function whose behaviour an own
//      button relies on). They get fingerprints too, and changes are shown line by line.
//
// Usage:
//   node check-game.mjs <addon folder> [--fetch] [--source <folder>] [--save] [--list] [--full]
//                                      [--game forever|retail]
//   --fetch    fetches (or updates) the game's source code with git. Needs a network.
//   --source   the folder with wow-ui-source. Without the flag a folder in the home folder's .cache is used.
//   --save     saves the fingerprints as the new state, once the changes have been gone through.
//   --list     prints everything the addon uses and where in the game's code it is.
//   --full     shows the whole difference for every changed item (otherwise at most 40 lines).
// Exit code 0 = everything exists, 1 = something is missing, 2 = the check could not be done.
//
// The script reads code without running it. It sees that something exists and whether it has
// changed, but not whether the addon works: that is decided in the game.

import { readFileSync, readdirSync, statSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { join, basename, dirname, relative, resolve, sep, normalize } from "node:path";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";

const luaparse = createRequire(import.meta.url)("./vendor/luaparse.cjs");

const REPO_URL = "https://github.com/Gethe/wow-ui-source.git";
const BASELINE_FILE = join(".wow-check", "game-baseline.json");
const WATCH_FILE = join(".wow-check", "watch.txt");
const DOCS_FOLDER = "Blizzard_APIDocumentationGenerated";
const MAX_DIFF_LINES = 40;

// The game versions the script knows. "types" are the names in the TOC files' conditions
// ([AllowLoadGameType ...]): the game's own name and the family's. "suffixes" are the TOC files
// (Name_<Suffix>.toc) the game version reads, the most specific first.
const GAMES = {
  forever: {
    label: "WoW Forever", branch: "forever", types: ["camelot", "mainline"],
    family: "Mainline", game: "Camelot", suffixes: ["Camelot", "Forever", "Mainline", ""],
  },
  retail: {
    label: "retail", branch: "live", types: ["standard", "mainline"],
    family: "Mainline", game: "Standard", suffixes: ["Standard", "Mainline", ""],
  },
};

// ---------------------------------------------------------------------------
// Small helper functions
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const VALUE_OPTIONS = new Set(["--source", "--game"]);
const hasFlag = (name) => args.includes(name);
const optionValue = (name) => {
  const index = args.indexOf(name);
  return index !== -1 ? args[index + 1] : undefined;
};
const target = args.find((arg, index) => !arg.startsWith("--") && !VALUE_OPTIONS.has(args[index - 1]));

function fail(message) {
  console.error(message);
  process.exit(2);
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const toSlash = (path) => path.split(sep).join("/");

// A checksum of a text. Line endings and spaces at the end of lines do not count.
function hashText(text) {
  const normalized = text.replace(/\r\n?/g, "\n").replace(/[ \t]+$/gm, "");
  return createHash("sha1").update(normalized).digest("hex").slice(0, 12);
}

function listFiles(folder, skip = () => false) {
  const result = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (skip(entry.name)) continue;
    const full = join(folder, entry.name);
    if (entry.isDirectory()) result.push(...listFiles(full, skip));
    else result.push(full);
  }
  return result;
}

function git(folder, ...gitArgs) {
  return execFileSync("git", ["-C", folder, ...gitArgs], {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 512 * 1024 * 1024,
  });
}

function tryGit(folder, ...gitArgs) {
  try {
    return git(folder, ...gitArgs).trim();
  } catch {
    return null;
  }
}

// Reads Lua with the parser. Blizzard's code often writes "break;", which the parser does not
// accept although the game does. The semicolon is replaced with a space, so that all positions
// in the text stay.
function parseLua(text) {
  const source = text.charCodeAt(0) === 0xfeff ? " " + text.slice(1) : text;
  return luaparse.parse(source.replace(/\bbreak;/g, "break "), {
    luaVersion: "5.1", scope: true, ranges: true, locations: true,
  });
}

// Walks all nodes in the parser's tree.
function walk(node, visit, parent = null) {
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit, parent);
    return;
  }
  if (!node || typeof node !== "object") return;
  if (node.type) visit(node, parent);
  for (const key of Object.keys(node)) {
    if (key === "loc" || key === "range") continue;
    const child = node[key];
    if (child && typeof child === "object") walk(child, visit, node.type ? node : parent);
  }
}

// The name of a chain such as A.B:C, or null. "isLocal" says whether the chain starts in a local variable.
function chainOf(node) {
  if (!node) return null;
  if (node.type === "Identifier") return { parts: [node.name], isLocal: node.isLocal !== false };
  if (node.type === "MemberExpression") {
    const base = chainOf(node.base);
    return base ? { parts: [...base.parts, node.identifier.name], isLocal: base.isLocal } : null;
  }
  if (node.type === "IndexExpression" && node.index.type === "StringLiteral") {
    const base = chainOf(node.base);
    const key = stringValue(node.index);
    return base && /^[A-Za-z_]\w*$/.test(key || "") ? { parts: [...base.parts, key], isLocal: base.isLocal } : null;
  }
  return null;
}

function stringValue(node) {
  if (!node || node.type !== "StringLiteral") return null;
  if (typeof node.value === "string") return node.value;
  const raw = node.raw || "";
  if (/^["']/.test(raw)) return raw.slice(1, -1).replace(/\\(.)/g, "$1");
  const long = raw.match(/^\[(=*)\[([\s\S]*)\]\1\]$/);
  return long ? long[2] : null;
}

// ---------------------------------------------------------------------------
// 1. The addon: game version, own names and everything it uses of the game
// ---------------------------------------------------------------------------

const LUA_GLOBALS = new Set(("_G _VERSION assert collectgarbage date error getfenv getmetatable ipairs load loadstring " +
  "next pairs pcall print rawequal rawget rawset select setfenv setmetatable tonumber tostring type unpack xpcall " +
  "string table math coroutine bit os debug time difftime " +
  // WoW's short names for the Lua libraries' functions.
  "strsplit strsplittable strjoin strtrim strmatch strfind strsub strlen strlower strupper strrep strbyte strchar " +
  "strrev strconcat strlenutf8 strcmputf8i format gsub gmatch tinsert tremove tContains wipe sort floor ceil min max " +
  "abs random mod sqrt tostringall debugstack debugprofilestop geterrorhandler seterrorhandler securecall " +
  "securecallfunction hooksecurefunc issecure issecurevariable forceinsecure scrub nop").split(" "));
const STRING_METHODS = new Set("byte char find format gmatch gsub len lower match rep reverse sub upper".split(" "));
const FRAME_TYPES = new Set(("Frame Button CheckButton EditBox ScrollFrame Slider StatusBar GameTooltip Cooldown " +
  "ModelScene Model PlayerModel DressUpModel CinematicModel TabardModel ColorSelect MessageFrame SimpleHTML Minimap " +
  "MovieFrame ArchaeologyDigSiteFrame QuestPOIFrame ScenarioPOIFrame FogOfWarFrame UnitPositionFrame Browser " +
  "Checkout OffScreenFrame WorldFrame ModelSceneActor Line Texture FontString MaskTexture").split(" "));

function clientOf(interfaceNumber) {
  const number = Number(interfaceNumber);
  if (number >= 110000) return "retail";
  if (number >= 16000 && number < 20000) return "forever";
  return "classic";
}

function readAddon(addonFolder) {
  const addonName = basename(addonFolder);
  const skip = (name) => name.startsWith(".") || name === "node_modules";
  const files = listFiles(addonFolder, skip);
  const isLibrary = (path) => /(^|\/)libs?\//i.test(toSlash(relative(addonFolder, path)));

  const addon = {
    name: addonName,
    folder: addonFolder,
    interfaces: new Map(), // game version → Set(Interface number)
    ownGlobals: new Set(["SlashCmdList"]),
    ownMethods: new Set(),
    refs: {
      globals: new Map(), chains: new Map(), methods: new Map(), events: new Map(), eventLike: new Map(),
      templates: new Map(), frameTypes: new Map(), atlases: new Map(), fonts: new Map(), hooks: new Map(),
      cvars: new Map(),
    },
  };
  const use = (map, key, where, extra) => {
    if (!map.has(key)) map.set(key, { uses: [], ...extra });
    map.get(key).uses.push(where);
  };

  // The TOC files: game version, saved variables and functions the TOC file points to.
  for (const tocPath of files.filter((file) => dirname(file) === addonFolder && /\.toc$/i.test(file))) {
    const suffix = basename(tocPath).slice(addonName.length + 1).replace(/\.toc$/i, "").toLowerCase();
    for (const line of readFileSync(tocPath, "utf8").split(/\r?\n/)) {
      const match = line.match(/^##\s*([^:]+?)\s*:\s*(.*?)\s*$/);
      if (!match) continue;
      const key = match[1].replace(/\s*\[[^\]]*\]\s*$/, "");
      const values = match[2].replace(/\[[^\]]*\]/g, "").split(",").map((value) => value.trim()).filter(Boolean);
      if (/^Interface$/i.test(key)) {
        for (const value of values.filter((value) => /^\d{5,6}$/.test(value))) {
          let client = clientOf(value);
          if (suffix === "forever" || suffix === "camelot") client = "forever";
          if (!addon.interfaces.has(client)) addon.interfaces.set(client, new Set());
          addon.interfaces.get(client).add(value);
        }
      } else if (/^(SavedVariables|SavedVariablesPerCharacter|AddonCompartmentFunc\w*)$/i.test(key)) {
        values.forEach((value) => addon.ownGlobals.add(value));
      }
    }
  }

  // Named frames and bindings in the addon's XML.
  for (const xmlPath of files.filter((file) => /\.xml$/i.test(file) && !isLibrary(file))) {
    for (const match of readFileSync(xmlPath, "utf8").matchAll(/\sname\s*=\s*"([^"$]+)"/g)) addon.ownGlobals.add(match[1]);
  }

  const luaFiles = files.filter((file) => /\.lua$/i.test(file) && !isLibrary(file)).sort();
  const trees = [];
  for (const luaPath of luaFiles) {
    const rel = toSlash(relative(addonFolder, luaPath));
    let tree;
    try {
      tree = parseLua(readFileSync(luaPath, "utf8"));
    } catch (error) {
      fail(`${rel} cannot be read (${error.message}). Run check-addon.mjs first and fix the syntax error.`);
    }
    trees.push({ rel, tree });
    // The first pass: the addon's own global names and methods.
    walk(tree.body, (node) => {
      if (node.type === "AssignmentStatement") {
        node.variables.forEach((variable, index) => {
          const chain = chainOf(variable);
          if (!chain) return;
          if (variable.type === "Identifier" && !chain.isLocal) addon.ownGlobals.add(variable.name);
          if (chain.parts[0] === "_G" && chain.parts.length === 2) addon.ownGlobals.add(chain.parts[1]);
          if (chain.parts.length > 1 && node.init[index] && node.init[index].type === "FunctionDeclaration") {
            addon.ownMethods.add(chain.parts[chain.parts.length - 1]);
          }
        });
      } else if (node.type === "FunctionDeclaration" && node.identifier) {
        const chain = chainOf(node.identifier);
        if (chain && chain.parts.length === 1 && !chain.isLocal && !node.isLocal) addon.ownGlobals.add(chain.parts[0]);
        if (chain && chain.parts.length > 1) addon.ownMethods.add(chain.parts[chain.parts.length - 1]);
      } else if (node.type === "TableKeyString" && node.value.type === "FunctionDeclaration") {
        addon.ownMethods.add(node.key.name);
      } else if (node.type === "CallExpression") {
        const name = node.base.type === "Identifier" ? node.base.name : null;
        const frameName = stringValue(node.arguments[1]);
        if (name === "CreateFrame" && frameName && !frameName.includes("$")) addon.ownGlobals.add(frameName);
      }
    });
  }

  // The second pass: everything the addon uses of the game.
  for (const { rel, tree } of trees) {
    const here = (node) => `${rel}:${node.loc.start.line}`;
    walk(tree.body, (node, parent) => {
      if (node.type === "Identifier" && node.isLocal === false) {
        // The name on the left of an assignment is written, not read.
        const written = parent && parent.type === "AssignmentStatement" && parent.variables.includes(node);
        if (!written) use(addon.refs.globals, node.name, here(node));
      }
      if (node.type === "MemberExpression") {
        const outer = !(parent && parent.type === "MemberExpression" && parent.base === node);
        const chain = chainOf(node);
        if (chain && !chain.isLocal && outer) use(addon.refs.chains, chain.parts.join("."), here(node));
        if ((!chain || chain.isLocal) && node.indexer === ":") use(addon.refs.methods, node.identifier.name, here(node));
      }
      if (node.type === "StringLiteral") {
        const value = stringValue(node);
        if (typeof value !== "string") return;
        if (/^[A-Z][A-Z0-9]*(_[A-Z0-9]+)+$/.test(value)) use(addon.refs.eventLike, value, here(node));
        for (const match of value.matchAll(/\|A:([^:|]+):/g)) use(addon.refs.atlases, match[1], here(node));
        // A text that looks like a template, e.g. in a table with settings.
        if (/^[A-Za-z0-9_]+Template(\s*,\s*[A-Za-z0-9_]+)*$/.test(value) &&
            !(parent && /CallExpression$/.test(parent.type))) {
          value.split(/\s*,\s*/).forEach((template) => use(addon.refs.templates, template, here(node), { soft: true }));
        }
      }
      if (node.type === "CallExpression" || node.type === "StringCallExpression") {
        const callee = node.base;
        const name = callee.type === "MemberExpression" ? callee.identifier.name
          : callee.type === "Identifier" ? callee.name : null;
        if (!name) return;
        const callArgs = node.arguments || (node.argument ? [node.argument] : []);
        const text = (index) => stringValue(callArgs[index]);
        if (/Event/.test(name) && /^(Register|Unregister|Is)/.test(name)) {
          callArgs.forEach((arg) => {
            const value = stringValue(arg);
            if (value && /^[A-Z][A-Z0-9_]+$/.test(value)) use(addon.refs.events, value, here(node));
          });
        }
        const templateIndex = name === "CreateFrame" ? 3 : /^Create(Frame|Texture|FontString|Object)?Pool$/.test(name) ? 2 : -1;
        if (name === "CreateFrame" || name === "CreateFramePool") {
          if (text(0)) use(addon.refs.frameTypes, text(0), here(node));
        }
        if (templateIndex !== -1 && text(templateIndex)) {
          text(templateIndex).split(/\s*,\s*/).filter(Boolean)
            .forEach((template) => use(addon.refs.templates, template, here(node)));
        } else if (text(0) && /^[A-Za-z0-9_]+Template$/.test(text(0)) && /Template|Initializer|Inherit/.test(name)) {
          use(addon.refs.templates, text(0), here(node), { soft: true });
        }
        if (/^(Set(Normal|Pushed|Highlight|Disabled|Checked)?Atlas|CreateAtlasMarkup|GetAtlasInfo|SetAtlasTexture)$/.test(name) && text(0)) {
          use(addon.refs.atlases, text(0), here(node));
        }
        if (name === "CreateFontString" && text(2)) use(addon.refs.fonts, text(2), here(node));
        if (/^Set(Normal|Highlight|Disabled)?FontObject$/.test(name) && text(0)) use(addon.refs.fonts, text(0), here(node));
        if (/^(GetCVar|SetCVar|GetCVarBool|GetCVarDefault|GetCVarInfo|RegisterCVar)$/.test(name) && text(0)) {
          use(addon.refs.cvars, text(0), here(node));
        }
        if (name === "hooksecurefunc") {
          if (callArgs.length === 2 && text(0)) use(addon.refs.hooks, text(0), here(node));
          if (callArgs.length === 3 && text(1)) {
            const owner = chainOf(callArgs[0]);
            const ownerName = owner && !owner.isLocal ? owner.parts.join(".") : "";
            use(addon.refs.hooks, `${ownerName}:${text(1)}`, here(node));
          }
        }
      }
    });
  }
  return addon;
}

// ---------------------------------------------------------------------------
// 2. The game's source code: which files are loaded, and an index of everything defined
// ---------------------------------------------------------------------------

// Works out which files the game version loads, in load order, from Blizzard's TOC files
// and the XML files' <Script> and <Include>.
function loadedFiles(addonsFolder, game) {
  const byLowerPath = new Map();
  for (const file of listFiles(addonsFolder)) byLowerPath.set(file.toLowerCase(), file);
  const find = (base, rel) => byLowerPath.get(normalize(join(base, rel.replace(/\\/g, "/"))).toLowerCase());
  const words = (text) => text.split(/[,\s]+/).map((word) => word.trim().toLowerCase()).filter(Boolean);
  const conditionsOf = (text) => [...text.matchAll(/\[([A-Za-z]+)\s+([^\]]*)\]/g)]
    .map((match) => ({ key: match[1].toLowerCase(), values: words(match[2]) }));
  const allowed = (conditions) => conditions.every(({ key, values }) => {
    const matchesGame = values.some((value) => game.types.includes(value));
    if (key === "allowloadgametype") return matchesGame;
    if (key === "excludeloadgametype") return !matchesGame;
    if (key === "allowload") return values.includes("game") || values.includes("both");
    return true;
  });

  const loaded = [];
  const seen = new Set();
  const addXml = (file) => {
    const folder = dirname(file);
    for (const match of readFileSync(file, "utf8").matchAll(/<(?:Script|Include)\s+file\s*=\s*"([^"]+)"/gi)) {
      add(find(folder, match[1]));
    }
  };
  const add = (file) => {
    if (!file || seen.has(file)) return;
    seen.add(file);
    loaded.push(file);
    if (/\.xml$/i.test(file)) addXml(file);
  };

  let addonCount = 0;
  for (const addon of readdirSync(addonsFolder).sort()) {
    const folder = join(addonsFolder, addon);
    if (!statSync(folder).isDirectory()) continue;
    // The most specific TOC file the game version reads.
    const tocs = readdirSync(folder).filter((name) => /\.toc$/i.test(name));
    let tocName = null;
    for (const suffix of game.suffixes) {
      const wanted = (suffix ? `${addon}_${suffix}` : addon).toLowerCase() + ".toc";
      tocName = tocs.find((name) => name.toLowerCase() === wanted);
      if (tocName) break;
    }
    if (!tocName) continue;
    const lines = readFileSync(join(folder, tocName), "utf8").split(/\r?\n/);
    const headerConditions = [];
    for (const line of lines) {
      const header = line.match(/^##\s*(AllowLoadGameType|ExcludeLoadGameType|AllowLoad)\s*:\s*([^[]*)(.*)$/i);
      if (header && allowed(conditionsOf(header[3] || ""))) {
        headerConditions.push({ key: header[1].toLowerCase(), values: words(header[2]) });
      }
    }
    if (!allowed(headerConditions)) continue;
    addonCount += 1;
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      if (!allowed(conditionsOf(line))) continue;
      const rel = line.replace(/\[[A-Za-z]+\s+[^\]]*\]/g, "")
        .replace(/\[Family\]/gi, game.family).replace(/\[Game\]/gi, game.game).trim();
      if (rel && !/\[\w+\]/.test(rel)) add(find(folder, rel));
    }
  }
  return { files: loaded, addonCount };
}

// All named definitions in a Lua file: functions (function A.B:C) and assignments
// (A.B = ...). "top" is true for statements directly in the file, which the watching of whole
// files splits the file by. "methodCalls" are the file's calls with a colon (x:Name(...)), which
// show which methods the game's own code uses – also widget methods the documentation does not cover.
function luaDefinitions(text) {
  const tree = parseLua(text);
  const definitions = [];
  const methodCalls = [];
  const topLevel = new Set(tree.body);
  const lineAt = (node) => node.loc.start.line;
  const add = (node, chain, isLocalStatement) => {
    definitions.push({
      name: chain.parts.join("."),
      isLocal: chain.isLocal || isLocalStatement,
      top: topLevel.has(node),
      isFunction: node.type === "FunctionDeclaration" ||
        (node.init || []).some((init) => init && init.type === "FunctionDeclaration"),
      start: node.range[0], end: node.range[1], line: lineAt(node),
    });
  };
  walk(tree.body, (node) => {
    if (node.type === "FunctionDeclaration" && node.identifier) {
      const chain = chainOf(node.identifier);
      if (chain) add(node, chain, node.isLocal === true);
    } else if (node.type === "AssignmentStatement") {
      for (const variable of node.variables) {
        const chain = chainOf(variable);
        if (chain) add(node, chain, false);
      }
    } else if (node.type === "LocalStatement" && topLevel.has(node)) {
      for (const variable of node.variables) add(node, { parts: [variable.name], isLocal: true }, true);
    }
    if (/^(Call|StringCall|TableCall)Expression$/.test(node.type) &&
        node.base.type === "MemberExpression" && node.base.indexer === ":") {
      methodCalls.push({ name: node.base.identifier.name, line: lineAt(node) });
    }
  });
  return { definitions, methodCalls };
}

// All elements with name="..." in an XML file, with where they start and end.
function xmlElements(text) {
  const elements = [];
  const stack = [];
  const pattern = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([A-Za-z_][\w.]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
  const attribute = (attributes, name) => {
    const match = attributes.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"));
    return match ? (match[1] ?? match[2]) : null;
  };
  const list = (value) => (value ? value.split(",").map((item) => item.trim()).filter(Boolean) : []);
  const record = (entry, end) => {
    if (!entry.name || entry.name.includes("$")) return;
    elements.push({
      tag: entry.tag, name: entry.name, start: entry.start, end, depth: entry.depth,
      inherits: list(attribute(entry.attributes, "inherits")),
      mixins: [...list(attribute(entry.attributes, "mixin")), ...list(attribute(entry.attributes, "secureMixin"))],
      virtual: /^true$/i.test(attribute(entry.attributes, "virtual") || ""),
      intrinsic: /^true$/i.test(attribute(entry.attributes, "intrinsic") || ""),
    });
  };
  for (const match of text.matchAll(pattern)) {
    if (!match[2]) continue; // a comment or CDATA
    const [whole, closing, tag, attributes, selfClosing] = match;
    if (closing) {
      // Closes the nearest open element with the same name. Junk in between (e.g. "a<b" in a
      // script) is thrown away.
      for (let index = stack.length - 1; index >= 0; index -= 1) {
        if (stack[index].tag === tag) {
          record(stack[index], match.index + whole.length);
          stack.length = index;
          break;
        }
      }
      continue;
    }
    const entry = { tag, attributes, name: attribute(attributes, "name"), start: match.index, depth: stack.length };
    if (selfClosing) record(entry, match.index + whole.length);
    else stack.push(entry);
  }
  return elements;
}

// The blocks in a file from the game's API documentation: functions, events and tables (enums,
// constants, structures). Every block starts with "\t\t{" and ends with "\t\t},".
function docBlocks(text) {
  const namespace = (text.match(/^\tNamespace = "([^"]+)"/m) || [])[1] || null;
  const isScriptObject = /^\tType = "ScriptObject"/m.test(text);
  const lines = text.split("\n");
  const blocks = [];
  let section = null;
  let start = -1;
  lines.forEach((line, index) => {
    const clean = line.replace(/\r$/, "");
    const sectionMatch = clean.match(/^\t(Functions|Events|Tables|Predicates) =$/);
    if (sectionMatch) section = sectionMatch[1];
    else if (clean === "\t\t{") start = index;
    else if (/^\t\t\},?$/.test(clean) && start !== -1) {
      const body = lines.slice(start, index + 1).join("\n");
      const name = (body.match(/^\t\t\tName = "([^"]+)"/m) || [])[1];
      const type = (body.match(/^\t\t\tType = "([^"]+)"/m) || [])[1];
      const literalName = (body.match(/^\t\t\tLiteralName = "([^"]+)"/m) || [])[1];
      if (name) blocks.push({ section, name, type, literalName, text: body, line: start + 1 });
      start = -1;
    }
  });
  return { namespace, isScriptObject, blocks };
}

// Builds an index from a set of files: the new source code (all loaded files) or the
// few files needed from an older state.
function buildIndex(files, { includeFile = () => true } = {}) {
  const index = {
    texts: new Map(), // relative path → text
    lua: new Map(), // "A.B.C" → [{ file, line, text, isFunction }]
    luaLocal: new Map(), // the same for the files' local tables and functions (only for watching)
    methodNames: new Map(), // "C" → the number of definitions of something:C
    calledMethods: new Map(), // "C" → { file, line, count }: the game's own calls x:C(...)
    xml: new Map(), // name → [{ file, line, text, tag, inherits, mixins, virtual, intrinsic }]
    parentKeys: new Set(),
    mixinParents: new Map(), // mixin → [mixins it builds on]
    apis: new Map(), // "C_Item.GetItemInfo" or "GetTime" → [{ file, line, text }]
    widgetMethods: new Set(),
    events: new Map(), // "BAG_UPDATE" → [{ file, line, text }]
    tables: new Map(), // "ItemClass" → [{ file, line, text, type }]
    luaParts: new Map(), // file → the definitions in the file (for watching whole files)
    xmlParts: new Map(),
    unparsed: [],
    allText: "",
  };
  const push = (map, key, value) => {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(value);
  };
  const called = (name, file, line) => {
    const entry = index.calledMethods.get(name);
    if (entry) entry.count += 1;
    else index.calledMethods.set(name, { file, line, count: 1 });
  };
  const pieces = [];
  for (const { rel, text } of files) {
    if (!includeFile(rel)) continue;
    index.texts.set(rel, text);
    if (rel.startsWith(DOCS_FOLDER + "/")) {
      const { namespace, isScriptObject, blocks } = docBlocks(text);
      for (const block of blocks) {
        const entry = { file: rel, line: block.line, text: block.text, type: block.type };
        if (block.type === "Function") {
          if (isScriptObject) index.widgetMethods.add(block.name);
          else push(index.apis, namespace ? `${namespace}.${block.name}` : block.name, entry);
        } else if (block.type === "Event" && block.literalName) {
          push(index.events, block.literalName, entry);
        } else if (block.section === "Tables") {
          push(index.tables, block.name, entry);
        }
      }
      continue;
    }
    pieces.push(text);
    if (/\.lua$/i.test(rel)) {
      let definitions;
      let methodCalls;
      try {
        ({ definitions, methodCalls } = luaDefinitions(text));
      } catch {
        index.unparsed.push(rel);
        continue;
      }
      index.luaParts.set(rel, definitions);
      for (const call of methodCalls) called(call.name, rel, call.line);
      for (const definition of definitions) {
        const last = definition.name.slice(definition.name.lastIndexOf(".") + 1);
        if (definition.name.includes(".") && definition.isFunction) {
          index.methodNames.set(last, (index.methodNames.get(last) || 0) + 1);
        }
        push(definition.isLocal ? index.luaLocal : index.lua, definition.name, {
          file: rel, line: definition.line, text: text.slice(definition.start, definition.end),
          isFunction: definition.isFunction,
        });
      }
      for (const match of text.matchAll(/^[ \t]*([A-Za-z_]\w*)\s*=\s*CreateFromMixins\(([^)]*)\)/gm)) {
        index.mixinParents.set(match[1], match[2].split(",").map((name) => name.trim()).filter(Boolean));
      }
    } else if (/\.xml$/i.test(rel)) {
      const elements = xmlElements(text);
      index.xmlParts.set(rel, elements);
      for (const element of elements) {
        push(index.xml, element.name, {
          file: rel, line: text.slice(0, element.start).split("\n").length, text: text.slice(element.start, element.end),
          tag: element.tag, inherits: element.inherits, mixins: element.mixins,
          virtual: element.virtual, intrinsic: element.intrinsic,
        });
      }
      for (const match of text.matchAll(/\sparent(?:Key|Array)\s*=\s*"([^"]+)"/g)) index.parentKeys.add(match[1]);
      // The scripts in XML (<OnLoad> and others) are not read by the parser, so the calls are found in the text.
      for (const match of text.matchAll(/:([A-Za-z_]\w*)\s*\(/g)) {
        const known = index.calledMethods.has(match[1]);
        called(match[1], rel, known ? 0 : text.slice(0, match.index).split("\n").length);
      }
    }
  }
  index.allText = pieces.join("\n");
  return index;
}

// ---------------------------------------------------------------------------
// 3. Look up every item in the index
// ---------------------------------------------------------------------------

// The mixin tables for a named frame or template: its own and the inherited templates'.
function mixinsOf(index, name, seen = new Set()) {
  if (seen.has(name)) return [];
  seen.add(name);
  const result = [];
  for (const element of index.xml.get(name) || []) {
    for (const mixin of element.mixins) {
      result.push(mixin);
      for (const parent of mixinAncestors(index, mixin)) result.push(parent);
    }
    for (const template of element.inherits) result.push(...mixinsOf(index, template, seen));
  }
  return [...new Set(result)];
}

function mixinAncestors(index, mixin, seen = new Set()) {
  if (seen.has(mixin)) return [];
  seen.add(mixin);
  const result = [];
  for (const parent of index.mixinParents.get(mixin) || []) {
    result.push(parent, ...mixinAncestors(index, parent, seen));
  }
  return result;
}

// A template and the templates it inherits, in order.
function templateChain(index, name, seen = new Set()) {
  if (seen.has(name)) return [];
  seen.add(name);
  const result = [];
  for (const element of index.xml.get(name) || []) {
    result.push({ name, ...element });
    for (const template of element.inherits) result.push(...templateChain(index, template, seen));
  }
  return result;
}

// The function's documentation plus the structures it receives and returns.
function apiDefinitions(index, name) {
  const blocks = index.apis.get(name);
  if (!blocks) return null;
  const result = [...blocks];
  const seen = new Set();
  const addTypes = (text, depth) => {
    for (const match of text.matchAll(/\b(?:Type|InnerType) = "([A-Za-z0-9_]+)"/g)) {
      const typeName = match[1];
      if (seen.has(typeName)) continue;
      seen.add(typeName);
      for (const table of index.tables.get(typeName) || []) {
        if (table.type !== "Structure") continue;
        result.push(table);
        if (depth < 2) addTypes(table.text, depth + 1);
      }
    }
  };
  blocks.forEach((block) => addTypes(block.text, 0));
  return result;
}

const FLAG_LABELS = [
  [/IsProtectedFunction = true/, "protected (may not be called by addons in combat, or at all)"],
  [/HasRestrictions = true/, "restricted (needs e.g. a click from the player)"],
  [/SecretArguments = "NotAllowed"/, "does not accept secret values"],
  [/SecretReturns = true|SecretWhen\w+ = true/, "can return secret values"],
];

function resolver(index) {
  const mentions = new Map();
  const mentioned = (name) => {
    if (!mentions.has(name)) {
      mentions.set(name, new RegExp(`(?<![\\w.])${escapeRegExp(name)}(?![\\w])`).test(index.allText));
    }
    return mentions.get(name);
  };
  const lua = (name) => index.lua.get(name) || null;
  const found = (kind, level, definitions, extra = {}) => ({ status: "ok", kind, level, definitions, ...extra });
  const exists = (kind) => ({ status: "ok", kind, level: "none", definitions: [] });
  const missing = (kind, note) => ({ status: "missing", kind, level: "none", definitions: [], note });
  // A method the documentation does not cover but the game's own code calls (x:Name(...)).
  // It counts as existing, and the report shows where the game calls it.
  const calledOnly = (kind, name) => {
    const call = index.calledMethods.get(name);
    return call ? { status: "ok", kind, level: "none", definitions: [], calledOnly: call } : null;
  };

  // The method M on the global object owner: own definition, mixin, widget API or field.
  function member(owner, name, level) {
    const direct = lua(`${owner}.${name}`);
    if (direct) return found("function", level, direct);
    const viaMixin = mixinsOf(index, owner).flatMap((mixin) => lua(`${mixin}.${name}`) || []);
    if (viaMixin.length > 0) return found("method", level, viaMixin);
    const viaLuaMixin = mixinAncestors(index, owner).flatMap((mixin) => lua(`${mixin}.${name}`) || []);
    if (viaLuaMixin.length > 0) return found("method", level, viaLuaMixin);
    if (index.widgetMethods.has(name)) return exists("widget method");
    if (index.parentKeys.has(name)) return exists("field");
    if (index.methodNames.has(name)) return exists("method");
    const used = new RegExp(`(?<![\\w])${escapeRegExp(owner)}[.:]${escapeRegExp(name)}(?![\\w])`).test(index.allText) ||
      new RegExp(`\\bself[.:]${escapeRegExp(name)}(?![\\w])`).test(index.allText);
    if (used) return exists("field");
    return calledOnly("method", name) || missing("member", `${owner} has no member ${name} in the game's code`);
  }

  return {
    global(name) {
      const api = apiDefinitions(index, name);
      if (api) return found("API", "high", api);
      const definitions = lua(name);
      if (definitions) {
        return found(definitions.some((definition) => definition.isFunction) ? "function" : "value", "low", definitions);
      }
      const elements = index.xml.get(name);
      if (elements) return found(elements[0].virtual ? "template" : "frame", "low", elements);
      return mentioned(name) ? exists("global name") : missing("global name");
    },
    chain(name) {
      const parts = name.split(".");
      const root = parts[0];
      if (root.startsWith("C_")) {
        const key = parts.slice(0, 2).join(".");
        const api = apiDefinitions(index, key);
        if (api) return found("API", "high", api);
        return new RegExp(`${escapeRegExp(key)}(?![\\w])`).test(index.allText)
          ? exists("API without documentation") : missing("API");
      }
      if (root === "Enum" || root === "Constants") {
        const tables = index.tables.get(parts[1]);
        if (!tables) {
          return new RegExp(`${escapeRegExp(parts.slice(0, 2).join("."))}(?![\\w])`).test(index.allText)
            ? exists(root) : missing(root);
        }
        if (parts.length === 2) return found(root, "high", tables);
        const lines = tables.flatMap((table) => table.text.split("\n")
          .filter((line) => new RegExp(`Name = "${escapeRegExp(parts[2])}"`).test(line))
          .map((line) => ({ file: table.file, line: table.line, text: line.trim() })));
        return lines.length > 0 ? found(root, "high", lines)
          : missing(root, `${parts.slice(0, 2).join(".")} has no value ${parts[2]}`);
      }
      const whole = lua(name);
      if (whole) return found("function", "low", whole);
      return member(root, parts[1], "low");
    },
    method(name) {
      if (index.widgetMethods.has(name) || index.methodNames.has(name)) return exists("method");
      return calledOnly("method", name) ||
        missing("method", "exists neither as a widget method, in any of the game's tables nor in the game's own calls");
    },
    event(name) {
      const blocks = index.events.get(name);
      return blocks ? found("event", "high", blocks) : missing("event");
    },
    template(name) {
      const chain = templateChain(index, name);
      return chain.length > 0 ? found("template", "high", chain) : missing("template");
    },
    frameType(name) {
      // The game does not care about upper and lower case in frame types ("BUTTON" is fine).
      const lower = name.toLowerCase();
      if ([...FRAME_TYPES].some((type) => type.toLowerCase() === lower)) return exists("frame type");
      const intrinsicName = [...index.xml.keys()].find((key) => key.toLowerCase() === lower) || name;
      const elements = (index.xml.get(intrinsicName) || []).filter((element) => element.intrinsic);
      return elements.length > 0 ? found("frame type", "high", elements) : missing("frame type");
    },
    atlas(name) {
      return index.allText.toLowerCase().includes(name.toLowerCase()) ? exists("atlas image")
        : { status: "unknown", kind: "atlas image", level: "none", definitions: [],
          note: "not mentioned in the game's code – the images are in the game's data, so check in the game" };
    },
    font(name) {
      const elements = index.xml.get(name);
      if (elements) return found("font", "low", elements);
      return mentioned(name) ? exists("font") : missing("font");
    },
    cvar(name) {
      return index.allText.includes(`"${name}"`) ? exists("CVar")
        : { status: "unknown", kind: "CVar", level: "none", definitions: [],
          note: "not mentioned in the game's code – check in the game with /dump GetCVar(\"" + name + "\")" };
    },
    hook(name) {
      const [owner, method] = name.includes(":") ? name.split(":") : [null, name];
      if (owner === null) {
        const definitions = lua(method);
        return definitions ? found("hook", "high", definitions)
          : missing("hook", "the function is not defined in the game's code, so the hook does nothing or gives an error");
      }
      if (owner !== "") {
        const result = member(owner, method, "high");
        return result.status === "ok" ? { ...result, kind: "hook" } : result;
      }
      // A hook on a local variable: the method is looked up by its name. If it exists in a few
      // places all are watched, otherwise it is enough that it exists.
      const candidates = [...index.lua].filter(([key]) => key.endsWith(`.${method}`)).flatMap(([, list]) => list);
      if (candidates.length > 0 && candidates.length <= 3) return found("hook", "high", candidates);
      if (candidates.length > 3 || index.widgetMethods.has(method) || index.methodNames.has(method)) {
        return { ...exists("hook"), note: "the method exists in several tables – add the right one to watch.txt to watch it" };
      }
      return calledOnly("hook", method) || missing("hook", "no method with that name in the game's code");
    },
    // A line in watch.txt that is a name: function, method, template, frame, event or API.
    watched(name) {
      const key = name.replace(/:/g, ".");
      const definitions = lua(key) || apiDefinitions(index, key) || index.events.get(name) ||
        index.luaLocal.get(key) || null;
      if (definitions) return found("watched", "high", definitions);
      const chain = templateChain(index, name);
      if (chain.length > 0) return found("watched", "high", chain);
      if (key.includes(".")) {
        const [owner, method] = [key.slice(0, key.lastIndexOf(".")), key.slice(key.lastIndexOf(".") + 1)];
        const result = member(owner, method, "high");
        if (result.status === "ok" && result.definitions.length > 0) return { ...result, kind: "watched" };
      }
      return missing("watched", "not found in the game's code");
    },
    flags(definitions) {
      const text = definitions.length > 0 ? definitions[0].text.split(/\n\t\t\t(?:Arguments|Returns) =/)[0] : "";
      return FLAG_LABELS.filter(([pattern]) => pattern.test(text)).map(([, label]) => label);
    },
  };
}

// ---------------------------------------------------------------------------
// 4. The watch list
// ---------------------------------------------------------------------------

function readWatchList(addonFolder) {
  const path = join(addonFolder, WATCH_FILE);
  const list = { symbols: [], paths: [], ignored: new Map(), exists: existsSync(path) };
  if (!list.exists) return list;
  for (const raw of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const [what, ...reasonParts] = line.split(/\s+--\s+/);
    const reason = reasonParts.join(" -- ").trim();
    const ignore = what.match(/^ignore\s+(\S+)$/i);
    if (ignore) list.ignored.set(ignore[1], reason);
    else if (/[\\/]/.test(what) || /\.(lua|xml)$/i.test(what)) {
      list.paths.push({ path: what.trim().replace(/\\/g, "/").replace(/^Interface\/AddOns\//i, ""), reason });
    } else list.symbols.push({ name: what.trim(), reason });
  }
  return list;
}

// Splits a watched file into named pieces (functions in Lua, named elements in XML) and
// a rest, so that the report can say which function changed.
function fileParts(index, rel) {
  const text = index.texts.get(rel);
  const parts = new Map();
  if (text === undefined) return null;
  const spans = [];
  const add = (name, start, end) => {
    let key = name;
    for (let count = 2; parts.has(key); count += 1) key = `${name} #${count}`;
    parts.set(key, text.slice(start, end));
    spans.push([start, end]);
  };
  if (index.luaParts.has(rel)) {
    for (const definition of index.luaParts.get(rel)) {
      if (definition.top && definition.isFunction) {
        add((definition.isLocal ? "local " : "") + definition.name, definition.start, definition.end);
      }
    }
  } else if (index.xmlParts.has(rel)) {
    for (const element of index.xmlParts.get(rel)) {
      if (element.depth === 1) add(`<${element.tag} ${element.name}>`, element.start, element.end);
    }
  }
  // The rest: the file without the pieces, so that changes outside the functions also show.
  let rest = "";
  let position = 0;
  for (const [start, end] of spans.sort((a, b) => a[0] - b[0])) {
    if (start < position) continue;
    rest += text.slice(position, start);
    position = end;
  }
  rest += text.slice(position);
  parts.set("(outside the functions)", rest.replace(/\n{3,}/g, "\n\n"));
  return parts;
}

// ---------------------------------------------------------------------------
// 5. Differences line by line
// ---------------------------------------------------------------------------

function lineDiff(oldText, newText, context = 2) {
  const a = oldText.replace(/\r/g, "").split("\n").map((line) => line.replace(/[ \t]+$/, ""));
  const b = newText.replace(/\r/g, "").split("\n").map((line) => line.replace(/[ \t]+$/, ""));
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head += 1;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail += 1;
  const midA = a.slice(head, a.length - tail);
  const midB = b.slice(head, b.length - tail);
  if (midA.length * midB.length > 6_000_000) return null;
  // The longest common subsequence.
  const width = midB.length + 1;
  const table = new Uint32Array((midA.length + 1) * width);
  for (let i = midA.length - 1; i >= 0; i -= 1) {
    for (let j = midB.length - 1; j >= 0; j -= 1) {
      table[i * width + j] = midA[i] === midB[j]
        ? table[(i + 1) * width + j + 1] + 1
        : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
    }
  }
  const operations = [];
  for (let k = 0; k < head; k += 1) operations.push([" ", a[k]]);
  let i = 0;
  let j = 0;
  while (i < midA.length || j < midB.length) {
    if (i < midA.length && j < midB.length && midA[i] === midB[j]) {
      operations.push([" ", midA[i]]);
      i += 1;
      j += 1;
    } else if (i < midA.length && (j === midB.length || table[(i + 1) * width + j] >= table[i * width + j + 1])) {
      operations.push(["-", midA[i]]); // removed lines first, then the new ones
      i += 1;
    } else {
      operations.push(["+", midB[j]]);
      j += 1;
    }
  }
  for (let k = a.length - tail; k < a.length; k += 1) operations.push([" ", a[k]]);
  // Only changed lines and a few lines around them.
  const keep = new Array(operations.length).fill(false);
  operations.forEach(([sign], position) => {
    if (sign === " ") return;
    for (let k = Math.max(0, position - context); k <= Math.min(operations.length - 1, position + context); k += 1) keep[k] = true;
  });
  const lines = [];
  let skipped = false;
  operations.forEach(([sign, line], position) => {
    if (!keep[position]) {
      skipped = true;
      return;
    }
    if (skipped && lines.length > 0) lines.push("  ⋮");
    skipped = false;
    lines.push(`${sign} ${line}`);
  });
  return lines;
}

// ---------------------------------------------------------------------------
// 6. Main program
// ---------------------------------------------------------------------------

if (!target) {
  fail("Usage: node check-game.mjs <addon folder> [--fetch] [--source <folder>] [--save] [--list] [--full] [--game forever|retail]");
}
const addonFolder = resolve(target);
if (!existsSync(addonFolder) || !statSync(addonFolder).isDirectory()) fail(`Cannot find a folder: ${addonFolder}`);

const addon = readAddon(addonFolder);
const wantedGame = optionValue("--game");
if (wantedGame && !GAMES[wantedGame]) fail(`Unknown game version "${wantedGame}". Choose forever or retail.`);
const gameKeys = wantedGame ? [wantedGame] : [...addon.interfaces.keys()].filter((key) => GAMES[key]);
if (gameKeys.length === 0) {
  const found = [...addon.interfaces.keys()].join(", ") || "no ## Interface: in the TOC file";
  fail(`The script knows retail and WoW Forever, but the addon is built for: ${found}. Choose with --game if that is wrong.`);
}
if (hasFlag("--source") && gameKeys.length > 1) {
  fail("The addon is built for several game versions. Choose one with --game when you give --source.");
}

const baselinePath = join(addonFolder, BASELINE_FILE);
let baseline = { format: 1, games: {} };
if (existsSync(baselinePath)) {
  try {
    baseline = JSON.parse(readFileSync(baselinePath, "utf8"));
    // Older states (before v0.17.0) used a Swedish name for the rest of a watched file.
    for (const game of Object.values(baseline.games || {})) {
      for (const symbol of Object.values(game.symbols || {})) {
        if (symbol.p && "(utanför funktionerna)" in symbol.p) {
          symbol.p["(outside the functions)"] = symbol.p["(utanför funktionerna)"];
          delete symbol.p["(utanför funktionerna)"];
        }
      }
    }
  } catch (error) {
    fail(`${BASELINE_FILE} cannot be read (${error.message}). Fix the file or delete it.`);
  }
}

let exitCode = 0;
for (const gameKey of gameKeys) {
  if (checkGame(gameKey) > 0) exitCode = 1;
}
if (hasFlag("--save")) {
  mkdirSync(dirname(baselinePath), { recursive: true });
  writeFileSync(baselinePath, formatBaseline(baseline));
  console.log(`\nSaved: ${BASELINE_FILE}. Commit the file together with the fixes.`);
}
process.exit(exitCode);

// Writes the state with one item per line, so that git clearly shows what changed.
function formatBaseline(data) {
  const lines = ["{", '  "format": 1,',
    '  "note": "Written by check-game.mjs (wow-addon-skills). Fingerprints of the game code this addon relies on. Do not edit by hand.",',
    '  "games": {'];
  const games = Object.keys(data.games).sort();
  games.forEach((key, gameIndex) => {
    const game = data.games[key];
    lines.push(`    ${JSON.stringify(key)}: {`);
    for (const field of ["branch", "build", "commit", "saved"]) lines.push(`      ${JSON.stringify(field)}: ${JSON.stringify(game[field])},`);
    lines.push('      "symbols": {');
    const names = Object.keys(game.symbols).sort();
    names.forEach((name, index) => {
      lines.push(`        ${JSON.stringify(name)}: ${JSON.stringify(game.symbols[name])}${index < names.length - 1 ? "," : ""}`);
    });
    lines.push("      }", `    }${gameIndex < games.length - 1 ? "," : ""}`);
  });
  lines.push("  }", "}", "");
  return lines.join("\n");
}

function checkGame(gameKey) {
  const game = GAMES[gameKey];
  const sourceFolder = resolve(optionValue("--source") ||
    join(homedir(), ".cache", "wow-addon-skills", `wow-ui-source-${game.branch}`));
  const saved = baseline.games[gameKey] || null;

  // Fetch or update the source code.
  if (hasFlag("--fetch")) {
    try {
      if (!existsSync(join(sourceFolder, ".git"))) {
        mkdirSync(dirname(sourceFolder), { recursive: true });
        console.log(`Fetching the game's source code (branch ${game.branch}) to ${sourceFolder} ...`);
        execFileSync("git", ["clone", "--quiet", "--depth", "1", "--branch", game.branch, REPO_URL, sourceFolder], { stdio: "inherit" });
      } else {
        git(sourceFolder, "fetch", "--quiet", "--depth", "1", "origin", game.branch);
        git(sourceFolder, "checkout", "--quiet", "--detach", "FETCH_HEAD");
      }
    } catch (error) {
      fail(`Could not fetch the game's source code: ${String(error.message).split("\n")[0]}\nCheck the network, or give a folder with --source.`);
    }
  }
  const addonsFolder = join(sourceFolder, "Interface", "AddOns");
  if (!existsSync(addonsFolder)) {
    fail(`Cannot find the game's source code in ${sourceFolder}.\nFetch it with --fetch, or give the folder with --source <folder> ` +
      `(a copy of ${REPO_URL}, branch ${game.branch}).`);
  }
  const commit = tryGit(sourceFolder, "rev-parse", "HEAD");
  const build = tryGit(sourceFolder, "log", "-1", "--format=%s") || "unknown build";
  const hasCamelot = readdirSync(addonsFolder).some((name) => existsSync(join(addonsFolder, name, "Camelot")));
  if (hasCamelot !== (gameKey === "forever")) {
    fail(`The source code in ${sourceFolder} does not look like the branch ${game.branch} (${game.label}). ` +
      "Switch branch, fetch with --fetch or choose the game version with --game.");
  }
  // The old state is needed to show differences. Fetched if possible.
  const canShowOld = () => Boolean(saved && saved.commit && commit && tryGit(sourceFolder, "cat-file", "-e", `${saved.commit}^{commit}`) !== null);
  if (saved && saved.commit && commit && saved.commit !== commit && !canShowOld() && hasFlag("--fetch")) {
    tryGit(sourceFolder, "fetch", "--quiet", "--depth", "1", "origin", saved.commit);
  }

  // The index of the game's code.
  const { files: loaded, addonCount } = loadedFiles(addonsFolder, game);
  const docsFolder = join(addonsFolder, DOCS_FOLDER);
  const docFiles = existsSync(docsFolder) ? listFiles(docsFolder).filter((file) => /\.lua$/i.test(file)) : [];
  const sourceFiles = [...new Set([...loaded, ...docFiles])]
    .filter((file) => /\.(lua|xml)$/i.test(file))
    .map((file) => ({ rel: toSlash(relative(addonsFolder, file)), text: readFileSync(file, "utf8") }));
  const index = buildIndex(sourceFiles);
  const lookup = resolver(index);
  const watch = readWatchList(addonFolder);

  // Look up everything the addon uses.
  const entries = new Map(); // key → { key, label, uses, result, reason }
  const addEntry = (key, label, uses, result, reason) => {
    entries.set(key, { key, label, uses, result, reason });
  };
  const own = (name) => addon.ownGlobals.has(name) || LUA_GLOBALS.has(name) || watch.ignored.has(name) ||
    /^(SLASH_|BINDING_)/.test(name);
  const isNamespace = (name) => /^C_/.test(name) || name === "Enum" || name === "Constants";
  for (const [name, { uses }] of addon.refs.globals) {
    if (own(name) || isNamespace(name)) continue;
    addEntry(`global ${name}`, name, uses, lookup.global(name));
  }
  for (const [name, { uses }] of addon.refs.chains) {
    const parts = name.split(".");
    if (own(parts[0]) || watch.ignored.has(name)) continue;
    // If the root does not exist, it is enough to say so once, on the root.
    const root = entries.get(`global ${parts[0]}`);
    if (root && root.result.status === "missing") continue;
    // Only as far as the game can answer: C_X.Y, Enum.X.Y and Object.Member.
    const depth = parts[0] === "Enum" || parts[0] === "Constants" ? 3 : 2;
    const short = parts.slice(0, Math.max(depth, index.lua.has(name) ? parts.length : 0)).join(".");
    const key = `use ${short}`;
    if (entries.has(key)) entries.get(key).uses.push(...uses);
    else addEntry(key, short, [...uses], lookup.chain(short));
  }
  for (const [name, { uses }] of addon.refs.methods) {
    if (addon.ownMethods.has(name) || STRING_METHODS.has(name) || watch.ignored.has(name) || watch.ignored.has(`:${name}`)) continue;
    addEntry(`method ${name}`, `:${name}`, uses, lookup.method(name));
  }
  for (const [name, { uses }] of addon.refs.events) {
    if (!watch.ignored.has(name)) addEntry(`event ${name}`, name, uses, lookup.event(name));
  }
  for (const [name, { uses }] of addon.refs.eventLike) {
    if (index.events.has(name) && !entries.has(`event ${name}`)) addEntry(`event ${name}`, name, uses, lookup.event(name));
  }
  for (const [name, { uses, soft }] of addon.refs.templates) {
    if (watch.ignored.has(name)) continue;
    const result = lookup.template(name);
    if (soft && result.status !== "ok") continue; // a text that only looks like a template name
    addEntry(`template ${name}`, name, uses, result);
  }
  for (const [name, { uses }] of addon.refs.frameTypes) {
    if (!watch.ignored.has(name)) addEntry(`frametype ${name}`, name, uses, lookup.frameType(name));
  }
  for (const [name, { uses }] of addon.refs.atlases) {
    if (!watch.ignored.has(name)) addEntry(`atlas ${name}`, name, uses, lookup.atlas(name));
  }
  for (const [name, { uses }] of addon.refs.fonts) {
    if (!own(name)) addEntry(`font ${name}`, name, uses, lookup.font(name));
  }
  for (const [name, { uses }] of addon.refs.cvars) {
    if (!watch.ignored.has(name)) addEntry(`cvar ${name}`, name, uses, lookup.cvar(name));
  }
  for (const [name, { uses }] of addon.refs.hooks) {
    const label = name.startsWith(":") ? `(lokal ram)${name}` : name;
    if (!watch.ignored.has(name)) addEntry(`hook ${name}`, label, uses, lookup.hook(name));
  }

  // The watching.
  for (const { name, reason } of watch.symbols) {
    addEntry(`watch ${name}`, name, [WATCH_FILE], lookup.watched(name), reason);
  }
  const fileEntries = new Map(); // key → Map(piece → text)
  for (const { path, reason } of watch.paths) {
    const prefix = path.replace(/\/+$/, "");
    const isFolder = path.endsWith("/") || !/\.(lua|xml)$/i.test(path);
    const matches = [...index.texts.keys()].filter((rel) =>
      (isFolder ? rel.toLowerCase().startsWith(prefix.toLowerCase() + "/") : rel.toLowerCase() === prefix.toLowerCase()) &&
      !rel.startsWith(DOCS_FOLDER + "/"));
    if (matches.length === 0) {
      addEntry(`watch ${path}`, path, [WATCH_FILE], {
        status: "missing", kind: "watched file", level: "none", definitions: [],
        note: "the file or folder does not exist, or is not loaded by the game version",
      }, reason);
      continue;
    }
    if (isFolder) {
      addEntry(`watchdir ${prefix}`, `${prefix}/ (which files exist)`, [WATCH_FILE], {
        status: "ok", kind: "watched folder", level: "high",
        definitions: [{ file: prefix, line: 0, text: matches.sort().join("\n") }],
      }, reason);
    }
    for (const rel of matches) {
      const parts = fileParts(index, rel);
      fileEntries.set(`watchfile ${rel}`, parts);
      addEntry(`watchfile ${rel}`, rel, [WATCH_FILE], {
        status: "ok", kind: "watched file", level: "high",
        definitions: [{ file: rel, line: 1, text: index.texts.get(rel) }],
      }, reason);
    }
  }

  // Fingerprints.
  const current = {};
  for (const entry of entries.values()) {
    const { result } = entry;
    if (result.status !== "ok" || result.definitions.length === 0) continue;
    const fingerprint = {
      h: hashText(result.definitions.map((definition) => definition.text).join("\n\u0000\n")),
      f: [...new Set(result.definitions.map((definition) => definition.file))],
    };
    if (fileEntries.has(entry.key)) {
      fingerprint.p = Object.fromEntries([...fileEntries.get(entry.key)].map(([name, text]) => [name, hashText(text)]));
    }
    current[entry.key] = fingerprint;
    entry.fingerprint = fingerprint;
  }

  // --- Report ---
  const interfaces = [...(addon.interfaces.get(gameKey) || [])];
  console.log(`Checking ${addon.name} against the game's source code: ${game.label}, branch ${game.branch}`);
  console.log(`Source code: ${build}${commit ? `, commit ${commit.slice(0, 7)}` : ""} – ${addonCount} of Blizzard's addons are loaded, ${sourceFiles.length} files.`);
  if (saved) console.log(`Saved state: ${saved.build}${saved.commit ? `, commit ${saved.commit.slice(0, 7)}` : ""}, saved ${saved.saved}.`);
  else console.log(`No saved state yet (${BASELINE_FILE}) – this is the first check.`);
  if (!watch.exists) console.log(`No watch list (${WATCH_FILE}) – only what the addon calls is checked.`);
  if (index.unparsed.length > 0) console.log(`Note: ${index.unparsed.length} of the game's Lua files could not be read and are not included.`);

  const version = (build.match(/^(\d+)\.(\d+)\.(\d+)/) || []).slice(1).map(Number);
  if (version.length === 3 && interfaces.length > 0) {
    const expected = String(version[0] * 10000 + version[1] * 100 + version[2]);
    if (!interfaces.includes(expected)) {
      console.log(`\n⚠ The game is version ${version.join(".")} (Interface ${expected}), but the TOC file has ${interfaces.join(", ")}. ` +
        "Change the number once the addon has been tried, otherwise it shows as out of date.");
    }
  }

  const where = (uses) => uses.slice(0, 3).join(", ") + (uses.length > 3 ? ` (+${uses.length - 3})` : "");
  const place = (definition) => (definition.line ? `${definition.file}:${definition.line}` : definition.file);
  const all = [...entries.values()].sort((a, b) => a.key.localeCompare(b.key));

  if (hasFlag("--list")) {
    console.log("\nEverything the addon uses of the game:");
    for (const entry of all) {
      const { result } = entry;
      const status = result.status === "ok" ? "✔" : result.status === "missing" ? "✖" : "?";
      const at = result.definitions.length > 0 ? `  → ${place(result.definitions[0])}` +
        (result.definitions.length > 1 ? ` (+${result.definitions.length - 1})` : "")
        : result.calledOnly ? `  → called in ${place(result.calledOnly)} (not in the documentation)` : "";
      console.log(`  ${status} ${result.kind}  ${entry.label}${at}  [${where(entry.uses)}]`);
    }
  }

  // Does everything exist?
  const missing = all.filter((entry) => entry.result.status === "missing");
  const unknown = all.filter((entry) => entry.result.status === "unknown");
  if (missing.length > 0) {
    console.log(`\n✖ MISSING IN THE GAME'S CODE (${missing.length}) – fix it, or add a line "ignore <name> -- why" in ${WATCH_FILE}:`);
    for (const entry of missing) {
      const before = saved && saved.symbols[entry.key] ? "  EXISTED in the saved state – removed or renamed in the game." : "";
      console.log(`  ${entry.result.kind}  ${entry.label}  [${where(entry.uses)}]${entry.result.note ? `\n      ${entry.result.note}` : ""}${before ? `\n    ${before}` : ""}`);
      if (entry.reason) console.log(`      watched because: ${entry.reason}`);
    }
  }
  if (unknown.length > 0) {
    console.log(`\n? CANNOT BE CHECKED HERE (${unknown.length}):`);
    for (const entry of unknown) console.log(`  ${entry.result.kind}  ${entry.label}  [${where(entry.uses)}]\n      ${entry.result.note}`);
  }
  // Methods that only show in the game's own calls: they exist, but not in the documentation.
  const calledOnly = all.filter((entry) => entry.result.calledOnly);
  if (calledOnly.length > 0) {
    console.log(`\nℹ ONLY IN THE GAME'S OWN CALLS (${calledOnly.length}) – not in the game's documentation, but the game's code calls them, so they count as existing:`);
    for (const entry of calledOnly) {
      const { count } = entry.result.calledOnly;
      console.log(`  ${entry.label}  → ${place(entry.result.calledOnly)}${count > 1 ? ` (+${count - 1} calls)` : ""}  [${where(entry.uses)}]`);
    }
  }

  // Calls the game restricts – good to know for errors about blocked actions.
  const flagged = all.map((entry) => ({ entry, flags: entry.result.kind === "API" ? lookup.flags(entry.result.definitions) : [] }))
    .filter(({ flags }) => flags.length > 0);
  if (flagged.length > 0 && (hasFlag("--list") || !saved)) {
    console.log(`\nℹ CALLS THE GAME RESTRICTS (${flagged.length}) – see the skill wow-combat-and-taint:`);
    for (const { entry, flags } of flagged) console.log(`  ${entry.label}: ${flags.join("; ")}  [${where(entry.uses)}]`);
  }

  // What has changed since the saved state?
  let changedHigh = [];
  let changedLow = [];
  let added = [];
  if (saved) {
    const sameBuild = saved.commit && commit && saved.commit === commit;
    // Existed with code or documentation in the saved state, but now the name is only mentioned.
    const undefinedNow = all.filter((entry) => entry.result.status !== "missing" && !entry.fingerprint && saved.symbols[entry.key]);
    if (undefinedNow.length > 0) {
      console.log(`\n⚠ THE DEFINITION IS GONE (${undefinedNow.length}) – the name is still mentioned in the game's code, but the code or documentation that existed in the saved state is not found:`);
      for (const entry of undefinedNow) {
        console.log(`  ${entry.label}  fanns i ${saved.symbols[entry.key].f.join(", ")}  [${where(entry.uses)}]`);
      }
    }
    for (const entry of all) {
      if (!entry.fingerprint) continue;
      const old = saved.symbols[entry.key];
      if (!old) added.push(entry);
      else if (old.h !== entry.fingerprint.h) (entry.result.level === "high" ? changedHigh : changedLow).push({ entry, old });
    }
    const dropped = Object.keys(saved.symbols).filter((key) => !entries.has(key));
    const oldIndexes = new Map();
    const showOld = canShowOld();
    // The old versions of the files an item was in, as a small index.
    const oldIndexFor = (files) => {
      const key = files.join("|");
      if (!oldIndexes.has(key)) {
        const texts = [];
        for (const rel of files) {
          const text = tryGitRaw(sourceFolder, "show", `${saved.commit}:Interface/AddOns/${rel}`);
          if (text !== null) texts.push({ rel, text });
        }
        oldIndexes.set(key, buildIndex(texts));
      }
      return oldIndexes.get(key);
    };
    const printDiff = (oldText, newText, indent) => {
      const lines = lineDiff(oldText, newText);
      if (lines === null) {
        console.log(`${indent}(too big a difference to show here)`);
        return;
      }
      const limit = hasFlag("--full") ? lines.length : MAX_DIFF_LINES;
      lines.slice(0, limit).forEach((line) => console.log(`${indent}${line}`));
      if (lines.length > limit) console.log(`${indent}… ${lines.length - limit} more lines – show everything with --full`);
    };
    const oldTextOf = (entry, old) => {
      if (!showOld) return null;
      const oldIndex = oldIndexFor(old.f);
      const oldLookup = resolver(oldIndex);
      const [type, ...nameParts] = entry.key.split(" ");
      const name = nameParts.join(" ");
      const lookups = {
        global: () => oldLookup.global(name), use: () => oldLookup.chain(name), event: () => oldLookup.event(name),
        template: () => oldLookup.template(name), frametype: () => oldLookup.frameType(name),
        font: () => oldLookup.font(name), hook: () => oldLookup.hook(name), watch: () => oldLookup.watched(name),
      };
      if (!lookups[type]) return null;
      const result = lookups[type]();
      return result.definitions.length > 0 ? result.definitions.map((definition) => definition.text).join("\n") : null;
    };

    if (changedHigh.length > 0) {
      console.log(`\n⚠ CHANGED IN THE GAME – read and judge (${changedHigh.length}):`);
      for (const { entry, old } of changedHigh) {
        const places = [...new Set(entry.result.definitions.map(place))];
        const at = entry.key.startsWith("watchfile ") || entry.key.startsWith("watchdir ") ? ""
          : `  → ${places.slice(0, 3).join(", ")}${places.length > 3 ? ` (+${places.length - 3})` : ""}`;
        console.log(`\n  ${entry.result.kind}  ${entry.label}${at}`);
        if (entry.reason) console.log(`    watched because: ${entry.reason}`);
        if (entry.uses[0] !== WATCH_FILE) console.log(`    used in: ${where(entry.uses)}`);
        if (entry.key.startsWith("watchfile ")) {
          const rel = entry.key.slice("watchfile ".length);
          const newParts = fileEntries.get(entry.key);
          const oldHashes = old.p || {};
          const oldParts = showOld ? (() => {
            const text = tryGitRaw(sourceFolder, "show", `${saved.commit}:Interface/AddOns/${rel}`);
            return text === null ? null : fileParts(buildIndex([{ rel, text }]), rel);
          })() : null;
          for (const [name, text] of newParts) {
            if (!(name in oldHashes)) console.log(`    + new: ${name}`);
            else if (oldHashes[name] !== hashText(text)) {
              console.log(`    ~ changed: ${name}`);
              if (oldParts && oldParts.has(name)) printDiff(oldParts.get(name), text, "        ");
            }
          }
          for (const name of Object.keys(oldHashes)) {
            if (!newParts.has(name)) console.log(`    - gone: ${name}`);
          }
        } else {
          const oldText = oldTextOf(entry, old);
          const newText = entry.result.definitions.map((item) => item.text).join("\n");
          if (oldText !== null) printDiff(oldText, newText, "      ");
          else if (!showOld) console.log("      (the old state is not in the source code folder – run with --fetch to see the difference)");
        }
      }
    }
    if (changedLow.length > 0) {
      console.log(`\nℹ Changed code in functions the addon only calls (${changedLow.length}) – usually harmless, show the difference with --full:`);
      for (const { entry, old } of changedLow) {
        console.log(`  ${entry.result.kind}  ${entry.label}  → ${place(entry.result.definitions[0])}  [${where(entry.uses)}]`);
        if (hasFlag("--full")) {
          const oldText = oldTextOf(entry, old);
          if (oldText !== null) printDiff(oldText, entry.result.definitions.map((item) => item.text).join("\n"), "      ");
        }
      }
    }
    if (added.length > 0) {
      console.log(`\nℹ NEW IN THE ADDON since the state was saved (${added.length}) – exist in the game: ` +
        added.slice(0, 12).map((entry) => entry.label).join(", ") + (added.length > 12 ? ` (+${added.length - 12})` : ""));
    }
    if (sameBuild && changedHigh.length + changedLow.length > 0) {
      console.log("\nNote: the source code is the same build as the saved state. The differences come from the script or the watch list having changed.");
    }
    if (saved.commit && commit && saved.commit !== commit) {
      console.log(`\nEverything that changed in the game between the states: https://github.com/Gethe/wow-ui-source/compare/${saved.commit.slice(0, 10)}...${commit.slice(0, 10)}`);
    }
    changedHigh = [...undefinedNow.map((entry) => ({ entry })), ...changedHigh];
    const unchanged = all.filter((entry) => entry.fingerprint).length - (changedHigh.length - undefinedNow.length) - changedLow.length - added.length;
    console.log(`\nDone: ${missing.length} missing, ${changedHigh.length} changed to judge, ${changedLow.length} smaller changes, ` +
      `${unchanged} unchanged${dropped.length > 0 ? `, ${dropped.length} no longer used by the addon` : ""}.`);
    if (missing.length + changedHigh.length + changedLow.length === 0) {
      console.log(sameBuild ? "Nothing new in the game since the state was saved." : "The game has been updated, but nothing the addon relies on has changed.");
    }
    if (!hasFlag("--save") && (changedHigh.length + changedLow.length + added.length + dropped.length > 0 || !sameBuild)) {
      console.log("When the changes have been gone through and the addon tried in the game: run again with --save.");
    }
  } else {
    const counted = all.filter((entry) => entry.fingerprint).length;
    console.log(`\nDone: ${all.length} items checked, ${missing.length} missing, ${unknown.length} cannot be checked here. ` +
      `${counted} have fingerprints.`);
    if (!hasFlag("--save")) console.log("Save the state with --save, and the next run shows only what changed.");
  }

  if (hasFlag("--save")) {
    baseline.games[gameKey] = {
      branch: game.branch, build, commit, saved: new Date().toISOString().slice(0, 10), symbols: current,
    };
  }
  return missing.length;
}

// Like tryGit, but without trimming spaces (for file content).
function tryGitRaw(folder, ...gitArgs) {
  try {
    return git(folder, ...gitArgs);
  } catch {
    return null;
  }
}
