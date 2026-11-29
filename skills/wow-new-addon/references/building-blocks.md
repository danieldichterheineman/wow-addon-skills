# Building blocks

Here you see which building blocks a feature needs and how the files are split. The API
names below are starting points, not the answer: verify each one with the skill
`wow-api-lookup` before you use it, and check the Midnight restrictions with
`wow-midnight-restrictions` for everything that can happen in combat or in instances.

## File structure

One file per area of responsibility. The order in the TOC file is the load order.

```
<AddonName>/
├── <AddonName>.toc   manifest and load order
├── Locales.lua       all text shown in the game (ns.L) and the language choice
├── Locales/          one translation per language, e.g. deDE.lua (if the addon is translated)
├── Core.lua          start, SavedVariables, events, slash command
├── Window.lua        an own window (if the addon has one)
├── Options.lua       the options page (if the addon has settings)
├── <Feature>.lua     one file per bigger feature, e.g. Window.lua, Tooltip.lua
├── Bindings.xml      key bindings (only if there are any; not listed in the TOC)
├── .design/          sketches – never go to the players
├── AGENTS.md         the project's memory
└── CLAUDE.md         points to AGENTS.md
```

`Locales.lua` and the translations load first, so that the texts exist when the other files
run. Still build no texts at the top of a file: the language the player chose is known only
in `ns.OnLoad` (`../../wow-maintain/references/translations.md`, section 3). `Core.lua`
creates `ns.RegisterEvent`, which the feature files use for their own events.

## From wish to building block

| The user wants | Building block | APIs to verify |
|---|---|---|
| An own window that can be moved | `Window.lua.template`: the template `BasicFrameTemplateWithInset` (title bar and close button), drag and drop, saved position, and size and locking on the options page | `CreateFrame`, `Frame:SetMovable`, `Frame:RegisterForDrag`, `Frame:StartMoving`, `Frame:StopMovingOrSizing`, `Frame:SetClampedToScreen`, `Frame:SetScale`, `Region:GetPoint` |
| Text or an icon that always shows | A small frame with a FontString or Texture | `Frame:CreateFontString`, `Frame:CreateTexture`, `FontString:SetText` |
| Extra lines in tooltips | Post-processing of the game's tooltip | `TooltipDataProcessor.AddTooltipPostCall`, `Enum.TooltipDataType`, `GameTooltip:AddLine`, `GameTooltip_AddMoneyLine` for money |
| Messages in the chat | `ns.Print` from `Core.lua` | `print` – only in the user's own chat window, never in public channels |
| An options page | `Options.lua` | `Settings.RegisterVerticalLayoutCategory`, `Settings.RegisterAddOnSetting`, `Settings.CreateCheckbox`, `Settings.CreateSlider`, `Settings.CreateDropdown`, `Settings.RegisterAddOnCategory`, `Settings.OpenToCategory` |
| A command in the chat | In `Core.lua` | `SLASH_<NAME>1`, `SlashCmdList` |
| A row in the addon compartment by the minimap | The TOC lines `## AddonCompartmentFunc`, `## IconTexture` and a global function in `Core.lua` | The function is called with `(addonName, mouseButton)` |
| A key binding | `Bindings.xml`, the globals `BINDING_HEADER_<NAME>` and `BINDING_NAME_<NAME>` and a named frame – see the skill `wow-ui-frames` | `Bindings.xml` is not listed in the TOC file |
| Tabs, menus, dialogs, icon picker, scrolling lists, own options pages | The game's own templates – see the skill `wow-ui-frames` | `TabSystemTemplate`, `DropdownButton`, `MenuUtil`, `DefaultPanelFlatTemplate`, `IconSelectorPopupFrameTemplate`, `WowScrollBoxList` |
| Putting on equipment (e.g. own sets) | See "Items, bags and merchants" below | `C_Item.EquipItemByName`, `C_Item.IsEquippableItem`, `C_Item.IsEquippedItem` |
| Selling, using or deleting items | See "Items, bags and merchants" below | `SecureActionButtonTemplate`, `DeleteCursorItem` |
| Something that should happen at regular intervals | A timer, not an `OnUpdate` that runs every frame | `C_Timer.After`, `C_Timer.NewTicker` |
| Reacting to combat starting or ending | Events | `PLAYER_REGEN_DISABLED`, `PLAYER_REGEN_ENABLED`, `InCombatLockdown` |
| Bags and items | `C_Container`, `C_Item` and the bags' events | e.g. `C_Container.GetContainerNumFreeSlots`, `BAG_UPDATE_DELAYED` |
| Sending data between players with the same addon | Addon messages | `C_ChatInfo.RegisterAddonMessagePrefix`, `C_ChatInfo.SendAddonMessage` – restricted in instances and in combat, see `wow-midnight-restrictions` |
| Changing one of the game's windows, e.g. rearranging the bags | `hooksecurefunc` on the window's own functions, no own window – see "Changing the game's own window" below | `hooksecurefunc`, the window's functions in Blizzard's code, `EventRegistry:RegisterCallback` |
| Working with a controller (WoW Forever) | The game's own windows and slots – see "Controller in WoW Forever" below | `InputUtil.IsGamepadUIEnabled`, `GamepadMode.FrameControlsManager` |

