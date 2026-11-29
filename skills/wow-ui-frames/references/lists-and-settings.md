# Lists, options pages and key bindings

## A list that can be scrolled

The game's scrolling lists (`ScrollBox`) create rows only for what is visible and reuse
them. Use them for lists that can get long. Sources:
`Blizzard_SharedXML/Shared/Scroll/ScrollUtil.lua`, `ScrollTemplates.xml` and
`MinimalScrollBar.xml`.

```lua
local ROW_HEIGHT = 24

local function initRow(row, data)
    if not row.text then -- the row is created once and reused
        row.text = row:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
        row.text:SetPoint("LEFT", 4, 0)
    end
    row.text:SetText(data.name)
end

local scrollBox = CreateFrame("Frame", nil, page, "WowScrollBoxList")
scrollBox:SetPoint("TOPLEFT", 0, -60)
scrollBox:SetPoint("BOTTOMRIGHT", -36, 16)
local scrollBar = CreateFrame("EventFrame", nil, page, "MinimalScrollBar")
scrollBar:SetPoint("TOPLEFT", scrollBox, "TOPRIGHT", 8, 0)
scrollBar:SetPoint("BOTTOMLEFT", scrollBox, "BOTTOMRIGHT", 8, 0)

local view = CreateScrollBoxListLinearView()
view:SetElementExtent(ROW_HEIGHT)
view:SetElementInitializer("Frame", initRow) -- "Button" if the rows should be clickable
ScrollUtil.InitScrollBoxListWithScrollBar(scrollBox, scrollBar, view)
-- The scroll bar shows only when the list does not fit, as on the game's own pages.
ScrollUtil.AddManagedScrollBarVisibilityBehavior(scrollBox, scrollBar)

-- Fill or update the list:
local dataProvider = CreateDataProvider()
for _, entry in ipairs(ns.GetEntries()) do
    dataProvider:Insert({ name = entry.name })
end
scrollBox:SetDataProvider(dataProvider, ScrollBoxConstants.RetainScrollPosition)
```

Show a text (e.g. "Your list is empty.") when the list is empty, instead of an empty box.

## Options pages

The template `Options.lua.template` in `wow-new-addon` builds the main page with the
game's ordinary rows (`Settings.RegisterVerticalLayoutCategory`). If something is needed
that the rows cannot do, e.g. a list or a field for adding things, make an own subpage:

```lua
local page = CreateFrame("Frame")          -- an ordinary frame, the game sets the size
-- ... build the page: heading, field, list ...
local subcategory = Settings.RegisterCanvasLayoutSubcategory(category, page, L["Junk List"])
Settings.RegisterAddOnCategory(category)   -- once, after all subpages

-- Open the subpage directly, e.g. from a menu:
Settings.OpenToCategory(subcategory:GetID())
```

- **Short labels.** The game cuts labels longer than about "Show item level and BoE on
  gear" with "...". Put the explanation in the tooltip, as the game's own pages do.
- **The page is built once.** Update the content in the page's `OnShow`.
- **No secure buttons on the page.** The game moves and shows the page itself
  (`SettingsPanelMixin:DisplayLayout`). A secure button (`SecureActionButtonTemplate`)
  makes the page protected, and in combat the game then cannot show it. Write a text about
  how to do it ("Click the logo to open your bags") or use an ordinary button that does
  something unprotected. Read in Blizzard's code 2026-11-14, not tried in the game; see
  `../../wow-combat-and-taint/references/secure-buttons.md`.
- **Do not open the game's bags or other windows from a button on the page** – see the
  skill `wow-combat-and-taint`.
- **Links to items**: Shift-click on an item only puts the link into the chat and some of
  the game's own fields. To catch it in an own field:
  `hooksecurefunc(ChatFrameUtil, "InsertLink", function(text) ... end)` – check that
  `ChatFrameUtil.InsertLink` exists, and do something only when your field has focus.

## Options pages like the game's own (Tidy Pack 1.3.0, 2026-11-28)

Checked in the `forever` branch (1.60.1.71139), built in Tidy Pack 1.3.0. The user has
seen the pages but not tried everything with a controller yet.

- **All settings on the game's page work with a controller.** The cursor reaches the
  game's rows (dropdowns, checkboxes, buttons), so a page with the game's ordinary rows
  (`Settings.RegisterVerticalLayoutCategory`, `Settings.RegisterAddOnSetting`) replaces an
  own settings box in the addon's window. The addon never opens it with a controller (see
  `wow-combat-and-taint`); write where it is.
