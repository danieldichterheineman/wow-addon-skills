#!/usr/bin/env node
// Builds a zip file of a World of Warcraft addon for uploading by hand, e.g. to CurseForge.
// The addon folder lies directly in the zip file (BagCounter-1.0.0.zip → BagCounter/…), and
// development files are left out: hidden files and folders, AGENTS.md, CLAUDE.md, zip files
// and what .pkgmeta tells the packager to leave out.
//
// Usage:  node package-addon.mjs <addon folder> [--downloads]
// Result: <addon folder>/.release/<AddonName>-<version>.zip
// --downloads also copies the zip file (and the logo .design/logo.png, if it exists) to the
// Downloads folder (~/Downloads). Folders starting with a dot do not show in Finder or in the
// browser's file picker, so there the files are easy to find when uploading.
// Exit code 0 = done, 1 = something stopped the build.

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

// Reads the list under "ignore:" in .pkgmeta (the same simple format the packager understands).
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

// Turns a pattern such as "Libs/*.lua" or "docs/**" into a regular expression.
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
  // A pattern pointing to a folder also leaves out everything in the folder.
  return new RegExp(`^${source}(/.*)?$`, "i");
}

function listFiles(folder, base = folder) {
  const result = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue; // hidden files and folders never go along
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
if (!target) fail("Usage: node package-addon.mjs <addon folder> [--downloads]");
const addonFolder = resolve(target);
if (!existsSync(addonFolder) || !statSync(addonFolder).isDirectory()) fail(`Cannot find a folder: ${addonFolder}`);
const addonName = basename(addonFolder);

// The version is read from the TOC file.
const tocCandidates = readdirSync(addonFolder).filter((name) =>
  name === `${addonName}.toc` || (name.startsWith(`${addonName}_`) && name.endsWith(".toc")));
if (tocCandidates.length === 0) fail(`No TOC file named ${addonName}.toc – the folder and the TOC file must have the same name.`);
const mainToc = tocCandidates.includes(`${addonName}.toc`) ? `${addonName}.toc` : tocCandidates[0];
const versionLine = readFileSync(join(addonFolder, mainToc), "utf8").replace(/^﻿/, "")
  .split(/\r?\n/).find((line) => /^##\s*Version\s*:/.test(line));
const version = versionLine ? versionLine.replace(/^##\s*Version\s*:\s*/, "").trim() : "";
if (!version) fail(`${mainToc} has no ## Version: – add the version to be released.`);
if (version.includes("@")) {
  fail(`${mainToc} has "## Version: ${version}". It is only replaced when the BigWigs packager builds the package. ` +
    "Release the version with a tag (see automation.md), or write the version in by hand.");
}
if (!/^[\w.\-+]+$/.test(version)) fail(`The version "${version}" cannot be used in a file name.`);

// Which files go along?
const patterns = [...ALWAYS_EXCLUDED, ...readPkgmetaIgnores(addonFolder)].map(globToRegExp);
const allFiles = listFiles(addonFolder);
const included = [];
const excluded = [];
for (const file of allFiles) {
  if (/\.zip$/i.test(file) || patterns.some((pattern) => pattern.test(file))) excluded.push(file);
  else included.push(file);
}
if (!included.some((file) => file.toLowerCase().endsWith(".toc"))) fail("No TOC file would go into the package.");
const savedData = included.filter((file) => /^WTF\//i.test(file) || /(^|\/)SavedVariables\//i.test(file));
if (savedData.length > 0) {
  fail(`Saved game data must not be published – move it out of the addon folder: ${savedData.join(", ")}`);
}

// Copy to a temporary folder with the addon's name and pack it.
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
    // Windows 10 and later have bsdtar, which creates zip files with -a.
    result = spawnSync("tar", ["-a", "-c", "-f", zipPath, addonName], { cwd: staging, encoding: "utf8" });
  } else {
    fail("Found neither zip nor tar on the computer, so the zip file cannot be created.");
  }
  if (result.status !== 0 || !existsSync(zipPath)) {
    fail(`The zip file could not be created: ${(result.stderr || result.stdout || "").trim()}`);
  }
} finally {
  rmSync(staging, { recursive: true, force: true });
}

// Report
const size = statSync(zipPath).size;
console.log(`✔ ${zipName} (${(size / 1024).toFixed(1)} kB)`);
console.log(`  ${zipPath}\n`);
console.log(`In the package (${included.length} files, under the folder ${addonName}/):`);
for (const file of included) console.log(`  ${addonName}/${file}`);
if (excluded.length > 0) {
  console.log(`\nLeft out (${excluded.length}):`);
  for (const file of excluded) console.log(`  ${file}`);
}

// Copies in Downloads, so that the user finds them in the file picker.
const downloads = join(homedir(), "Downloads");
if (toDownloads) {
  if (!existsSync(downloads)) fail(`Cannot find the folder ${downloads}.`);
  const copies = [[zipPath, join(downloads, zipName)]];
  const logo = join(addonFolder, ".design", "logo.png");
  if (existsSync(logo)) copies.push([logo, join(downloads, `${addonName}-logo.png`)]);
  console.log("\nCopied to Downloads:");
  for (const [from, to] of copies) {
    copyFileSync(from, to);
    console.log(`  ${to}`);
  }
} else if (process.platform === "darwin") {
  console.log("\nTip: the folder .release does not show in Finder. Run again with --downloads for a copy in " +
    "Downloads, or press ⌘ + Shift + G in the file picker and paste the path.");
}