If the wish is not in the table: search Blizzard's own UI code (`wow_ui_grep` in the wow
MCP, or the GitHub repository `Gethe/wow-ui-source`) for how Blizzard itself does something
similar.

## Changing the game's own window

Sometimes it is better to change one of the game's windows than to build an own one. Then
the game's buttons, search box and tooltips come along, and with a controller also the
game's navigation. The addon Tidy Pack (WoW Forever) does so with the bag window
`ContainerFrameCombinedBags`: it moves the game's own slots into groups instead of creating
new ones.

1. **Read the game's code for the window** (`wow_ui_grep` in the wow MCP or the repository
   `Gethe/wow-ui-source`, for WoW Forever the `forever` branch). Find the functions the game
   runs when the window updates. For the bag window they are `UpdateFrameSize`,
   `UpdateItemLayout` and `UpdateItems` in
   `Blizzard_UIPanels_Game/Mainline/ContainerFrame.lua`.
2. **Hook them with `hooksecurefunc`.** The addon's function runs right after the game's,
   with the same arguments (first the window itself), and the game's function works as
   usual. For scripts such as `OnShow` there is likewise `frame:HookScript("OnShow", func)`.
   Never overwrite the game's functions or scripts. Then the game's code runs as addon code
   (taint), and protected actions, such as using an item, are blocked.
3. **Check that the window and the functions exist** before you hook them. Blizzard
   sometimes renames things in a patch. If something is missing: print a message in the
   chat and leave the game's window as it is.
4. **Keep no own data in the game's frames.** Put it in an own table with the frame as the
   key, e.g. `setmetatable({}, { __mode = "k" })`, and the frame is released when the game
   stops using it.
5. **Check whether the frames are protected** before the addon moves, shows or hides them
   in combat. If the game's XML says `protected="true"` or a `Secure` template, the rules
   for secure frames apply. The bag window's slots (`ContainerFrameItemButtonTemplate`) are
   not protected.
6. **Write in the addon's `AGENTS.md`** which of the game's names the addon uses and in
   which of Blizzard's files they are, and put the files and functions in
   `.wow-check/watch.txt`. Then `check-game.mjs` (skill `wow-check`) shows after every patch
   whether any of them has changed, with the lines that differ.
7. **Do not open the window from the addon's code** if its buttons do protected things
   (bags, bank). The game builds the buttons when the window opens, and then they become
   the addon's – the game then blocks e.g. disenchant. Let a secure button click the game's
   own button. Closing the window is harmless. Read the skill `wow-combat-and-taint` before
   you build.
