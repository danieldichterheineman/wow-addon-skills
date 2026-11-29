---
name: wow-check
description: >-
  Reviews a World of Warcraft addon before it is handed over, tested or published, and
  checks it against the game's own source code after a patch. A review script finds
  errors in the TOC file, files that are missing or not loaded, syntax errors in Lua 5.1,
  accidental global variables, removed APIs, the blocked combat log, leftover template
  placeholders and code that makes the game block the addon (taint). A second script reads
  Blizzard's source code: it checks that everything the addon uses exists in the game
  version, and after a game update shows only what changed in what the addon relies on.
  Then follows a checklist for Blizzard's rules, combat, Midnight, performance and
  clarity. Use this skill after every larger change to an addon, when a new addon is
  done, before anything is published, when the game has been updated or the user asks
  whether something changed in the game, and when the user asks for a review, a check or
  to "make sure everything is right".
---

# Reviewing an addon

**Core rules first.** If you have not read them in this session, read
`../../rules/wow-core.md` (relative to this skill's folder) before anything else, and follow
them throughout the work.

The review has three parts. The first script finds mechanical errors in the addon's own
files. The second compares the addon with the game's source code. The checklist covers
what needs judgement. Do all three in a full review; after a patch part 2 is usually
enough.

| Script | The question it answers | Needs |
|---|---|---|
| `scripts/check-addon.mjs` | Are the addon's files written correctly? | Only the addon folder |
| `scripts/check-game.mjs` | Does everything the addon uses exist in the game, and what has changed since last time? | The game's source code (fetched with `--fetch`) |
| `scripts/find-unused.mjs` | Is there code that is not used? | Only the addon folder |
| `scripts/check-locales.mjs` | Do the translations match the texts in the code? | Only the addon folder (the `Locales/` folder) |

## 1. Run the script

```bash
node "<this skill's folder>/scripts/check-addon.mjs" "<addon folder>"
```

`<addon folder>` is the folder that contains the `.toc` file. The script needs Node.js
and prints errors (✖), warnings (⚠) and tips (ℹ). The exit code is 1 if there are errors.

The game version is read from `## Interface:` and the TOC files' names and is shown in the
heading: retail (110000 and up), WoW Forever (16001 in 1.60.1, or TOC files ending in
`_Forever` or `_Camelot`) or Classic. Forever runs on the retail client and is reviewed
as retail: the removed functions and the blocked combat log apply there too.

Add `--release` before publishing. Then it also checks the license, the changelog for the
version in the TOC file (and that the `## Unreleased` heading has been replaced), the
title against CurseForge's naming rules, the project id, saved game data and zip files in
the folder, and that `.pkgmeta` leaves out the development files.

Add `--names` to get a list of every name the addon makes global: the folder and TOC file,
the title, saved settings, project ids on the websites, slash commands, global functions
and variables, named frames (in Lua and XML), addon messages and key bindings. That is
what has to be renamed in your own copy of someone else's addon. Libraries in `Libs/` are
not counted, and their global variables are not warned about either.

Add `--apis` to get a list of every function, namespace (e.g. `C_Timer.After`), method,
`Enum`/`Constants` and event the addon uses, with counts and where each first occurs. Use
the list to verify the APIs and when updating for a new patch.

- **Errors** must be fixed before the addon is handed over.
- **Warnings** must be fixed, or explained in `AGENTS.md` if they are intended.
- **Tips** are things to keep in mind.

**Taint warnings.** The script warns about code that makes the game's own parts the
addon's, so that the game later blocks something ("blocked from an action"): the game's
bags opened from the addon's code (`OpenAllBags`, `ToggleAllBags`, `ToggleBag` and more),
`StaticPopup`, `HelpTip:Show`, `RegisterGameMenuEscHandler`, `SetScript` on one of the
game's frames, and functions that are overwritten. Fields set in the game's tables and
every secure frame give a tip. The reasons and what to do instead are in the skill
`wow-combat-and-taint`.

The script reads the Lua code with the parser luaparse (`scripts/vendor/luaparse.cjs`),
which follows the same grammar as WoW (Lua 5.1). So it finds syntax errors – e.g. a
missing `end`, a misspelled keyword or a string without a closing quote – and every
assignment to a global variable, exactly and with line numbers. It also warns when a name
is used before the line where it is declared with `local` further down in the same file
(e.g. a function that calls `local function updateMarker` declared below it). The code
parses, but Lua then reads the global variable, which is nil in the game. Fix it by moving
the declaration up, or write `local updateMarker` at the top and
`updateMarker = function(...)` further down. It does not run the code: logic errors and
wrong use of APIs only show in the game.

Run the script again after the fixes, until it finds no errors.

### Cleaning up: finding unused code

When the user wants to tidy up, or after features have been removed or renamed:

```bash
node "<this skill's folder>/scripts/find-unused.mjs" "<addon folder>"
```

The script lists members of the addon's shared table (`ns`) that are defined but never
used, those used but never defined, and local variables and functions that occur only
once. It changes nothing. A finding is a question, not a verdict: a value may be a template
or used by another addon. Read the code around each finding, remove what is safe and write
in `AGENTS.md` what was cleaned up and what was left on purpose. Also search for comments
and names that describe things that no longer exist (`grep` for old function names), and
for saved settings that are never read (`ns.defaults` against where the keys are used). A
key removed from saved data gets a migration (`../wow-maintain/references/saved-data.md`).

### Translations

If the addon has a `Locales/` folder with translations, run after every change to a text in
the code:

```bash
node "<this skill's folder>/scripts/check-locales.mjs" "<addon folder>"
```

The script compares every file in `Locales/` with the texts in the code (`L["..."]`).
Errors: syntax errors and `%s`/`%d` in a different order than in the English (the text
comes out wrong in the game). Warnings: missing texts (shown in English) and translations
of texts that no longer exist in the code (the English has changed – translate again).
`--keys` prints all English texts, as a basis for a new translation. How translations are
built: `../wow-maintain/references/translations.md`.

## 2. Check against the game's source code

```bash
node "<this skill's folder>/scripts/check-game.mjs" "<addon folder>" --fetch
```

The script reads Blizzard's interface code (the GitHub repository `Gethe/wow-ui-source`,
branch `live` for retail and `forever` for WoW Forever – the choice follows `## Interface:`
in the TOC file). `--fetch` fetches or updates the code with git into a folder in the home
folder's `.cache` (about 60 MB the first time). Without a network: give your own copy with
`--source <folder>`.

