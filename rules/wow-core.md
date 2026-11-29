---
trigger: glob
globs: "**/*.lua, **/*.toc"
description: Core rules for building World of Warcraft addons (Lua, TOC, combat and taint, Midnight, Blizzard's policy)
---

# wow-addon-skills – core rules

These apply to all work on World of Warcraft addons in this project.

## Correctness
- Verify every API function, event, event argument and widget method before you use it, with the skill `wow-api-lookup`. WoW's API changes every patch and your memory is often out of date. Never guess – say that you could not verify instead.
- Write Lua 5.1: no `goto`, no 5.3 operators (`//`, `&`, `|`, `~`, `<<`, `>>`). Use WoW's `bit` library for bit operations and `unpack` instead of `table.unpack`.
- The addon folder and the `.toc` file have the same name (`MyAddon/MyAddon.toc`, or client variants such as `MyAddon_Mainline.toc`).

## Structure
- No new global variables except SavedVariables, `SLASH_*`, entries in `SlashCmdList`, `BINDING_*`, functions the TOC file points to (e.g. `## AddonCompartmentFunc`) and named frames that start with the addon's name (e.g. `MyAddonWindow`). Everything else lives in the addon's namespace: `local addonName, ns = ...`.
- Never overwrite Blizzard's functions. Use `hooksecurefunc` to react to them.
- Everything the addon shows has a place even when it is not recognized: an unknown type, group or value goes to a fallback group and must never become invisible. Ask the game for lists (types, classes, tabs) instead of copying them, and have a fallback when the question gives no answer.
- SavedVariables exist only once `ADDON_LOADED` arrives for the addon itself. Fill in defaults there, without overwriting saved data.
- Every new file goes into the `.toc` file, in the right order.

## Combat, taint and Midnight
- Do not call protected functions or change secure frames (show, hide, move, resize, set attributes) while `InCombatLockdown()` is true. Defer the change to `PLAYER_REGEN_ENABLED`.
- Do not make the game's own parts the addon's (taint): never open the game's bags or other windows with protected buttons from the addon's code, do not use the game's shared boxes (`StaticPopup`, `HelpTip:Show`, `RegisterGameMenuEscHandler`), and write no fields or values into the game's frames and tables. Read the skill `wow-combat-and-taint` before the addon touches one of the game's windows, uses a secure button or shows items from bags and bank.
- Never calculate with, compare or test secret values – only display them. The combat log (`COMBAT_LOG_EVENT_UNFILTERED`) is blocked, and chat and addon messages are restricted in instances and combat. Details in the skill `wow-midnight-restrictions`.
- Never try to get around Blizzard's addon restrictions. Suggest an allowed alternative, or say that it cannot be done.

## Blizzard's policy
- Addons are free and have readable code: no paid features, no hidden or obfuscated code.
- No advertising and no requests for donations in the game. No automatic messages to other players and nothing that puts load on the servers.
- Nothing that plays for the player. Details in `wow-new-addon/references/blizzard-policy.md`.

## Client
- The target client is retail unless the project's AGENTS.md says otherwise.
- The Interface number comes from the client (`/dump select(4, GetBuildInfo())` in the game), from the installation's `.build.info` or from the page "TOC format" on warcraft.wiki.gg. Write in AGENTS.md where it came from. Never make it up.

## Style
- English identifiers. Comments, commit messages and documents in a repository that is or will become public (GitHub, CurseForge) are written in English; in a private project they may be in the user's language. Do not mix languages in one file. Explanations to the user are given in the user's language. Text shown in the game goes through `ns.L`.
- Small, clear files with one responsibility each.

## Way of working
- A new addon: follow the skill `wow-new-addon` – interview and an approved design proposal before code.
- Changes, bugs and new patches in an existing addon: follow the skill `wow-maintain`. The players' saved settings must never be lost – migrate when saved data changes shape.
- After a game update: run `check-game.mjs --fetch` (skill `wow-check`). It compares the game's source code with the addon's saved state in `.wow-check/` and shows only what changed. If the addon relies on how one of the game's functions behaves, add the function to `.wow-check/watch.txt` with a line about why.
- After a larger change: run the skill `wow-check`, then ask the user to `/reload` in the game and wait for confirmation before drawing conclusions about the result.
- Publishing: follow the skill `wow-release`. Never create accounts or handle keys for the user, and always ask before anything is uploaded or a version tag is pushed.
- If the user does not seem to program, explain each change briefly and plainly: what you did, why, and which WoW concept it builds on.
