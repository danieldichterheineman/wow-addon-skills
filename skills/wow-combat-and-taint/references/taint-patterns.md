# Patterns that make the game block an addon

Every pattern has: what happens, why (with the place in Blizzard's code), what to do
instead, and how certain the information is – **[game]** = seen in the game, **[source]** =
read in `Gethe/wow-ui-source`, branch `forever`, build 1.60.1.70938, but not tried. Line
numbers apply to that build. The same files exist in retail (branch `live`) unless stated
otherwise.

`check-addon.mjs` warns about patterns 1–4 and 6–8.

## 1. Opening the bag from the addon's code [game]

**Happens:** after the addon has opened the bag (`OpenAllBags`, `ToggleAllBags`,
`OpenBag`, `ToggleBag`, `OpenBackpack`, `ToggleBackpack`) the game shows "blocked from an
action" when the player disenchants an item or uses an item on another. Ordinary clicks
work, so the error does not show in a quick test. Found in Tidy Pack 2026-11-12 (1.60.1).

**Why:** the game builds the bag's slots when it opens
(`ContainerFrame_GenerateFrame` → `frame:SetBagID`, `frame:UpdateItemSlots`,
`Blizzard_UIPanels_Game/Mainline/ContainerFrame.lua:1295`). If that runs in the addon's
name, the slots and their values become the addon's. The click reads them
(`C_Container.UseContainerItem(self:GetBagID(), self:GetID(), …)`, line 1611), and when
the action needs secure code – such as a spell waiting for a target – it is stopped.

**Do this:**
- An own button opens the bag by clicking the game's own backpack button – see
  `secure-buttons.md`.
- A slash command, the addon menu by the minimap and a key binding always run the addon's
  code. They cannot open the bag without taint. Let them do something else: open the
  addon's page, switch tab if the bag is already open, or print a line about how the bag
  is opened.
- At the banker and the merchant the game opens the bag itself.
- **Closing** the bag from the addon's code is harmless (`CloseAllBags`, `frame:Hide()`).

**Test in the game:** `/reload`, open the bag the addon's way, disenchant an item and use
an item on another (e.g. a sharpening stone on a weapon). No box should come.

The same risk applies to other windows whose buttons do protected things (the spellbook,
action bars). Read the window's code before the addon opens it for the player.

## 2. StaticPopup [source, and well known among addon developers]

**Happens:** the game's own questions (delete an item, leave the group) are blocked with
"Interface action failed because of an AddOn".

**Why:** `StaticPopupDialogs` and the boxes `StaticPopup_Show` shows are shared by the
whole game. An addon that puts its question there writes into the game's table and runs its
code in the game's boxes.

**Do this:** an own frame from `DefaultPanelFlatTemplate` with `UIPanelButtonTemplate`
(`../../wow-ui-frames/references/dialogs.md`). It looks the same.

## 3. HelpTip:Show [source]

**Happens (expected):** the same kind of infection as StaticPopup, in the game's tip boxes.

**Why:** `HelpTip:Show` takes a frame from a shared pool (`HelpTip.framePool`,
`Blizzard_SharedXML/HelpTip.lua:150`) and fills it with the addon's table (`frame.info`,
with the addon's functions for `onAcknowledgeCallback`). The game's own code then goes
through all active tips in the pool – e.g. every time the bag is shown (`HelpTip:Hide` in
`ContainerFrame_OnShow`, `ContainerFrame.lua:834`) – and then reads the addon's values.

**Do this:** create own frames from the template `HelpTipTemplate`, outside the pool
(`../../wow-ui-frames/references/dialogs.md`, the section Tip boxes). The template's code
copes with a frame that does not belong to the pool: `HelpTip:Release` calls the pool with
`canFailToFindObject = true` (line 343).

The game's tips are also turned off with a controller in Forever and when the player has
turned them off (`HelpTip:AreHelpTipsEnabled`).

## 4. RegisterGameMenuEscHandler [game]

**Happens:** the box "blocked from an action" when Esc opens the game's menu. Found in Tidy
Pack 2026-11-12 (1.60.1).

**Why:** the function puts the addon's function in the game's list of Esc handlers
(`Blizzard_UIParentPanelManager`). The game's protected code goes through the list when Esc
is pressed, reads the addon's value and may then no longer open the menu.

**Do this:** `tinsert(UISpecialFrames, "<AddonName>Window")`. The game closes such frames
through `securecall("CloseSpecialWindows")`, which keeps the addon's mark away from the rest
of the run. If Esc needs to do something other than close (e.g. go back a step): let the
frame's `OnHide` do it.

## 5. Hiding a window whose OnHide does something [source]

**Happens:** the bank closes as soon as the addon hides the bank window.

**Why:** `BankFrameBaseMixin:OnHide` (`Mainline/BankFrameTemplates.lua:104`) runs
`CloseAllBags(self)` and `C_Bank.CloseBankFrame()`.

**Do this:** make the window invisible and small instead (`BankFrame:SetAlpha(0)`,
`BankFrame:SetScale(0.01)`), and restore it when the addon's view closes. `SetAlpha` and
`SetScale` are ordinary methods and infect nothing. Always read `OnShow` and `OnHide` for a
window before the addon shows or hides it. See `bags-and-bank.md`.

## 6. Writing into the game's tables and frames [source, and well known]

**Happens:** one of the game's functions is blocked much later, seemingly unrelated.

**Why:** a field the addon sets on one of the game's frames, or a value it puts in one of
the game's tables, carries the addon's mark. When the game's code reads it the run is
infected. Worst are values the game's code reads often: constants (`ENDING_BAG_INDEX`,
`NUM_BAG_FRAMES`), `UIPanelWindows`, and fields the game itself uses (`bagID`, `Items`).

