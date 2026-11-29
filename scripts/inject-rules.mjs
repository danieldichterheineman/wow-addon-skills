#!/usr/bin/env node
// Adds the core rules (rules/wow-core.md) to Claude Code's context when a session starts.
// Runs only in projects that contain a .toc file, so that the rules do not end up in other projects.
// Antigravity does not need this script: there rules/ is read directly as rules.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SKIPPED_FOLDERS = new Set(["node_modules", ".git", ".github", ".release", "dist"]);
const MAX_DEPTH = 2; // the project root plus two levels down

// Looks for a .toc file in the folder and a few levels down.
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
  process.exit(0); // no WoW addon here – add nothing
}

const pluginRoot = process.env.CLAUDE_PLUGIN_ROOT || fileURLToPath(new URL("..", import.meta.url));

let rules;
try {
  rules = readFileSync(join(pluginRoot, "rules", "wow-core.md"), "utf8");
} catch {
  process.exit(0); // the file is missing: rather no rules than a broken session
}

// Remove Antigravity's frontmatter (trigger/globs) – Claude Code only needs the text itself.
const body = rules.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").trim();

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "SessionStart",
      additionalContext: body,
    },
  })
);
