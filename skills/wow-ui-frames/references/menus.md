# Menus

The game's menu system (`Blizzard_Menu`, since 11.0) replaces the old `UIDropDownMenu`.
Never use `UIDropDownMenu_*` in new addons. Source: `Blizzard_Menu/MenuUtil.lua`,
`DropdownButton.lua` and `MenuConstants.lua` (retail 12.1.5 and Forever 1.60.1).

## A button with a menu

`DropdownButton` is the game's own menu button. The menu is built only when it opens, so
it can show different choices depending on the state, e.g. whether the player holds an
item on the cursor.

```lua
local function buildMenu(owner, rootDescription)
    rootDescription:CreateTitle(L["My Addon"])
    rootDescription:CreateButton(L["Settings..."], function()
        ns.OpenSettings()
    end)
end

local button = CreateFrame("DropdownButton", nil, parent)
button:SetSize(26, 26)
button:SetPoint("TOPRIGHT", parent, "TOPRIGHT", -9, -34)
button:SetNormalAtlas("questlog-icon-setting")          -- the game's gear
button:SetHighlightAtlas("questlog-icon-setting", "ADD")
button:SetupMenu(buildMenu)
button:SetMenuAnchor(CreateAnchor("TOPRIGHT", button, "BOTTOMRIGHT", 0, -2))
-- An item dropped on the button also opens the menu.
button:SetScript("OnReceiveDrag", function(self) self:OpenMenu() end)
-- The game tells when the menu opens and closes.
button:RegisterCallback(DropdownButtonMixin.Event.OnMenuOpen, function() end, button)
button:RegisterCallback(DropdownButtonMixin.Event.OnMenuClose, function() end, button)
```

An ordinary dropdown with the selected text (as in settings) is the template
`WowStyle1DropdownTemplate` on a `DropdownButton`. On the options page,
`Settings.CreateDropdown` is used instead.

## Right-click menu

```lua
row:RegisterForClicks("LeftButtonUp", "RightButtonUp")
row:SetScript("OnClick", function(self, mouseButton)
    if mouseButton == "RightButton" then
        MenuUtil.CreateContextMenu(self, function(owner, rootDescription)
            rootDescription:CreateTitle(self.name)
            rootDescription:CreateButton(L["Rename..."], function() ns.AskRename(self.index) end)
            rootDescription:CreateButton(L["Delete..."], function() ns.AskDelete(self.index) end)
        end)
    end
end)
```

## What can go into a menu

| Call | Becomes |
|---|---|
| `rootDescription:CreateTitle(text)` | A heading that cannot be clicked |
| `rootDescription:CreateButton(text, func)` | An ordinary choice. Returns a description. |
| `parent:CreateButton(text)` without a function, and then `parent:CreateButton(...)` on it | A submenu (an arrow ▸ shows) |
| `rootDescription:CreateCheckbox(text, isSelected, setSelected)` | A checkbox. `isSelected()` returns true/false. |
| `rootDescription:CreateRadio(text, isSelected, setSelected, data)` | One of several choices |
| `rootDescription:CreateDivider()` | A line |
| `rootDescription:CreateSpacer()` | Space |

Icons in the text: `("|T%s:14:14|t %s"):format(icon, name)`.

### What happens after a click?

A button closes the whole menu. A checkbox or a radio choice leaves the menu open, so that
you can tick several. If you want to close it anyway, return a value from `MenuResponse`
from the function:

| Value | Means |
|---|---|
| `MenuResponse.Open` | The menu stays as it is |
| `MenuResponse.Refresh` | The menu is rebuilt (e.g. new texts) |
| `MenuResponse.Close` | Only this submenu closes |
| `MenuResponse.CloseAll` | All menus close |

```lua
local setMenu = rootDescription:CreateButton(L["Add to Set"])
for index, set in ipairs(ns.GetSets()) do
    setMenu:CreateCheckbox(set.name, function()
        return ns.IsInSet(index, itemID)
    end, function()
        ns.ToggleInSet(index, itemID)
        return MenuResponse.CloseAll
    end)
end
setMenu:CreateButton(L["New Set..."], function() ns.AskNewSet(itemID) end)
```

## Tips

- **An item on the cursor** (`GetCursorInfo()` gives `"item", itemID`): the menu can show
  choices for just that item. Call `ClearCursor()` in the choice's function, and the item
  goes back to its place.
- **Keep the menus short.** More than five or six choices on the same level: split into
  submenus.
- **Text ending in "..."** means the choice opens a box where you confirm. Choices without
  "..." happen at once.
- **Controller (Forever)**: the game's menus work with the cursor. A menu can therefore be
  the fallback when something else (e.g. tabs) is hard to reach. But never open a menu
  from the addon's own code with a controller – see
  `../../wow-combat-and-taint/references/gamepad-cursor.md`.

## Submenus near the screen's edge

The game keeps a menu on the screen: if it gets too close to the edge it is moved in. A
submenu, however, opens to the left when there is no room to the right, and **the arrow
still points to the right**. It looks wrong, and the bag window is almost always at the
right edge. What has worked (Tidy Pack, tried in 1.60.1 2026-11-10):

- **Put the button where the menu fits.** A row button at the far right of the row gives a
  menu at the edge. Right after the row's content the menu opens in the middle of the
  window, and the submenu fits.
- **A flat list instead of a submenu** when the choices are few (up to about six): a
  heading (`CreateTitle`) and the rows right under it. More choices: keep the submenu.
- **Open the menu at the item** (`MenuUtil.CreateContextMenu(slot, ...)`) instead of from a
  button in the window's corner. It then stands in the middle of the window.
- A button that must sit in the corner (e.g. in the window header) gets submenus to the
  left. That is the same behaviour as the game's own menus – rather put those choices in a
  menu that opens elsewhere than try to move the menu.

## One gear for the addon, three dots for a row

Two gears doing different things confuse. The gear means "the whole addon" (settings,
lists) and is in one place. A row with its own choices gets `...` (a `DropdownButton` with
a text instead of an image, tooltip "More options"). Put the most common checkboxes right
in the gear's menu (`CreateDivider`, `CreateCheckbox` reading and writing the same value as
the options page).