8. **Read the window's `OnShow` and `OnHide`** before the addon shows or hides it. The
   game's bank window closes the bank when it is hidden; an addon that replaces it makes it
   invisible (`SetAlpha(0)`, `SetScale(0.01)`) instead.

Many of the game's windows also send their own events through `EventRegistry`, e.g.
`ContainerFrame.OpenBag` and `ContainerFrameItemButton.OnItemClicked` (last in the game's
click on a slot). Listen with `EventRegistry:RegisterCallback("<event>", func, owner)`. The
function gets the owner as its first argument.

```lua
-- Bags.lua – rearranges the slots in the game's bag window, right after the game's own layout.
local addonName, ns = ...
local L = ns.L

local function relayout(bagFrame)
    if not bagFrame:IsShown() then
        return
    end
    for _, button in bagFrame:EnumerateValidItems() do
        -- Move the slot with button:ClearAllPoints() and button:SetPoint(...),
        -- or hide it with button:Hide().
    end
end

ns.OnLoad(function()
    local bagFrame = ContainerFrameCombinedBags
    if not (bagFrame and bagFrame.UpdateItemLayout and bagFrame.UpdateItems) then
        ns.Print(L["Couldn't find the game's bag window, so the bags look as usual."])
        return
    end
    hooksecurefunc(bagFrame, "UpdateItemLayout", relayout)
    hooksecurefunc(bagFrame, "UpdateItems", relayout)
end)
```

## Windows that can get big

If the addon rearranges the content of one of the game's windows, the window can get taller
than the screen when the player has a lot. This is how the game's bag window works (Forever
1.60.1 and retail 12.1.5, `Blizzard_UIPanels_Game/Mainline/ContainerFrame.lua`) and what
Tidy Pack did:

- **The game shrinks the window** (`GetContainerScale`) until it fits, but at most to 75 %
  (`CONTAINER_SCALE`), and recalculates only when the window opens
  (`UpdateContainerFrameAnchors`). The window lies `CONTAINER_OFFSET_Y` (85) above the
  screen's bottom edge. The screen is 768 units high at scale 1.
- **Work out the height before anything is placed**, and choose more columns (the window
  gets wider, not taller) when the height would otherwise exceed what fits at a reasonable
  scale (Tidy Pack aims at 0.85). Limit the width, e.g. to three quarters of the screen.
- Keep the window **the same size between tabs**: the shorter tab takes at least the
  other's height, so that the window does not jump when you switch.
- Do not call the game's `UpdateContainerFrameAnchors` from the addon: it reads and saves
  the game's own tables, and the call then happens in the addon's name (taint).
- **The game's free slots** (`CountContainer.Count`, e.g. "(10)") show only with a
  controller. If you want it with a mouse you can show the text yourself
  (`Count:SetText`, `Count:Show()`).

## Controller in WoW Forever

WoW Forever has its own controller mode. A cursor jumps between the buttons in the game's
windows, and every window has its own actions on the controller's buttons, e.g. Use and
Sell in the bag window. The mode exists in Forever (1.60.1) but not in retail (12.1.5). Ask
early whether the addon should work with a controller, since it decides whether the addon
can have an own window. Checked in the `forever` branch of `Gethe/wow-ui-source` (1.60.1):

- **Is the mode on?** `InputUtil.IsGamepadUIEnabled()` is true when the game shows the
  interface for controllers (`Blizzard_SharedXML/Mainline/InputUtil.lua`). The function and
  the table `GamepadMode` are missing in retail. If the addon should work there too, check
  first: `InputUtil.IsGamepadUIEnabled and InputUtil.IsGamepadUIEnabled()`.
- **The buttons for using items exist only in the game's own windows.** The bag window
  builds its buttons (Use, Equip, Sell, Split, Destroy, link in chat) in
  `ContainerFrameCombinedBagsMixin:SetupGamepad`, and they apply only to the game's own
  slots. An own window does not get those buttons. Using an item is also protected:
  `C_Container.UseContainerItem` may only be called by secure code, so an own window needs
  secure buttons (`SecureActionButtonTemplate`). The simplest is to change the game's
  window instead (see above).
