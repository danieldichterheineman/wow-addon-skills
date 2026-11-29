# A cleaner and more built-in look

The user judges the addon by how it looks in the game. These are the things that made Tidy
Pack cleaner and closer to the game's own interface, and the method for finding them.
Checked in Blizzard's code for retail 12.1.5 and WoW Forever 1.60.1; the look is not tried
in the game until the user has sent a screenshot, so say so.

## How to evaluate an interface

1. **Look at a screenshot**, not only the code. Ask for one of every tab or state,
   preferably with the game setup the user has (a controller shows other things than a
   mouse).
2. **List what disturbs**, ranked: the three biggest things first. Compare with the game's
   own windows (the spellbook, the bank, the merchant) and write what they do differently.
3. **Suggest some actions** (A, B, C …) with a recommendation, and ask the user to choose.
   Do not add anything that does not remove something else: more parts get messier.
4. **Build, ask for new screenshots** and adjust values (color, space). Write in
   `AGENTS.md` what is not tried.

## Actions that worked

### A solid background when the addon hides parts of the game's window
The game's window has a semi-transparent background (`PANEL_BACKGROUND_COLOR`). It hardly
shows when the grid is full of slots, but if the addon hides the empty slots the world and
the quest list shine through. `InsetFrameTemplate` is the game's inset surface (as in the
merchant's and the bank's windows): marble (`Interface\FrameGeneral\UI-Background-Marble`,
`Bg`) and a border (`NineSlice`). Source: `Blizzard_SharedXML/Mainline/SharedUIPanelTemplates.xml`.

```lua
local inset = CreateFrame("Frame", nil, parentFrame, "InsetFrameTemplate")
inset.Bg:SetVertexColor(0.4, 0.4, 0.4)  -- the marble is light; make it darker
inset:SetPoint("TOPLEFT", content, "TOPLEFT", -4, 4)       -- a little outside the content
inset:SetPoint("BOTTOMRIGHT", content, "BOTTOMRIGHT", 4, -4)
```

Set the anchors when the content's size is known, and update them every time it changes.
Adjust the color after a screenshot.

### An empty state that explains itself
An empty list should not be a grey text in a corner. Do as the game's own empty lists: a
short sentence in white text (`GameFontHighlight`, not `GameFontDisable`, which is hard to
read against a transparent background) in the middle of the window, with the button that
solves it below. The sentence says what you can do: "No sets yet. Create one to put on your
gear with one click." When the list has rows the button moves to its usual place.

### Actions that show and can be reached
An action that only exists on right-click does not show, and with a controller it cannot
be reached. Give the row a visible menu button, the game's gear (`questlog-icon-setting`)
as a `DropdownButton`, that opens the same menu as the right-click (see `menus.md`). Keep
right-click as a shortcut. Put the most common choices at the top, e.g. "Add What I'm
Wearing" in a set menu.

### Drop places that say what they do
An empty slot where you drop an item needs to show it: a heading that is a call to action
(e.g. "Add to bag" instead of "Free"), a **+** in the middle of the slot (the same sign
everywhere in the addon) and a tooltip with the number of free slots and what to do. Place
it where it does not cost a row of its own, e.g. on the top row next to the first small
group. With a controller it is often the only drop place, since the game's bag buttons may
be hidden. Let the cursor start on a real item, not on it.

### Space inside an own background
If you add a background (see above), the items should have space inside its edge, not only
between the window's border and the background: about 12 units, otherwise the content
looks pressed. The background lies close to the window's edge and the content is moved in.
The marble in `InsetFrameTemplate` becomes almost black at `SetVertexColor(0.4, …)`; 0.7 is
closer to the game's own windows.

### The same size between tabs
A window that shrinks and grows when you switch tabs feels restless. Let the shorter tab
take at least the other's height. Feel free to fill the empty area with a short help text
when the list is short.

### Space and size
- A little more space between the groups and under the search box than the game's own:
  8–10 units.
- Keep the headings' font (`GameFontNormal`). The next smaller, `GameFontNormalSmall`,
  becomes too small on a TV with a controller.
- The text and the buttons in the middle of the window, not in the corners, when there is
  nothing else.

## What most often gets messy

- Own lines, borders and counts at every heading. Use the game's parts and let the space
  separate the groups.
- More buttons. One gear button with a short menu is better than three small buttons.
- Own colors and images where the game already has a template.
- The game's own parts that already work: tabs, search box, money, the yellow borders on
  quest items and the button hints at the bottom with a controller. Do not touch them.

## Lessons from Tidy Pack 1.0.1 (2026-11-10, 1.60.1)

### A button in the window header

An own button next to the close button (`frame.CloseButton` in `PortraitFrameFlatTemplate`)
did not show, despite `SetFrameLevel(window + 30)`: the title bar was drawn over it. The
menu and the tooltip worked, so the button was there. With `SetFrameStrata("HIGH")` it
showed. If a button that can still be clicked does not show: change the layer (strata), not
only the level.

A grey image becomes yellow with `texture:SetDesaturated(true)` and
`texture:SetVertexColor(1, 0.82, 0)`, and a border is made of four thin `SetColorTexture`
lines on a dark base. (Built but not confirmed in the game.)

### Text on several lines

A `FontString` with `SetWordWrap(false)` shows only the first line of a text with line
breaks and cuts it with "...". Make one `FontString` per line.

### Small versions of the game's own slots