The script does three things:

1. **Does everything exist?** It works out which of Blizzard's files the game version
   actually loads (the TOC files' conditions, e.g. `[AllowLoadGameType camelot]`) and looks
   up there every function, API, event, `Enum`, template, frame type, font, hook and CVar
   the addon uses. What does not exist is listed under **✖ MISSING**. A method that
   Blizzard's documentation does not cover (e.g. `GameTooltip:AddDoubleLine` and
   `:SetBagItem`) counts as existing if the game's own code calls it with a colon
   (`x:Name(...)`) in one of the loaded files. It is then listed under **ℹ ONLY IN THE
   GAME'S OWN CALLS**, with where the game calls it, and needs no `ignore` line.
2. **What has changed?** Every item gets a fingerprint of its code or documentation.
   `--save` saves them in the addon's `.wow-check/game-baseline.json`. The next run
   compares, and shows only what is gone or changed – with the lines that differ:
   - **⚠ CHANGED IN THE GAME** – APIs (arguments, return values, structures, flags),
     events, `Enum` values, templates, functions the addon hooks, and everything on the
     watch list. Read every change and judge whether the addon is affected.
   - **ℹ Changed code in functions the addon only calls** – usually harmless. `--full`
     shows the difference.
3. **Watching.** `.wow-check/watch.txt` lists what the addon relies on *without calling
   it*: a function whose behaviour an own button relies on, or a whole file or folder whose
   window the addon changes. One line per item, with the reason after ` -- `:

   ```
   # Paths are relative to Interface/AddOns in the game's UI source.
   Blizzard_UIPanels_Game/Mainline/ContainerFrame.lua -- the window this addon rearranges
   Blizzard_GamepadSmartNavigation/ -- the controller cursor
   BankFrameBaseMixin:OnHide -- closes the bank; the addon makes the frame invisible instead
   ignore LibQuestieDB -- an optional dependency, called inside pcall
   ```

   For a watched file the report shows which functions are new, gone or changed.
   `ignore <name>` silences a name that cannot exist in the game's code (another addon's
   global name, a text the game's Lua never uses, or a method that is neither in the
   documentation nor called by the game but works in the game). Write the file in English
   if the repository is public.