- **An own window in the controller's navigation.**
  `GamepadMode.FrameControlsManager:FrameShown(frame)` when the window opens, and
  `FrameHidden(frame)` when it closes, let the cursor jump there. Addons may only call them
  outside combat. The game checks
  `C_RestrictedActions.IsAddOnRestrictionActive(Enum.AddOnRestrictionType.Combat)`, and in
  combat the call is stopped with the game's message in the chat about a blocked action. So
  an own window opened in combat is not included.
- **Own key bindings on the controller** (e.g. LB/RB) should not be added. The game's
  button system (`InputBindingManager`) is shared, and a binding from an addon can infect
  the game's own buttons so that Use and Sell are blocked.
- **Do not disable the game's slots** the cursor stands on. The cursor listens for it and
  rebuilds the buttons in the addon's name. Instead use the game's block for the cursor's
  click, `SmartNavigation_MarkFrameBlockingSmartNavClick(button)` (and
  `SmartNavigation_ResetData(button)` to release it), outside combat.
- **The game's tips** (`HelpTip`), help plates (`HelpPlate`) and new-player guide are
  turned off with a controller. An introduction needs own frames with the template
  `HelpTipTemplate`.
- **The game's windows look different with a controller.** The bag window e.g. puts the
  bags you carry (`GamepadBagBar`, from `Blizzard_MainMenuBarBagButtons/Camelot/`) into the
  grid, and the keyring when the setting `showKeyring` is on. Try the addon with both mouse
  and controller.
- **The cursor in detail** (own fields, D-pad in rows, LB/RB, menus): see
  `../../wow-combat-and-taint/references/gamepad-cursor.md` and the tabs in
  `../../wow-ui-frames/references/tabs.md`.
- **The glow around the window follows the frame's shape** [game 2026-11-28, Tidy Pack
  1.3.0]. The window that has the cursor gets a glow (`frame.FrameGlow`, `FrameGlowMixin`
  in `Blizzard_SharedXMLBase/FocusEffects.lua`) whose image and position are chosen by
  `layoutType`. The bag window's (`HeldBagLayout`) has the corner for the round icon. If the
  addon removes the portrait, the glow's edge stands alone next to the title. Change the
  image to the one for frames without a portrait and move it – only image and position, the
  game shows and hides it itself:
  ```lua
  local glow = frame.FrameGlow
  if glow and glow.GlowTexture and frame.NineSlice then
      glow.GlowTexture:SetAtlas("gamepad-uiframemetal-focus") -- ButtonFrameTemplateNoPortrait
      glow:ClearAllPoints()
      glow:SetPoint("TOPLEFT", frame.NineSlice, "TOPLEFT", -10, 14)     -- move as much as the frame's corner
      glow:SetPoint("BOTTOMRIGHT", frame.NineSlice, "BOTTOMRIGHT", 14, -14)
  end
  ```
- **The search box's button image stays behind** [game 2026-11-28]. With a controller the
  bag window shows an image of the button that jumps to the search box (`SearchBoxIcon` in
  `ContainerFrame.xml`) to the left of the search box. If the addon moves or hides the
  search box, the image stands alone. Make it invisible with
  `frame.SearchBoxIcon:SetAlpha(0)` – not `Hide`, since the game shows it again; the button
  works as before. Look for more such images when the addon moves parts of the game's
  window, and ask for a screenshot with a controller.

## Items, bags and merchants

What addons can do with the player's items, checked in Blizzard's code for retail 12.1.5
and WoW Forever 1.60.1 and used in the addon Tidy Pack:

