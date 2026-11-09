#!/usr/bin/env node
// Bygger en zip-fil av ett World of Warcraft-addon för uppladdning för hand, t.ex. till
// CurseForge. Addonmappen läggs direkt i zip-filen (BagCounter-1.0.0.zip → BagCounter/…),
// och utvecklingsfiler följer inte med: dolda filer och mappar, AGENTS.md, CLAUDE.md,
// zip-filer och det som .pkgmeta säger åt packagern att utesluta.
//
// Användning: node package-addon.mjs <addonmapp> [--downloads]
// Resultat:   <addonmapp>/.release/<AddonName>-<version>.zip
// --downloads kopierar också zip-filen (och loggan .design/logo.png, om den finns) till
// mappen Hämtade filer (~/Downloads). Mappar som börjar med en punkt syns inte i Finder
// eller i webbläsarens filväljare, så där är filerna lätta att hitta vid uppladdningen.
// Slutkod 0 = klart, 1 = något stoppade bygget.

import {
  readFileSync, readdirSync, existsSync, statSync, mkdirSync, mkdtempSync, copyFileSync, rmSync,
} from "node:fs";
import { join, basename, dirname, relative, resolve, sep } from "node:path";
import { tmpdir, homedir } from "node:os";
import { spawnSync } from "node:child_process";

const ALWAYS_EXCLUDED = ["AGENTS.md", "CLAUDE.md"];

function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