An item slot (`ContainerFrameItemButtonTemplate`) gets smaller with `button:SetScale(0.7)`.
The distances in `SetPoint` are then counted in the slot's own units, so divide them by the
scale. Reset the scale when the slot is used in another view.

### Lists that can get long

The user expects a list where you open **one thing at a time**: sections (a heading with a
count and plus/minus) → one row per thing → the content only when the row is opened.
Opening a section should not show all content at once. Save what is open in saved data,
start collapsed, and open only what needs action (e.g. finished quests). In an open row: one
row per item with a small slot followed by the text – not a row of slots and a list of texts
next to it.

### Empty bands

A band that is empty in one tab but used in another (e.g. the search box's place) is best
filled with a short summary: "8 quests need items – 1 ready to turn in".

### Making a feature easy to find

Dropping an item on a button is hard to discover. Four small steps that together teach a
modified click, without being in the way of those who already know it:

1. **A tip that can be closed**, the first times the window opens (a counter and
   `dismissed` in saved data; also disappears when the player uses the feature). The
   counter runs out during testing – give the user a `/run` line that resets it.
2. **A mark while the key is held down**: the event `MODIFIER_STATE_CHANGED` (the key
   `LALT` or `RALT`) shows a small "..." on every slot.
3. **A line in the tooltip**: "Alt-click: ... options".
4. **The drop place says what it does** while the player holds an item ("Drop here for
   options"). That is also the controller's way, since it lacks Alt.

Choose Alt for clicks on items in the bag: Shift splits stacks and links in the chat, Ctrl
opens the preview (the game's default behaviour, from memory). A click with
`HookScript("OnClick")` runs after the game's own, which may have picked up the item: call
`ClearCursor()` before the menu opens. Use only left-click – right-click uses the item.

### The options page

- Order the sections after how the player meets the addon (the window, the merchant,
  quests, junk), not after when the features were built.
- Name a setting after where it applies: "Lock items at merchants", not "Lock quest and set
  items". The details are in the tooltip.
- Every subpage gets a button on the main page (`CreateSettingsButtonInitializer`).
- Use the same words everywhere (not "star" in one place and "favorite" in another). List
  all texts (`grep` for `L["`) and read them in one sweep before a release.

## Lessons from Tidy Pack 1.2.0 (2026-11-15, 1.60.1)

### Text on the same line as the money
The game's money (`SmallMoneyFrameTemplate`) has bigger digits than
`GameFontHighlightSmall`. With both centered in the row the money ended 3 pixels lower and
looked lower. Measure on a screenshot and move the smaller text (Tidy Pack: 2 units down).

### Tooltips that belong together look alike
The same form for "N free" in the bags and in the bank: a heading, the total on a gold line
(`NORMAL_FONT_COLOR`), one line per bag, and special bags in grey (they do not count in the
total).

### Other characters in a tooltip
Names in class color (`C_ClassColor.GetClassColor(class):WrapTextInColorCode(name)`) with
`GameTooltip:AddDoubleLine`, the one you play first, then the most at the top, at most 8
lines, a line "+N more characters" and a total last. Show nothing extra when only the own
character has the item.

## Lessons from Tidy Pack 1.3.0 (2026-11-28, 1.60.1.71139)

### A bottom row with text, icons and money
The eye reads the row by the middle of what is biggest. Put everything at the same height:
work out the row's middle, and place each part so that its own middle lands there – an
icon with a count under it counts as icon and count together. In Tidy Pack the text "N
free", the bag icons and the money ended up 1 unit above the row's middle; the money was
lifted 3 units, and the slots above were counted 3 units less from the money, so that they
stayed and the window kept its height. Measure on a screenshot after every change (the
user's screenshots 2026-11-28: first the bags looked low, then the money).

### Moving one of the game's windows
The game puts the bag window in the same place every time it places it
(`UpdateContainerFrameAnchors`), so it is not enough to move the window once. This is what
Tidy Pack did (built 2026-11-28; that it stays after `/reload` and at the banker is not
tried in the game):

- **An invisible handle over the title bar**: an own frame with `EnableMouse(true)`,
  `RegisterForDrag("LeftButton")`, `SetFrameStrata("HIGH")`, and `StartMoving` /
  `StopMovingOrSizing` on the window. The handle ends before the close button and other
  buttons in the header (Tidy Pack: 52 units from the right edge) – over the whole row it
  took the close button's clicks [game 2026-11-28]. The search box is higher in the same
  layer and works. No `OnMouseUp` on the handle, so that the controller's cursor does not
  count it as a button.
- **Save the corner the window grows from**: the bag window grows up and to the left, so
  save the bottom right corner measured from the screen's bottom right corner, in
  `UIParent`'s units (`frame:GetEffectiveScale() / UIParent:GetEffectiveScale()`). Then the
  position holds even when the window changes size or scale.
- **Put the position back after the game's**: `hooksecurefunc("UpdateContainerFrameAnchors", …)`
  and `SetPoint("BOTTOMRIGHT", UIParent, "BOTTOMRIGHT", …)`.
- `SetClampedToScreen(true)`, and `SetUserPlaced(false)` after the move so that the game
  does not save the position itself. Check `frame:IsProtected() and InCombatLockdown()`
  before the window is moved.
- **Reset** with a button on the options page ("Bag window position" → Reset), which
  removes the saved position; the game puts the window in its place next time.
- With a controller the window cannot be dragged, but it stays where the mouse left it.