| Action | Possible? | How |
|---|---|---|
| Reading bags, items and equipment | ✅ | `C_Container.GetContainerItemInfo`, `C_Item.GetItemInfoInstant`, `C_Item.GetItemCount`, `C_Item.IsEquippedItem`. The bag's kind: the second value from `C_Container.GetContainerNumFreeSlots(bagID)` (0 = an ordinary bag). The reagent bag is `Enum.BagIndex.ReagentBag`. |
| Putting on equipment | ⚠️ only outside combat | `C_Item.EquipItemByName(itemID, slot)` is not protected, but the game changes no equipment in combat. Rings, trinkets and one-handed weapons have two slots (`INVSLOT_FINGER1/2`, `INVSLOT_TRINKET1/2`, `INVSLOT_MAINHAND/OFFHAND`) – choose the slot yourself, otherwise both land in the same. Check `InCombatLockdown()` first and say so in the chat. |
| Own slots for items that can be clicked, dragged and used | ✅ with the game's template | `CreateFrame("ItemButton", nil, holder, "ContainerFrameItemButtonTemplate")` where `holder:SetID(bag)` and `button:SetID(slot)`. The template reads the bag from the parent, and the game's own clicks work without the addon's code touching anything protected. That is how slots for the bank and the reagent bag are built. See `../../wow-combat-and-taint/references/bags-and-bank.md`. |
| Using or selling an item from an own button | ⚠️ only with a secure button | `C_Container.UseContainerItem` may only be called by the game's own code. A button with `SecureActionButtonTemplate`, `type` = `macro` and `macrotext` = `/use <bag> <slot>` does the same as a right-click (sells at a merchant). The button cannot be changed in combat and should not sit inside the game's own windows. |
| Opening the bag from an own button | ⚠️ only with a secure button | Never `ToggleAllBags` or `OpenAllBags` from the addon's code – the game then later blocks disenchant and the like. A secure button with `type` = `click` and `clickbutton` = `MainMenuBarBackpackButton`. A slash command cannot open the bag. See `../../wow-combat-and-taint/references/secure-buttons.md`. |
| Replacing the bank window | ⚠️ invisible, not hidden | Own slots (the row above) for the containers from `C_Bank.FetchPurchasedBankTabIDs`. The game's `BankFrame` is made invisible; if it is hidden the bank closes. Away from the bank what was saved last is shown. |
| Showing the reagent bag in the same window as the other bags | ⚠️ own slots | With a mouse the reagent bag (bag 5) has its own window, and the game's limit `ENDING_BAG_INDEX` must not be changed. Draw its slots with own slots from the game's template. Not tried in the game. |
| Selling many items | ⚠️ at most 12 per click | The merchant's Buyback holds the 12 most recently sold items. Sell at most 12 per click, so that everything can be bought back. |
| Reading what the player wears | ✅ | `GetInventoryItemID("player", slot)` for `INVSLOT_FIRST_EQUIPPED` to `INVSLOT_LAST_EQUIPPED`. Skip `INVSLOT_BODY` (shirt) and `INVSLOT_TABARD`, which rarely belong to a set. A basis for "save what I'm wearing" in own sets. |
| The game's own "Sell All Junk" | ✅ exists | The button `MerchantSellAllJunkButton` in the merchant window (`C_MerchantFrame.IsSellAllJunkEnabled`, `C_MerchantFrame.SellAllJunkItems`) sells all grey items, regardless of the addon's locks or own junk list. It can be reached with a controller. Build an own sell button (the row "Using or selling an item") only if the addon must respect own rules; it then lies outside the game's window and cannot be reached with a controller. |
| Deleting an item | ⚠️ only when the player presses | `C_Container.PickupContainerItem` and then `DeleteCursorItem()` need a hardware event (a click or a key) and delete one item per event. Always ask first. |
| Moving items | ✅ outside combat | `C_Container.PickupContainerItem` twice (pick up, put down). |
| Locking items at the merchant | ✅ | Disable the game's slot (`button:Disable()`) when the merchant is open (`MERCHANT_SHOW`/`MERCHANT_CLOSED`), and `button:SetMotionScriptsWhileDisabled(true)` so that the tooltip still shows. The game's own "Sell All Junk" does not know the locks. |
| Marking items as junk | ✅ | The game's junk coin exists on every slot as `button.JunkIcon`. |
| Noticing that the bags are full at loot | ✅ | The event `UI_ERROR_MESSAGE` with the message `ERR_INV_FULL`. |
| Linking an item into an own field | ✅ | `hooksecurefunc(ChatFrameUtil, "InsertLink", function(text) ... end)` catches Shift-click. |