**Do this:**
- Own data about the game's frames in an own table:
  `local data = setmetatable({}, { __mode = "k" })`, with the frame as the key.
- Own textures and texts on the game's frames are fine (`button:CreateTexture()`), as long
  as they are kept in the own table and not as fields on the frame.
- `SetScript` on one of the game's frames replaces the game's code. Use `HookScript`.
- Do not call the template's own methods that write fields (`SetMatchesSearch`,
  `SetItemButtonTexture`, `UpdateQuestItem` …) on **the game's** slots. They write fields
  (`self.matchesSearch`) that the game's code reads later. The game sets its slots' state
  itself – the search for example through the game's search box
  (`C_Container.SetItemSearch` → `UpdateSearchResults`). Call them only on own slots (see
  `bags-and-bank.md`), and check whose slot it is, e.g.
  `button:GetParent() ~= gameFrame`.
- Never overwrite a function. Use `hooksecurefunc`.
- Tables meant for addons are fine: `SlashCmdList`, `UISpecialFrames`.

## 7. Secure frames in the wrong place or at the wrong moment [source]

See `secure-buttons.md`: attributes that are not restored, secure buttons on a page in the
game's options, and frames that become protected because a secure button sits in them.

## 8. Controller in WoW Forever [source; partly game]

- **Do not disable a slot the cursor can stand on.** The cursor listens to whether the slot
  is off or on (`TrackButtonEnabledState` in `Blizzard_GamepadSmartNavigation`) and then
  rebuilds the button hints in the addon's name. Afterwards Use and Sell can be blocked.
  Block the cursor's click instead: `SmartNavigation_MarkFrameBlockingSmartNavClick(button)`,
  and release with `SmartNavigation_ResetData(button)`.
- **No own button bindings on the controller.** The game's button system
  (`InputBindingManager`) is shared.
- **The cursor's functions only outside combat.** `SmartNavigation:SetUseGridNavigation`,
  `SetTargetButtonForFrame`, `RefreshButtonGroups` and
  `GamepadMode.FrameControlsManager:FrameShown`/`FrameHidden`/`HandlePopupShown`/`HandlePopupHide`
  are wrapped with `SecureHelper:WrapFunction`
  (`Blizzard_GamepadSmartNavigation/SecureHelper.lua`), which lets addons through when
  `C_RestrictedActions.IsAddOnRestrictionActive(Enum.AddOnRestrictionType.Combat)` is false.
  In combat: wait for `ADDON_RESTRICTION_STATE_CHANGED` or `PLAYER_REGEN_ENABLED`. During
  the event itself the game still answers that no block applies – check one frame later.
- **The rest about the cursor** – own fields on buttons, jumps for the D-pad, menus, LB/RB
  and `GetBagID` – is in `gamepad-cursor.md` (Tidy Pack 1.3.0, 2026-11-28).

## 9. Calls that need a click from the player

The game's documentation marks functions with `HasRestrictions = true` (needs e.g. a
hardware event – a click or a key) and `IsProtectedFunction = true`.
`check-game.mjs --list` shows which of the addon's calls are marked. Known ones:

| Function | Requirement |
|---|---|
| `DeleteCursorItem` | A click or a key, one item per event |
| `C_Bank.PurchaseBankTab` | `HasRestrictions` – called in a button's `OnClick` |
| `C_Container.UseContainerItem` | Only the game's own code, or the game's own template for slots (see `bags-and-bank.md`) |
| `C_Item.EquipItemByName` | Not protected, but the game changes no equipment in combat |

## Checklist when reviewing

- [ ] Does the addon open one of the game's windows from its own code?
- [ ] Are `StaticPopup`, `HelpTip:Show` or `RegisterGameMenuEscHandler` used?
- [ ] Are fields set on the game's frames, or the game's tables and constants changed?
- [ ] Is one of the game's windows hidden – and what does its `OnHide` do?
- [ ] Does every secure button have its attributes right even after a click in combat?
- [ ] Does any secure button sit in a window the game shows and moves?
- [ ] Is there a test on the test list that does a protected action after `/reload`?
- [ ] Are the game's functions the solution relies on in `.wow-check/watch.txt`?
