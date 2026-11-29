# Updating for a new patch

Every game update can change APIs, the game's own windows and the Midnight restrictions,
and bigger patches change the Interface number. An addon with an old Interface number shows
as "out of date" and is only loaded if the player ticks "Load out of date AddOns". An addon
that uses something removed gives Lua errors.

The goal is to only have to read what has actually changed. So the addon saves a state in
`.wow-check/`: fingerprints of everything in the game's code that the addon uses or relies
on. After an update a script compares the state with the game's new code.

## 1. Run the patch check

```bash
node "<the plugin>/skills/wow-check/scripts/check-game.mjs" "<addon folder>" --fetch
```

`--fetch` fetches the game's latest source code (the GitHub repository
`Gethe/wow-ui-source`, which is usually updated within a day of every build). The script
and all flags are described in `../../wow-check/SKILL.md`, section 2.

| The report says | Do this |
|---|---|
| "Nothing new in the game since the state was saved" | Nothing. The game has not been updated. |
| "The game has been updated, but nothing the addon relies on has changed" | Run again with `--save` and commit. Go to step 3 if the Interface number has changed. |
| ✖ MISSING | Something the addon uses is gone or renamed. Must be fixed – step 2. |
| ⚠ THE DEFINITION IS GONE | The name is still mentioned, but the code or documentation is gone. Often an API on its way out. Look it up with `wow-api-lookup`. |
| ⚠ CHANGED IN THE GAME | Read every change (the lines with `-` and `+`) and judge – step 2. |
| ℹ Changed code in functions the addon only calls | Usually harmless. Read with `--full` if the function is central to the addon. |
| ℹ ONLY IN THE GAME'S OWN CALLS | The method is not in Blizzard's documentation, but the game's code calls it – it exists. Nothing to do. |
| "The game is version X (Interface N), but the TOC file has M" | The Interface number must be changed – step 3. |

**If `.wow-check/` is missing** (an older addon, or one not made with the plugin): run the
script once to see that everything exists, write `watch.txt` (see below) and save with
`--save`. Then the state is the build that was checked – changes before it do not show, so
also read step 4 the first time.

**The watch list** (`.wow-check/watch.txt`) is what makes the check accurate. It holds what
the addon relies on without calling it: windows the addon rearranges, functions an own
button relies on, templates whose inner functions the addon calls. Go through the addon's
`AGENTS.md` ("How it works", the ⚠️ features) and the code (every `hooksecurefunc`,
`HookScript` and every one of the game's frames the addon touches) and add what is
missing. A whole file or folder is fine when the addon relies on much in it.

## 2. Judge and fix

For every ✖ and ⚠:

1. **Read the difference.** The report shows the function's name, the file and the lines
   that changed. The whole change between two builds is at the address the report prints
   (`github.com/Gethe/wow-ui-source/compare/…`).
2. **Ask what the addon assumes.** The line in `watch.txt` says why the item is watched.
   Does the assumption still hold? A new line in a function the addon hooks usually does
   not matter; a new argument, a new order of the calls or a renamed field does.
3. **Look up the replacement** with `wow-api-lookup` when something is gone.
4. **Fix one thing at a time**, and run `check-addon.mjs` after each.
5. **Go through all ⚠️ features** in `AGENTS.md` against the skills
   `wow-midnight-restrictions` and `wow-combat-and-taint` when the change touches combat,
   secure frames or the game's windows.
6. **Write in `AGENTS.md`** what changed in the game and what the addon does now, with the
   build and date.

## 3. Update and test

1. Change `## Interface:` in every TOC file when the game's version has changed. If the
   addon supports several game versions in the same TOC, change only the value for the new
   patch. Get the number as `../../wow-new-addon/references/interview.md` describes, and
   write in `AGENTS.md` where it came from.
2. Let the user try it in the game: first what touches the changed parts, then the rest
   of the test list. Wait for the answer.
3. Run `check-game.mjs` with `--save` and commit `.wow-check/game-baseline.json` together
   with the fixes. Do not save the state until the changes have been gone through –
   otherwise they disappear from the next report.
4. **Before the patch** (optional): if the user has access to the test server (PTR), the
   addon can be tried there before the patch arrives. The PTR client has its own game
   folder with its own `Interface/AddOns`. Then use the test server's Interface number.

## 4. What the script does not see

The script reads Blizzard's Lua, XML and API documentation. It does not see:

- **Changed behaviour in the game's engine**: an API with the same signature that does
  something else, new secret values, new blocks. Read the page
  `Patch_<version>/API_changes` on warcraft.wiki.gg for bigger patches – Blizzard's own
  notes to addon developers are there too.
- **The game's data**: images (atlas names), items, types and texts. Those show in the game.
- **Functions on their way out**: `Interface/AddOns/Blizzard_Deprecated/` in the source
  code has old function names that still work for a while. An API that only exists there
  will be removed – replace it now. Example: `GetAddOnMetadata` was deprecated in 10.1.0
  and removed completely in 11.0.2.
- **What is not in `watch.txt`.** If you find an error in the game after a patch that the
  check did not warn about: add what the addon relied on to `watch.txt`, so that it is
  caught next time.

With the wow MCP, `wow_api_diff` also shows differences between game versions.

## 5. Release the version

Write e.g. `- Updated for patch 12.2.0.` in `CHANGELOG.md` and release the version as
described in step 9 of `wow-release`. If only the Interface number changed, a fix version
is enough (the last number is raised).