The player can carry an item on the cursor: `GetCursorInfo()` gives `"item", itemID`, and
`ClearCursor()` puts it back. The event `CURSOR_CHANGED` tells when it changes. That way a
button can receive an item dropped on it (`OnReceiveDrag`).

### Counts and money for all characters [game 2026-11-15, Tidy Pack 1.2.0]

- Save per character in the shared table (`## SavedVariables`, not `PerCharacter`):
  `["Name-Realm"] = { name, realm, class, time, bags = { [itemID] = count }, bank = { … }, money }`.
  The key and data from `UnitName("player")`, `GetNormalizedRealmName()` and
  `UnitClassBase("player")` at `PLAYER_LOGIN`.
- Count the bags (0 to `NumBagSlots + NumReagentBagSlots`) two seconds after
  `BAG_UPDATE_DELAYED` and `PLAYER_MONEY`, when the bank closes and at `PLAYER_LOGOUT`. Do
  not save if the backpack has 0 slots – then the bags are not read, and the old counts
  should stay. The bank is counted from the saved bank.
- Show only characters on the same realm and connected realms (`GetAutoCompleteRealms()`);
  they can send items to each other.
- A choice to turn it off, and "Forget a Character" (with a question) for characters that
  have been deleted – otherwise they stay forever.
- The money's tooltip: `HookScript("OnEnter"/"OnLeave")` on `MoneyFrame.GoldButton`,
  `SilverButton` and `CopperButton`. The game's click (picking up money) works as before.
  The account bank's money: `C_Bank.FetchDepositedMoney(Enum.BankType.Account)`.

## Robustness

A tester rarely plays with the game's error boxes turned on. Do this, so that errors can be
found:

- **Catch errors in the most important function** and print a line in the chat, once:

  ```lua
  local errorReported = false
  local function safeUpdate()
      local ok, problem = pcall(update)
      if not ok then
          if not errorReported then
              errorReported = true
              ns.Print(L["Something went wrong. Please send this line to the author: %s"]:format(tostring(problem)))
          end
          geterrorhandler()(problem) -- the game's ordinary error handling gets it too
      end
  end
  ```

  Use it only around code that otherwise leaves the player with a broken window, not
  around everything.
- **Tell when the game stops the addon.** The box "X has been blocked from an action only
  available to the Blizzard UI" shows only the addon's name. The events
  `ADDON_ACTION_FORBIDDEN` and `ADDON_ACTION_BLOCKED` also give the function's name:

  ```lua
  local reported = {}
  local function onBlocked(blockedAddon, functionName)
      if blockedAddon == addonName and not reported[functionName] then
          reported[functionName] = true
          ns.Print(L["The game stopped %s because of this addon. Please send this line to the author."]
              :format(tostring(functionName)))
      end
  end
  ns.RegisterEvent("ADDON_ACTION_FORBIDDEN", onBlocked)
  ns.RegisterEvent("ADDON_ACTION_BLOCKED", onBlocked)
  ```
- **Nothing may become invisible.** Code that sorts items into groups must have a place for
  what it does not recognize. In Tidy Pack, trade goods of an unusual kind ended up in a
  group that was never laid out, and the slots were hidden – the items were in the bag but
  did not show (found while reviewing 2026-11-14). Do this:
  - The layout first goes through the known groups, and then **all groups that have content
    but were not in the list**, under a heading such as "Other".
  - An unknown type gets its own group the moment it shows up.
  - Try the code with a made-up value that is in no list.
