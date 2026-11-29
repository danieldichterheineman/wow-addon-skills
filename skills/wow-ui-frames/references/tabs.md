# Tabs

## Which kind of tab?

The game has four kinds of tabs. Choose the one that suits the window, and ask the user
whether they have a model in the game.

| Template | Sits | Example in the game |
|---|---|---|
| `PanelTabButtonTemplate` | Below the window, switches the whole window's content | The merchant's Merchant/Buyback, the character window |
| `PanelTopTabButtonTemplate` | On top, inside a window | The collections' Items/Sets |
| `TabSystemTemplate` + `TabSystemTopButtonTemplate` | On top, bigger and clearer, with a notification dot | The spellbook (retail and Forever) |
| `LargeSideTabButtonTemplate` | Icons on the side | Forever's bank |

Recommend `TabSystemTemplate` when the user wants "big and clear" tabs. It has built-in
support for equally wide tabs, sounds, tooltips, disabled tabs and a notification dot.

## TabSystemTemplate

Source: `Blizzard_SharedXML/Shared/TabSystem/TabSystemTemplates.lua` and `.xml` (the same
in retail 12.1.5 and Forever 1.60.1; Forever also has square icon tabs).

```lua
-- Tabs.lua – the tabs Bags and Sets on top of the bag window.
local addonName, ns = ...
local L = ns.L

local TAB_WIDTH = 90 -- all tabs equally wide

local function createTabs(parent, onSelect)
    local tabSystem = CreateFrame("Frame", nil, parent, "TabSystemTemplate")
    -- The template's OnLoad creates the button pool with self.tabTemplate, but a frame
    -- created in Lua has no tabTemplate then. Set the template and create the pool yourself,
    -- right afterwards.
    tabSystem.tabTemplate = "TabSystemTopButtonTemplate"
    tabSystem.tabPool = CreateFramePool("BUTTON", tabSystem, tabSystem.tabTemplate)
    tabSystem.minTabWidth, tabSystem.maxTabWidth = TAB_WIDTH, TAB_WIDTH
    tabSystem.spacing = 2
    tabSystem.tabSelectSound = SOUNDKIT.IG_CHARACTER_INFO_TAB

    -- The tabs hang on top of the parent: the bottom edge 2 units into the window's border.
    tabSystem:SetPoint("BOTTOMLEFT", parent, "TOPLEFT", 62, -2)

    -- Called when the player clicks. Return true if you mark the tab yourself.
    tabSystem:SetTabSelectedCallback(function(tabID)
        onSelect(tabID)
        return true
    end)

    for _, label in ipairs({ L["Bags"], L["Sets"] }) do
        local tabID = tabSystem:AddTab(label)
        local tab = tabSystem:GetTabButton(tabID)
        -- Bigger text than the template's default (GameFontNormalSmall), as in the spellbook.
        tab.selectedFontObject, tab.unselectedFontObject = GameFontHighlight, GameFontNormal
        -- The selected tab is disabled and shows its text in the button's "disabled" style.
        -- Without this line the selected tab's text becomes smaller than the others'.
        tab:SetDisabledFontObject(GameFontHighlight)
        tab:UpdateTabWidth()
    end
    tabSystem:SetTabVisuallySelected(1)
    return tabSystem
end
```

### Methods

| Method | Does |
|---|---|
| `tabSystem:AddTab(text)` | Adds a tab and returns its number (1, 2, …) |
| `tabSystem:GetTabButton(tabID)` | The tab's button, for fonts, tooltip and own scripts |
| `tabSystem:SetTabSelectedCallback(func)` | `func(tabID, isUserAction)`; return `true` to mark the tab yourself |
| `tabSystem:SetTabVisuallySelected(tabID)` | Marks a tab without calling the function above |
| `tabSystem:SetTabNotification(tabID, true/false)` | Shows or hides the game's notification dot on the tab |
| `tabSystem:SetTabEnabled(tabID, enabled, reason)` | Disables a tab, with an explanation in the tooltip |
| `tabSystem:SetTabShown(tabID, shown)` | Hides a tab |
| `tab:SetTooltipText(text)` | A tooltip on a tab |

### Good to know

- **The notification dot** sits above the tab when `isTabOnTop` is true
  (`TabSystemTopButtonTemplate`), otherwise below. Use it sparingly, for something the
  player should look at, e.g. "a set is missing an item". Update it when the data changes,
  not only when the tab is opened.
- **The selected tab is taller** than the others in the game's template. If the user wants
  all tabs always the same size: equal `minTabWidth` and `maxTabWidth` give the same width,
  and the height follows the template.
