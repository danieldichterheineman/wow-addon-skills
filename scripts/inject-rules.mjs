#!/usr/bin/env node
// Lägger in kärnreglerna (rules/wow-core.md) i Claude Codes kontext när en session startar.
// Körs bara i projekt som innehåller en .toc-fil, så att reglerna inte hamnar i andra projekt.
// Antigravity behöver inte det här skriptet: där läses rules/ direkt som regler.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SKIPPED_FOLDERS = new Set(["node_modules", ".git", ".github", ".release", "dist"]);
const MAX_DEPTH = 2; // projektroten plus två nivåer ned

// Letar efter en .toc-fil i mappen och några nivåer ned.
function containsTocFile(folder, depth = 0) {
  let entries;
  try {
    entries = readdirSync(folder, { withFileTypes: true });
  } catch {
    return false;
  }
  if (entries.some((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".toc"))) {
    return true;
  }
  if (depth >= MAX_DEPTH) {
    return false;
  }
  return entries.some(
    (entry) =>
      entry.isDirectory() &&
      !SKIPPED_FOLDERS.has(entry.name) &&
      containsTocFile(join(folder, entry.name), depth + 1)
  );
}

const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
if (!containsTocFile(projectDir)) {
  process.exit(0); // inget WoW-addon här – lägg inte in något
}

const pluginRoot = process.env.CLAUDE_PLUGIN_ROOT || fileURLToPath(new URL("..", import.meta.url));

let rules;
try {
  rules = readFileSync(join(pluginRoot, "rules", "wow-core.md"), "utf8");
} catch {
  process.exit(0); // saknas filen: hellre inga regler än en trasig session
}

// Ta bort Antigravitys frontmatter (trigger/globs) – Claude Code behöver bara själva texten.
const body = rules.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").trim();

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "SessionStart",
      additionalContext: body,
    },
  })
);