Flags: `--list` prints everything the addon uses and where in the game's code it lives,
and which calls the game marks as protected or restricted. `--game forever|retail` picks
the game version when the TOC file has several. The exit code is 1 if something is
missing.

**Routine after a game update** (the whole routine is in
`../wow-maintain/references/patch-update.md`):

1. Run with `--fetch`. If it says "Nothing new in the game" or "nothing the addon relies
   on has changed", you are done – save with `--save` if the build is new.
2. Otherwise: go through ✖ and ⚠, fix the addon, and let the user try it in the game.
3. Run with `--save` and commit `.wow-check/game-baseline.json` together with the fixes.

**When the watch list is filled in:** every time the addon starts relying on how something
in the game behaves – a hook, a template whose functions are called, a window made
invisible, one of the game's buttons that a secure button clicks. Write the line together
with the code.

The script reads code without running it. It sees that something exists and whether it
changed, but not whether the addon works. It cannot check images (atlas names live in the
game's data), fields on tables a function returns, or methods on local variables beyond
the name. The `.wow-check/` folder never goes into the package for the players.

## 3. Go through the checklist

Go through every item against the code. Write briefly what you checked.

**APIs**
- [ ] Every API, event and widget method is verified with `wow-api-lookup` for the target
      client.
- [ ] No functions are used that you only "remember".

**Combat and Midnight** (skill `wow-midnight-restrictions`)
- [ ] No secure frames are shown, hidden, moved or changed while `InCombatLockdown()` is
      true.
- [ ] Values that may be secret are never calculated with, compared or tested – only shown.
- [ ] No feature relies on the combat log.
- [ ] Addon messages and chat work even when the chat lockdown is active, or wait until it
      is over.
- [ ] Every limitation (⚠) is in `AGENTS.md` and has a comment in the code.

**Taint and secure frames** (skill `wow-combat-and-taint`)
- [ ] The addon opens none of the game's windows with protected buttons (bags, bank) from
      its own code. A secure button clicks the game's own button.
- [ ] None of the game's shared boxes are used: `StaticPopup`, `HelpTip:Show`,
      `RegisterGameMenuEscHandler`.
- [ ] No fields are set on the game's frames, and the game's tables and constants are not
      changed.
- [ ] None of the game's windows is hidden without its `OnHide` having been read.
- [ ] Every secure button has the right attributes even after a click in combat, and none
      sits in a window that the game itself shows and moves.
- [ ] What the addon relies on in the game's code is in `.wow-check/watch.txt`, with the
      reason.

**Robustness**
- [ ] Nothing can become invisible: an unknown type or group goes to a fallback group.
- [ ] Lists the game can answer (types, classes, tabs) are asked for, with a fallback.

**Structure**
- [ ] No global variables except SavedVariables, `SLASH_*`, `SlashCmdList`, `BINDING_*`,
      functions the TOC file points to and named frames that start with the addon's name.
- [ ] Blizzard's functions are never overwritten. `hooksecurefunc` is used to react to them.
- [ ] SavedVariables are used only after `ADDON_LOADED` for the addon itself, and new
      defaults do not overwrite saved data.
- [ ] All text shown in the game goes through `ns.L`.

**Blizzard's policy** (`../wow-new-addon/references/blizzard-policy.md`)
- [ ] No paid feature, advertising or donation request in the game.
- [ ] The code is readable – nothing hidden, packed or obfuscated.
- [ ] No automatic messages to other players, and nothing that puts load on the servers.
- [ ] Nothing automates playing for the player.

**Performance**
- [ ] The addon reacts to events instead of asking the game all the time.
- [ ] `OnUpdate` and timers only do something when needed.
- [ ] Events no longer needed are unregistered.

**Clarity**
- [ ] Every file has a short comment at the top about what it does.
- [ ] Identifiers are in English. Comments and documents are in English if the repository
      is or will become public, otherwise in the user's language – never mixed in one file.
- [ ] `AGENTS.md` describes the features, decisions and test list as they are now.

**Before publishing** (skill `wow-release`)
- [ ] This version has been tried in the game by the user.
- [ ] `CHANGELOG.md` describes the version in words players understand.
- [ ] `README.md` describes what the addon does and mentions every limitation (⚠).

## 4. Report

Tell the user in everyday words:
- what was wrong and how you fixed it
- what could not be checked from here and therefore must be tested in the game
- which items on the test list the user should try
