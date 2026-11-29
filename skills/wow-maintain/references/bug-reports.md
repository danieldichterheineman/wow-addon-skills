# Bugs and bug reports

## 1. Gather information

An error can almost always be fixed if you know exactly what happened. If you need more
information from a player, write an answer the user posts themselves, e.g. as a comment on
CurseForge or in GitHub Issues. Never send anything yourself.

```
Thanks for the report! To track this down, could you tell me:
1. Which version of the addon you have (shown in the AddOns list).
2. Which version of WoW (Retail or which Classic), and the patch number.
3. The exact error text. The addons BugSack and BugGrabber capture it so you
   can copy it, or type /console scriptErrors 1 in chat to see errors on screen.
4. What you did right before it happened, step by step.
5. Whether it still happens with only this addon enabled.
```

## 2. Reading an error message

A Lua error looks roughly like this:

```
Interface/AddOns/BagCounter/Core.lua:42: attempt to index field 'db' (a nil value)
```

It means: in the file `Core.lua`, on line 42, what is written after the colon happened.
Under the message BugSack and the game's error box show a *stack*, that is which functions
called each other up to the error. The top line in the addon's own files is usually the
place to start.

| The message contains | Usually means | Look for |
|---|---|---|
| `attempt to index ... (a nil value)` | The code reads something inside a table that does not exist, or not yet | SavedVariables used before `ADDON_LOADED`, a frame not yet created, an API that returned `nil` |
| `attempt to ... upvalue 'x' (a nil value)` | A local variable at file level has no value yet | The variable is set only by another function that has not run yet, e.g. before the first layout after login or `/reload`. Work out the value before it is used, or give the variable a start value. Try right after `/reload` |
| `attempt to call ... (a nil value)` | The function does not exist | A misspelled name, an API removed or renamed in a patch, a file loaded in the wrong order in the TOC file |
| `attempt to perform arithmetic on`, `attempt to compare` or `attempt to concatenate` with `nil` | A value is missing | An API that returned `nil`, the wrong order of arguments or return values |
| `bad argument #N to '...'` | The wrong type or value to a function | The function's signature, with the skill `wow-api-lookup` |
| The error mentions `secret` | The code calculates with, compares or tests a secret value | The skill `wow-midnight-restrictions` – show the value instead of calculating with it |
| `ADDON_ACTION_BLOCKED`, `ADDON_ACTION_FORBIDDEN` or that an addon tried to call a protected function | Addon code has touched a protected function or a secure frame, often in combat | `InCombatLockdown()`, defer to `PLAYER_REGEN_ENABLED`, taint from the addon's code. See section 4 about the box "blocked from an action" |
| `stack overflow` | A function calls itself without end | Recursion, or two functions calling each other |
| `script ran too long` | The code takes too long in one and the same frame | Big loops – split the work with `C_Timer` |

## 3. Tools in the game

| Tool | What it does |
|---|---|
| `/console scriptErrors 1` | Shows Lua errors in a box on the screen (`0` turns it off) |
| BugSack and BugGrabber | Two addons on CurseForge that catch all errors with copyable text. Recommend them both to the user and to players who report errors. |
| `/dump <expression>` | Prints a value, e.g. `/dump BagCounterDB` |
| `/tinspect <table>` | Opens a table in a window to browse |
| `/etrace` | Shows events as they happen, with arguments |
| `/fstack` | Shows which frames are under the mouse pointer |
| `/reload` | Reloads all addons |

## 4. Read the game's own files

If the game is on this computer you can read what happened without asking the user to copy
anything out of the game – good for users who do not have the error boxes turned on.
`<game>` is the folder for the game version (`_retail_`, `_classic_era_`, `_forever_`).
Checked in WoW Forever 1.60.1 on a Mac.

| File | What it has |
|---|---|
| `<game>/WTF/SavedVariables/Blizzard_Console.lua` | The game's console log (`messageHistory`) with all Lua errors, e.g. `Lua Error: Interface/AddOns/X/Layout.lua:280: attempt to perform arithmetic on upvalue 'contentHeight' (a nil value)` and the stack under it. The file is written when the game reloads or logs out, so ask the user to `/reload` first. |
| `<game>/WTF/Account/<account>/<realm-character>/AddOns.txt` | Which addons are on, e.g. `TidyPack: disabled`. Shows whether the user pressed Disable in a warning box. |
| `<game>/WTF/Account/<account>/SavedVariables/<Addon>.lua` | The addon's saved data. Character data is under the character's own folder. |
| `<game>/Logs/` | The game's other logs. `/console taintLog 1` turns on the log of taint (`Logs/taint.log`). |

Search with `grep -n "Lua Error" <file> | cut -c1-300 | tail`. The files and paths can
contain account numbers and character names: read only what is needed for the error and
quote no more than the error line.

### The box "X has been blocked from an action only available to the Blizzard UI"

It is the game's box for `ADDON_ACTION_FORBIDDEN`. It shows only the addon's name, but the
event also sends the name of the function that was stopped. Listen to it (and to
`ADDON_ACTION_BLOCKED`, which applies to combat) and print the function's name in the chat
once, so that a tester can pass the line on (code in
`../../wow-new-addon/references/building-blocks.md`, the section Robustness).

- **Press Ignore, not Disable.** Disable turns the addon off (it shows as `disabled` in
  `AddOns.txt`), and after the reload the game's own windows are back – it looks as if the
  error went away. Turn the addon on again under Esc → AddOns.
- **Fix the ordinary Lua errors first**, they are in the console log. If the box remains:
  turn on `taintLog`, and read the line the addon printed in the chat.
- **Compare with the known patterns** in the skill `wow-combat-and-taint`
  (`references/taint-patterns.md`): bags opened from the addon's code, the game's shared
  boxes, fields in the game's frames and secure buttons. Run `check-addon.mjs`, which warns
  about them.
- **Did the box come after a game update?** Run `check-game.mjs --fetch` and read what
  changed in what the addon relies on (`patch-update.md`).
- With a controller (Forever) the game's cursor runs the addon's code when it lands on the
  addon's buttons. See `../../wow-combat-and-taint/references/gamepad-cursor.md`.

## 5. Finding the cause

0. **Start in the game's own logs** (section 4), if the game is on this computer.
1. **Reproduce the error** together with the user, with the same steps as the reporter.
2. **Rule out other addons**: turn off all others in the addon list and try again. If the
   error goes away it is a clash – often the same global name, the same slash command or
   two addons changing the same Blizzard frame.
3. **Read the code** at the file and line in the error message, and follow the stack back.
4. **Check the APIs** on the line with `wow-api-lookup`. If the error came after a patch:
   read `patch-update.md`.
5. **If more information is needed**, add temporary prints between `--@debug@` and
   `--@end-debug@`. The BigWigs packager comments them out in the package, but still
   remove them when the error is fixed. Never write debug text in the players' chat.

## 6. Fixing

1. Make the smallest change that fixes the cause, not just the symptom.
2. Add a test to the test list in `AGENTS.md` that catches the error if it comes back.
3. Run `wow-check`, let the user try it in the game and write in `CHANGELOG.md` under
   `## Unreleased`, e.g. `- Fixed an error when opening the bank.`
4. Release a fix version (the last number is raised) as described in `wow-release`.
5. Write a short answer to the reporter that the user can post: thanks, what was wrong in
   one sentence, and in which version it is fixed.
