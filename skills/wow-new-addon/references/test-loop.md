# Testing quickly in the game

The exact look only shows in the game, but every test takes only a few seconds. Set this
up once, and then use it after every change – for new addons (step 7 in `SKILL.md`) and in
`wow-maintain`.

## Once: prepare

1. **Link the project folder** into the game's `Interface/AddOns/` (see step 7 in
   `SKILL.md`). Then the game reads the files straight from the project – nothing needs to
   be copied or built. If the user or a tester unpacks a zip file of the addon into
   `AddOns`, the folder replaces the link and changes no longer show: move the folder
   away, link again and check with `ls -la` that the line has `->`. If `git status` shows
   every file as changed after linking, it is only the file permissions:
   `git config core.fileMode false` in the project.
2. **Windowed mode**: ask the user to put the game in windowed mode (Display Mode in the
   game's graphics settings), so that it is quick to switch between the game and you.
3. **Error messages**: `/console scriptErrors 1` in the chat. Also recommend the addons
   BugSack and BugGrabber, which collect all errors with copyable text.
4. **A quiet place**, e.g. an inn. For tests in combat there are training dummies in the
   capitals.

## Every change: five steps

1. **Say what the user should look for**, e.g. "the window should be under the minimap and
   show 17".
2. **`/reload`** in the chat. The game reloads all addons in a few seconds. New Lua files
   come along, but a new or renamed TOC file needs the game to be restarted.
3. **Screenshot**: ask the user to take a picture and paste it into the chat. In the game
   the Print Screen key saves the picture in the game folder's `Screenshots`, and on a Mac
   Cmd+Shift+4 also works. If the user cannot send a picture, ask them to describe what
   they see.
4. **Compare** the picture with the sketch (`.design/sketch.html`) and with the test list:
   - Is it in the right place, and does it cover nothing important in the game's
     interface?
   - Is the text readable, and does it fit without being cut off?
   - Do colors and values match?
   - Were there any error messages?
5. **Adjust and repeat.** Update the sketch if the look changed.

## Adjusting without changing files

- **Sliders in the addon**: if the addon has a window from `Window.lua.template`, the user
  can drag it with the mouse and change size and locking on the options page. It shows at
  once, without `/reload`. `/<command> reset` puts the window back in the middle.
- **`/run`** runs a line of Lua directly in the chat, outside combat. Good for trying
  before the code is changed, e.g. `/run BagCounterWindow:SetScale(1.3)` or
  `/run BagCounterWindow:SetSize(300, 160)`. It disappears at the next `/reload` – write
  what turned out well into the code.
- **The game's own tools**:

  | Command | Shows |
  |---|---|
  | `/fstack` | The names of the frames under the mouse pointer. That is why the addon's window has a name. |
  | `/tinspect <name>` | A frame or table in a window to browse, e.g. `/tinspect BagCounterDB` |
  | `/dump <expression>` | A value in the chat, e.g. `/dump BagCounterWindow:GetPoint()` |
  | `/etrace` | Events as they happen |

- **Addons for developers** (optional, from CurseForge): WowLua (write and run Lua in the
  game), DevTool (look into tables and events) and Toolbox (console, API browser and a
  browser for the game's images).

## Try different situations

- **Another interface scale** (UI Scale in the game's settings) and window size – so that
  the addon works for more people than the user.
- **In combat**, for everything that is ⚠️: against a training dummy.
- **The restrictions** without combat, with the test modes in the skill
  `wow-midnight-restrictions`.
- **With other addons turned off**, if something behaves oddly – to rule out clashes.
- **Right after login and `/reload`**, before anything has been opened: code that relies
  on something worked out earlier (a height, a list) can stop the first time.
- **Different kinds of characters**: one with a special bag (quiver, ammo pouch, soul bag
  or profession bag), one without and a new one at level 1. An error that only hits some
  characters does not show on a test character.
- **Mouse and controller**, if the addon is to work with both.
- **The game's own logs**: if the game is on the computer, read the console log yourself
  (`../../wow-maintain/references/bug-reports.md`, section 4).
- **Fresh install**: with the SavedVariables file moved away (see
  `../../wow-maintain/references/saved-data.md`), so that the defaults come out right.

Write what is to be tried every time into the test list in `AGENTS.md`.