- **Ask the game instead of copying lists.** Numbers for types, classes and professions
  differ between game versions, and a copied list is wrong as soon as the game gets a new
  type. Get the list from the game (e.g. `C_AuctionHouse.GetAuctionItemSubClasses(classID)`
  for subtypes, `C_Item.GetItemSubClassInfo` for names) inside `pcall`, and keep the own
  list only as a fallback and for the order.
- **Work it out before you anchor.** Everything placed from a value worked out in the same
  pass (e.g. the window's height) must be placed after the value has been worked out. Local
  variables at file level have no value before the first run, and exactly the first pass
  after login or `/reload` reveals it. Always try right after `/reload`.
- **Heavy work in the background.** Code that can take time (e.g. lookups in another
  addon's database for a hundred items) is split: work at most a few milliseconds per frame
  (`debugprofilestop()`), and continue the next frame with `C_Timer.After(0, work)`. Update
  the window once when everything is done. Windows should never wait for such work.
- **Do less when events come close together.** Many events (e.g. `BAG_UPDATE`,
  `QUEST_LOG_UPDATE`) come several times in a row. Gather them and do the job once per
  frame, or use the event that comes last (`BAG_UPDATE_DELAYED`).
- **Optional dependencies.** Check that the other addon exists (`C_AddOns.IsAddOnLoaded`)
  and that the function you use exists, and call it with `pcall`. Work without it, and say
  once in the chat what it unlocks.

## Looks

Blizzard does not require addons to follow the game's visual profile – the policy has no
rules about design, and addons that redo the whole interface are allowed. What applies:

- **Content** within the age rating ESRB "T" (Blizzard's policy). CurseForge forbids adult
  content.
- **Other people's images, fonts and sounds** need a license that allows distribution (for
  fonts e.g. the SIL Open Font License) and must be credited.
- **The game's own images and icons**: point to them with a path or file id, as the
  template does with `## IconTexture`. Do not copy Blizzard's image files into the addon,
  and do not let the addon look official from Blizzard.
- **Technical limits**: own frames you design freely. Blizzard's own frames can usually be
  changed, but secure frames are locked in combat, and since Midnight addons may not change
  some parts of some objects at all (e.g. swap a texture) – see
  `wow-midnight-restrictions`.

Good to do, but not required:

- Start from the game's look: Blizzard's frames and fonts (e.g. the template
  `BackdropTemplate` and font objects such as `GameFontNormal`) make the addon feel
  built-in and follow the game's scaling.
- Let the player move, hide and resize what the addon shows, and save the position.
- Readable text, and do not rely only on colors – think of the color-blind.
- Do not cover important parts of the default interface.

## Performance and consideration

Blizzard's policy forbids addons that worsen the servers' performance or disturb other
players. In practice that means:

- React to events instead of asking the game all the time. Unregister events no longer
  needed.
- Use timers with reasonable intervals. If you must use `OnUpdate`, limit how often the
  code actually does something.
- Update the interface only when something has changed.
- Never send automatic messages in public channels, and send addon messages sparingly.
- Create no new tables or frames in code that runs often. Reuse them.

## Libraries

Build without external libraries if possible – it is easier to understand and maintain. If
a library is needed (e.g. Ace3 or LibStub), put it in `Libs/`, list its files first in the
TOC file, check the library's license and write the decision in `AGENTS.md`.

## Categories for `## Category`

Choose the one that fits best, spelled exactly like this:

Action Bars · Auctions · Buffs & Debuffs · Chat · Collections · Combat · Data Broker ·
Development Tools · Dungeons & Raids · Equipment · Expansion Features · Housing ·
Inventory · Libraries · Loot · Map · Media · Minigames · Other · Pet Battles ·
Professions · PvP · Quests · Roleplay · UI Overhaul · Unit Frames · User Interface

The list comes from the page "Addon Categories" on warcraft.wiki.gg, which also has
translations (`## Category-deDE:` and so on).