// Läser listan under "ignore:" i .pkgmeta (samma enkla format som packagern förstår).
function readPkgmetaIgnores(addonFolder) {
  const path = join(addonFolder, ".pkgmeta");
  if (!existsSync(path)) return [];
  const ignores = [];
  let inIgnore = false;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    if (/^\s*#/.test(line) || line.trim() === "") continue;
    if (/^\S/.test(line)) {
      inIgnore = /^ignore\s*:/.test(line);
      continue;
    }
    const item = line.match(/^\s*-\s*(.+?)\s*$/);
    if (inIgnore && item) ignores.push(item[1].replace(/^["']|["']$/g, ""));
  }
  return ignores;
}

// Gör om ett mönster som "Libs/*.lua" eller "docs/**" till ett reguljärt uttryck.
function globToRegExp(pattern) {
  const normalized = pattern.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/$/, "");
  let source = "";
  for (let i = 0; i < normalized.length; i += 1) {
    const char = normalized[i];
    if (char === "*" && normalized[i + 1] === "*") {
      source += ".*";
      i += 1;
    } else if (char === "*") {
      source += "[^/]*";
    } else if (char === "?") {
      source += "[^/]";
    } else {
      source += char.replace(/[.+^${}()|[\]]/g, "\\$&");
    }
  }
  // Ett mönster som pekar på en mapp utesluter också allt i mappen.
  return new RegExp(`^${source}(/.*)?$`, "i");
}

function listFiles(folder, base = folder) {
  const result = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue; // dolda filer och mappar följer aldrig med
    const full = join(folder, entry.name);
    if (entry.isDirectory()) result.push(...listFiles(full, base));
    else if (entry.isFile()) result.push(relative(base, full).split(sep).join("/"));
  }
  return result;
}

function commandExists(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  return !result.error;
}

// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const toDownloads = args.includes("--downloads");
const target = args.find((arg) => !arg.startsWith("--"));
if (!target) fail("Användning: node package-addon.mjs <addonmapp> [--downloads]");
const addonFolder = resolve(target);
if (!existsSync(addonFolder) || !statSync(addonFolder).isDirectory()) fail(`Hittar ingen mapp: ${addonFolder}`);
const addonName = basename(addonFolder);

// Versionen läses från TOC-filen.
const tocCandidates = readdirSync(addonFolder).filter((name) =>
  name === `${addonName}.toc` || (name.startsWith(`${addonName}_`) && name.endsWith(".toc")));
if (tocCandidates.length === 0) fail(`Ingen TOC-fil med namnet ${addonName}.toc – mappen och TOC-filen måste heta likadant.`);
const mainToc = tocCandidates.includes(`${addonName}.toc`) ? `${addonName}.toc` : tocCandidates[0];
const versionLine = readFileSync(join(addonFolder, mainToc), "utf8").replace(/^﻿/, "")
  .split(/\r?\n/).find((line) => /^##\s*Version\s*:/.test(line));
const version = versionLine ? versionLine.replace(/^##\s*Version\s*:\s*/, "").trim() : "";
if (!version) fail(`${mainToc} saknar ## Version: – lägg till versionen som ska släppas.`);
if (version.includes("@")) {
  fail(`${mainToc} har "## Version: ${version}". Den ersätts bara när BigWigs packager bygger paketet. ` +
    "Släpp versionen med en tagg (se automation.md), eller skriv in versionen för hand.");
}
if (!/^[\w.\-+]+$/.test(version)) fail(`Versionen "${version}" kan inte användas i ett filnamn.`);

// Vilka filer följer med?
const patterns = [...ALWAYS_EXCLUDED, ...readPkgmetaIgnores(addonFolder)].map(globToRegExp);
const allFiles = listFiles(addonFolder);
const included = [];
const excluded = [];
for (const file of allFiles) {
  if (/\.zip$/i.test(file) || patterns.some((pattern) => pattern.test(file))) excluded.push(file);
  else included.push(file);
}
if (!included.some((file) => file.toLowerCase().endsWith(".toc"))) fail("Ingen TOC-fil skulle följa med i paketet.");
const savedData = included.filter((file) => /^WTF\//i.test(file) || /(^|\/)SavedVariables\//i.test(file));
if (savedData.length > 0) {
  fail(`Sparad speldata får inte publiceras – flytta bort den ur addonmappen: ${savedData.join(", ")}`);
}

// Kopiera till en tillfällig mapp med addonets namn och packa den.
const staging = mkdtempSync(join(tmpdir(), "wow-package-"));
const outputDir = join(addonFolder, ".release");
const zipName = `${addonName}-${version}.zip`;
const zipPath = join(outputDir, zipName);
try {
  for (const file of included) {
    const destination = join(staging, addonName, ...file.split("/"));
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(join(addonFolder, ...file.split("/")), destination);
  }
  mkdirSync(outputDir, { recursive: true });
  rmSync(zipPath, { force: true });

  let result;
  if (process.platform !== "win32" && commandExists("zip", ["-v"])) {
    result = spawnSync("zip", ["-r", "-X", "-q", zipPath, addonName], { cwd: staging, encoding: "utf8" });
  } else if (commandExists("tar", ["--version"])) {
    // Windows 10 och senare har bsdtar, som skapar zip-filer med -a.
    result = spawnSync("tar", ["-a", "-c", "-f", zipPath, addonName], { cwd: staging, encoding: "utf8" });
  } else {
    fail("Hittar varken zip eller tar på datorn, så zip-filen kan inte skapas.");
  }
  if (result.status !== 0 || !existsSync(zipPath)) {
    fail(`Zip-filen kunde inte skapas: ${(result.stderr || result.stdout || "").trim()}`);
  }
} finally {
  rmSync(staging, { recursive: true, force: true });
}

// Rapport
const size = statSync(zipPath).size;
console.log(`✔ ${zipName} (${(size / 1024).toFixed(1)} kB)`);
console.log(`  ${zipPath}\n`);
console.log(`Med i paketet (${included.length} filer, under mappen ${addonName}/):`);
for (const file of included) console.log(`  ${addonName}/${file}`);
if (excluded.length > 0) {
  console.log(`\nUtelämnat (${excluded.length}):`);
  for (const file of excluded) console.log(`  ${file}`);
}

// Kopior i Hämtade filer, så att användaren hittar dem i filväljaren.
const downloads = join(homedir(), "Downloads");
if (toDownloads) {
  if (!existsSync(downloads)) fail(`Hittar ingen mapp ${downloads}.`);
  const copies = [[zipPath, join(downloads, zipName)]];
  const logo = join(addonFolder, ".design", "logo.png");
  if (existsSync(logo)) copies.push([logo, join(downloads, `${addonName}-logo.png`)]);
  console.log("\nKopierat till Hämtade filer:");
  for (const [from, to] of copies) {
    copyFileSync(from, to);
    console.log(`  ${to}`);
  }
} else if (process.platform === "darwin") {
  console.log("\nTips: mappen .release syns inte i Finder. Kör igen med --downloads för en kopia i " +
    "Hämtade filer, eller tryck ⌘ + Shift + G i filväljaren och klistra in sökvägen.");
}