- **Switch tab when something is dragged over it**, like the game's own tabs:
  `tab:HookScript("OnEnter", function() if GetCursorInfo() then showTheTab() end end)`.
- **Always open on the first tab** unless the user wants otherwise:
  `parent:HookScript("OnHide", function() showFirstTab() end)`.
- **Tabs on the game's own window** (as in Tidy Pack) hang above the window's edge. Put
  them to the right of the window's portrait or icon, and check with a screenshot that
  they do not cover the title.
- **Controller**: the tabs are ordinary buttons. Try that the cursor reaches them. See the
  next section.

## Controller: tabs and D-pad (WoW Forever)

From Tidy Pack 1.3.0 (2026-11-28, build 1.60.1.71139). The rules behind it are in
`../../wow-combat-and-taint/references/gamepad-cursor.md`.

### Tabs that switch under the cursor

With a controller the addon's own buttons have no A (the game's bindings apply only to the
game's slots), so a tab is best switched when the cursor moves to it: hook
`SmartNavigation:SelectButton` and switch the view one frame later, with the tab's sound.

The trap: the game's `TabSystemButtonArtMixin:SetTabSelected` disables the selected tab
(`SetEnabled(false)`) and enables the others, and the button under the cursor must never be
disabled or enabled. So split the selection:

- While the cursor stands on a tab: redraw only the tabs' look, without `SetEnabled`.
- When the cursor has left the tabs: make the game's ordinary selection
  (`SetTabVisuallySelected`).

```lua
-- Draws the tab row as if tabID were selected – like the game's SetTabSelected, but without SetEnabled.
local function drawTabs(tabSystem, count, tabID)
    for id = 1, count do
        local tab = tabSystem:GetTabButton(id)
        local selected = id == tabID
        tab.Left:SetShown(not selected)
        tab.Middle:SetShown(not selected)
        tab.Right:SetShown(not selected)
        tab.LeftActive:SetShown(selected)
        tab.MiddleActive:SetShown(selected)
        tab.RightActive:SetShown(selected)
        local font = selected and tab.selectedFontObject or tab.unselectedFontObject
        tab:SetNormalFontObject(font)
        tab:SetDisabledFontObject(font) -- the previous tab is still disabled
        tab.Text:SetPoint("CENTER", tab, "CENTER", 0, tab:GetTextYOffset(selected))
    end
end
```

Without `drawTabs` the previous tab stayed yellow while the new one was shown [game
2026-11-28]. With `drawTabs` the color changes at once [game 2026-11-28, after `/reload`].
Square tabs (`squareMode`) have other textures – read `SetTabSelected` in
`TabSystemTemplates.lua`.

### D-pad in rows

The game's free navigation picks the nearest button within 45° of the direction
(`DEFAULT_DIRECTION_BUFFER` in `SmartNavigation.lua`). In an ordinary grid that works, but
with groups side by side and rows of different length the cursor jumped diagonally, up a
row, over a row or nowhere [game, Tidy Pack 2026-11-28]. Solve it with the game's own jumps
(`SmartNavigation_AddJumpNavigationOverride`, which the game's quest list and mailbox also
use):

- Right/left: the next/previous slot in the row, then on to the next/previous row. `true`
  as the target means "do nothing" (the game's
  `SmartNavigation_AddIgnoreInputNavigationOverride`) – for right on the last slot and left
  on the first.
- Down/up: the row right below/above, the slot nearest sideways.
- Up from the top row and down from the bottom row:
  `SmartNavigation_ClearJumpNavigationOverridesInDirection`, so that the free navigation
  reaches tabs, buttons in the header and the bottom row.
- Single jumps that the free navigation misses are added by hand (Tidy Pack: right from
  the last tab to the gear, down from a tab to the first slot).

```lua
-- rows = { { button, button, … }, … } top to bottom, after every layout. Only outside combat.
local sent = setmetatable({}, { __mode = "k" }) -- what has already been sent, per button

local function send(button, dirKey, wanted) -- wanted: a button, true (nothing) or nil (free navigation)
    sent[button] = sent[button] or {}
    if sent[button][dirKey] == wanted then
        return -- every change is a call to the game; send only what changed
    end
    local direction = SMART_NAV_INPUT_DIRECTION[dirKey:upper()]
    if wanted == nil then
        SmartNavigation_ClearJumpNavigationOverridesInDirection(button, direction)
    else
        SmartNavigation_AddJumpNavigationOverride(button, direction, wanted) -- never a function
    end
    sent[button][dirKey] = wanted
end
```

Work out down/up with the slots' centers (`GetCenter`). After a layout in combat the old
rows apply until combat ends. Tried with a controller in Tidy Pack 1.3.0 [game 2026-11-28].