- **A button in the controls' column**, e.g. Reload Now right under a language list:
  `CreateSettingsButtonInitializer(" ", L["Reload Now"], onClick, nil, false)` – the name
  `" "` (a space) gives an empty label to the left and the button in the middle. With `""`
  the button lands under the label (`SettingsButtonControlMixin:Init`). Tie it to the list
  with `reload:SetParentInitializer(list, function() return needed end)`.
- **Rows that should show only sometimes**:
  `initializer:AddShownPredicate(function() return … end)`. The game asks again every time
  the page is shown – e.g. rows that only apply to the mouse
  (`not InputUtil.IsGamepadUIEnabled()`), or a row per saved character that disappears when
  it is forgotten.
- **Never close the options from the addon's code** (`SettingsPanel:Close`,
  `HideUIPanel(SettingsPanel)`). `SettingsPanelMixin:Close` saves all changed settings and
  key bindings (`ExitWithCommit`), or shows the game's `StaticPopup` if something is not
  applied – in the addon's name (`Blizzard_SettingsPanel.lua` line 256) [source]. Ask the
  player to close it themselves.

### Own subpages in the game's layout

A page from `Settings.RegisterCanvasLayoutSubcategory` is empty. This is how the game's
own pages look, measured in the game's code and on screenshots (Tidy Pack 2026-11-28):

| Part | Value |
|---|---|
| Title | `GameFontHighlightHuge`, `SetPoint("TOPLEFT", 7, -22)` |
| Line under the title | `SetAtlas("Options_HorizontalDivider", true)`, `SetPoint("TOP", 0, -50)` |
| Heading for a section | `GameFontHighlightLarge` (white), 7 in, in a row 45 high (the text 16 down) |
| Label | `GameFontNormal` (gold), 37 in, rows 26 high |
| Control (button, field, list) | the left edge 80 left of the middle: `SetPoint("LEFT", page, "TOP", -80, 0)` |
| Button on its own row | 200 wide, 22 high |

The first heading under the line is 56 + 16 down. Put a small logo or similar on the
title's row, above the line, with the same right edge as the main page's Defaults button.

## Own pages with several rows and a detail list

A page that lists your own things (e.g. groups) and shows the content of the selected row
is built like this (Tidy Pack, `GroupsPage.lua`):

- The rows are ordinary `Button`s in a frame with a fixed height (at most a small number,
  e.g. 8), shown and hidden as needed. Buttons after the last row are anchored relative to
  that frame and moved at every update, so that what sits below them follows.
- The detail list is a `WowScrollBoxList` with `CreateDataProvider` (see above).
- Arrows up and down: the templates `UIPanelScrollUpButtonTemplate` and
  `UIPanelScrollDownButtonTemplate` are ordinary 18 × 16 buttons (they are no longer used
  for scroll bars). Give them own `OnClick`.
- **Anchor a frame with two corners in the same direction to the same frame**: `TOPLEFT`
  and `TOPRIGHT` to the previous part, not `TOPLEFT` and `RIGHT` to the page. The latter
  also binds the height and gives a frame the wrong size (for text it does not matter).
- If you redraw the page from other files: make a function that checks
  `page:IsVisible()` first.
- Let an item or type be in at most one group (a checkbox moves it), otherwise it becomes
  unclear where it shows.

## Key bindings

Own rows under Esc → Options → Keybindings → AddOns. The game reads `Bindings.xml` in the
addon folder itself. The file is **not** listed in the TOC file.

```xml
<Bindings>
	<Binding name="MYADDON_TOGGLE" header="MYADDON" category="ADDONS">MyAddonKeys:Toggle()</Binding>
	<Binding name="MYADDON_ACTION_1" category="ADDONS">MyAddonKeys:Action(1)</Binding>
</Bindings>
```

```lua
-- The texts in the list: globals the game reads (allowed by the core rules).
BINDING_HEADER_MYADDON = L["My Addon"]
BINDING_NAME_MYADDON_TOGGLE = L["Show or hide My Addon"]
BINDING_NAME_MYADDON_ACTION_1 = L["Action 1"]

-- The bindings call a named frame, so that the addon needs no global functions.
local keys = CreateFrame("Frame", "MyAddonKeys")
function keys:Toggle() ns.ToggleWindow() end
function keys:Action(number) ns.DoAction(number) end
```

- `category` is the name of a global string. `"ADDONS"` gives the heading AddOns. `header`
  gives an own heading within it, with the text in `BINDING_HEADER_<header>`.
- The player chooses the keys. The addon should never bind keys for the player.
- Actions that are protected in combat (e.g. putting on equipment) also apply when run from
  a key.
- With a controller in Forever: do not put own bindings on the controller's buttons. The
  game's button system (`InputBindingManager`) is shared, and a binding from an addon can
  infect the game's own buttons.
