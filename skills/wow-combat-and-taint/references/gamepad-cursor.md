# The controller cursor (SmartNavigation) in WoW Forever

With a controller a cursor moves between the buttons in the game's windows
(`Blizzard_GamepadSmartNavigation`). The cursor's code runs all the time and reads the
buttons it stands on. So everything the addon writes on those buttons, and everything the
addon does with them, can end up in the game's code in the addon's name. The lessons come
from Tidy Pack 1.3.0 (released 2026-11-28) and Forever's code in build 1.60.1.71139. The
marking is as in the rest of the skill: **[game]** = seen in the game, **[source]** = read
in the code, not tried.

Applies only to WoW Forever: the cursor and `InputUtil.IsGamepadUIEnabled` are missing in
retail 12.1.5.

## Rules

1. **No own fields for the cursor or the button hints** on buttons the cursor reaches
   (`buttonContext`, `isBag` and the like). With them the game blocked
   `SetPreferredGamepadInteractTarget` [game, `Logs/taint.log` 2026-11-28].
2. **Values are set only with the game's own functions for addons**, and only outside
   combat: `SmartNavigation_AddJumpNavigationOverride`, `SmartNavigation_MarkFrameIgnored`,
   `SmartNavigation_MarkFrameBlockingSmartNavClick`, `SmartNavigation_ResetData`,
   `SmartNavigation:SetUseGridNavigation`, `SetTargetButtonForFrame`. They save the value
   with `SecureHelper:SetSecureValue`, like the game's own. The game's comment in
   `Blizzard_GamepadSmartNavigation/Utility.lua` (line 14): the values "may be set without
   causing taint (only while out of combat)" [source]. Check
   `C_RestrictedActions.IsAddOnRestrictionActive(Enum.AddOnRestrictionType.Combat)` before
   every call, and otherwise wait for `ADDON_RESTRICTION_STATE_CHANGED` or
   `PLAYER_REGEN_ENABLED`.
3. **Jumps are given with buttons, never with functions.**
   `SmartNavigation_AddJumpNavigationOverride(button, direction, overrideButton)` takes a
   button or a function as `overrideButton`. A function is run by the cursor's code, that
   is in the addon's name [source]. Work out the neighbours yourself after every layout and
   send only what changed (see D-pad in rows in `../../wow-ui-frames/references/tabs.md`).
4. **Never disable or enable the button under the cursor** (`SetEnabled`, `Enable`,
   `Disable`). The cursor listens to `OnEnable`/`OnDisable` on that button
   (`SmartNavigationMixin:TrackButtonEnabledState`, `SmartNavigation.lua` line 721) and then
   runs the game's code in the addon's name [source]. Block a click with
   `SmartNavigation_MarkFrameBlockingSmartNavClick` instead. The game's tabs disable the
   selected tab – see tabs under the cursor in `../../wow-ui-frames/references/tabs.md`.
5. **Wait one frame after `SelectButton`.** Hook it with
   `hooksecurefunc(SmartNavigation, "SelectButton", …)` and make the change in
   `C_Timer.After(0, …)`, so that the game's own work for the cursor is done first
   [source; Tidy Pack 1.3.0].
6. **Open no menu and none of the game's windows with a controller** from the addon's code.
   The game hooks the cursor into a new window with functions that only its own code may
   call. A menu Tidy Pack opened was blocked when it closed (`Menu.lua`) [game, `taint.log`
   2026-11-28]; the options do the same when they open (`SettingsPanelMixin:OnShow`)
   [source]. Instead write in the chat or the tooltip where the thing is ("Esc → Options →
   AddOns → <Addon>"), with the game's own words for the buttons.
7. **Hide frames that should not get the cursor** with
   `SmartNavigation_MarkFrameIgnored(frame)`. A frame with `OnMouseUp` counts as a button:
   the headings' hover frames in Tidy Pack took the cursor before the items [game
   2026-11-28]. A frame for dragging with the mouse needs only `RegisterForDrag` and no
   `OnMouseUp`, and then it does not count.

## LB and RB in the bag window

The game's bag window binds LB/RB to `Gamepad_SetCursorToBag`
(`Blizzard_UIPanels_Game/Mainline/ContainerFrame.lua`, line 3356; the bindings in
`ContainerFrameCombinedBagsMixin:SetupGamepad`). The function reads `GetBagID()` on the
button under the cursor, adds or subtracts 1 and selects the game's bag button for that
bag in `GamepadBagBar`.

- **Own `ItemButton`s need `button.GetBagID = nil`** if they do not belong to a bag (e.g. a
  saved bank that is only shown). The type `ItemButton` has the method, but it returns
  `nil`, and the game's code stopped with "attempt to perform arithmetic on a nil value"
  [game, 2026-11-28]. Without the method the game's function returns at once (line 3358)
  [source].
- **LB/RB cannot be turned off.** The bindings are the game's, and own bindings on the
  controller may not be added. If the addon hides the bag buttons: move the cursor back one
  frame later (from `SelectButton`, see rule 5) to the button it came from. For one frame
  the cursor stands on the hidden button and highlights the bag's items – a blink that
  cannot be avoided. The user saw the blink and accepted it [game 2026-11-28].
- **Never let the cursor stay on a hidden button.** Then the D-pad stops working until the
  window is closed [game 2026-11-28]. Move it to the nearest visible button after every
  layout.

## The cursor's look in a changed window

- The arrow is `SmartNavigation.Pointer`. `SetAlpha(0)` hides it in a window where the
  game's own glow is enough; check `pointer:IsProtected() and InCombatLockdown()` first.
  The game's glow (yellow tabs, a border around the button) should stay – an own yellow
  border turned off the glow so that the tabs did not light up [game 2026-11-28].
- The glow around the whole window (`FrameGlow`) and the search box's button image
  (`SearchBoxIcon`): see `../../wow-new-addon/references/building-blocks.md`, the section
  Controller.

## Checklist

- [ ] No own fields on buttons the cursor reaches.
- [ ] Every `SmartNavigation_*` call waits for the end of combat.
- [ ] Jumps with buttons, not functions.
- [ ] No `SetEnabled`/`Enable`/`Disable` on a button the cursor can stand on.
- [ ] No menu and none of the game's windows is opened with a controller.
- [ ] Own `ItemButton`s without a bag have `GetBagID = nil`; try LB/RB on them.
- [ ] Test: `/console taintLog 1`, move around, switch tabs, Use, Sell, disenchant,
  `/reload` – no lines about the addon in `Logs/taint.log`.
