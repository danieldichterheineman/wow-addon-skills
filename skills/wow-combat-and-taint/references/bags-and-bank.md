# Bags, bank and the reagent bag from the inside

What is needed to build on the game's bags and bank without being blocked. Read in
`Gethe/wow-ui-source`, branch `forever`, build 1.60.1.70938 (November 2026). The files are
in `Blizzard_UIPanels_Game/` unless stated otherwise, and line numbers apply to that build.
**[game]** = seen in the game, **[source]** = read but not tried.

After a patch: add the files you build on to the addon's `.wow-check/watch.txt`, and
`check-game.mjs` shows whether any of this has changed.

## The bags' numbers

| Bag | Number |
|---|---|
| The backpack | 0 (`Enum.BagIndex.Backpack`) |
| Bag slots 1–4 | 1–4 |
| The reagent bag | 5 (`Enum.BagIndex.ReagentBag`) |
| The bank's tabs (character) | 6–14 (`Enum.BagIndex.CharacterBankTab_1` … `_9`) |
| The keyring | `KEYRING_CONTAINER` (only when `C_ActionBar.ShouldShowKeyring()`) |

The game's own limits are set when `Mainline/ContainerFrame.lua` loads (lines 1–19):
`NUM_BAG_FRAMES` (4), `NUM_TOTAL_BAG_FRAMES` (4 + the reagent bag), `STARTING_BAG_INDEX`
(0) and `ENDING_BAG_INDEX`. The last is `NUM_BAG_FRAMES` with a mouse and
`NUM_TOTAL_BAG_FRAMES` with a controller (`InputUtil.IsGamepadUIEnabled()` when the file
loads; with a controller and `showKeyring` the numbers start at the keyring). **Never
change them** – they are the game's variables, and the game's code reads them in every
click.

## How the bag is opened

- The backpack button: `BaseBagSlotButtonMixin:BagSlotOnClick` → `ToggleBag(0)` →
  `ToggleBackpack_Combined` (with "Combined Bags"): opens or closes
  `ContainerFrameCombinedBags`. The reagent bag is not opened.
- "Open all bags" (the binding `OPENALLBAGS`, the key B): `ToggleAllBags`. With a mouse it
  also opens the reagent bag's window. With a controller it opens only the combined bag
  (line 2173).
- The banker: `BankFrameBaseMixin:OnShow` runs `OpenAllBags(self)`.
- From the addon's code: **never** – see pattern 1 in `taint-patterns.md`. Use a secure
  button (`secure-buttons.md`).

The game builds the bag's slots in `ContainerFrame_GenerateFrame` (line 1295) every time
it opens, and lays them out in `UpdateFrameSize`, `UpdateItemLayout` and `UpdateItems`.
Those are the three an addon hooks with `hooksecurefunc` to rearrange the slots
(`../../wow-new-addon/references/building-blocks.md`, Changing the game's own window).

## Own slots that can be clicked, dragged and used [game 2026-11-15, Tidy Pack's Bank tab]

The game's template for slots reads by itself where the item is:

```lua
-- ContainerFrameItemButtonMixin:GetBagID (ContainerFrame.lua:1845)
return self.bagID or self:GetParent():GetID();
```

So the bag's number comes from the parent's `SetID`, and the slot from the button's own. A
slot created this way has the game's own clicks – right-click, drag, Shift-click, splitting
stacks – without the addon's code touching `C_Container.UseContainerItem`:

```lua
-- One invisible holder per bag; the game's template reads the bag from its ID.
local holders = {}
local function holderFor(bagID, parent)
    local holder = holders[bagID]
    if not holder then
        holder = CreateFrame("Frame", nil, parent)
        holder:SetAllPoints()
        holder:SetID(bagID)
        holders[bagID] = holder
    end
    return holder
end

local function createItemButton(bagID, slot, parent)
    local button = CreateFrame("ItemButton", nil, holderFor(bagID, parent), "ContainerFrameItemButtonTemplate")
    button:SetID(slot)
    return button
end
```

- Do **not** set `button.bagID` and do not call `button:SetBagID` – let the template read
  the parent. (`SetBagID` sets the attribute `bagid` precisely so that the number does not
  infect the clicks; a slot without it reads the parent's ID.)
- Fill the slot with the same steps as the game (`ContainerFrameMixin:UpdateItems`):
  `button:SetHasItem(texture)`, `button:SetItemButtonTexture(texture)`,
  `button:SyncAppearanceWithHasItem()`,
  `SetItemButtonQuality(button, quality, link, false, isBound)`,
  `SetItemButtonCount(button, count)`, `SetItemButtonDesaturated(button, isLocked)`,
  `button:UpdateQuestItem(…)`, `button:UpdateJunkItem(quality, noValue)`,
  `button:UpdateCooldown(texture)`, `button:SetReadable(…)`, `button:SetMatchesSearch(…)`.
  Data: `C_Container.GetContainerItemInfo(bagID, slot)` and
  `C_Container.GetContainerItemQuestInfo(bagID, slot)`.
- The slots are created once and reused. Create them outside combat.
- **Hide the shop marking at once** [game 2026-11-15]: the template's
  `BattlepayItemTexture` (`Interface\Store\store-item-highlight`, a blue border) shows from
  the start. The game hides it only in `UpdateNewItem` or when the mouse pointer has been
  over the slot. If the addon does not call `UpdateNewItem`, every slot got a blue border
  the first time. Run `button.BattlepayItemTexture:Hide()` and
  `button.NewItemTexture:Hide()` when the slot is created (it is the addon's own slot).
- The technique is used by the addon Baganator and in Tidy Pack's Bank tab (tried in the
  game 2026-11-15).
- Slots that should only **show** an item (e.g. the bank's content when you are not
  there): the type `ItemButton` without a template, with `SetItemButtonTexture`,
  `SetItemButtonCount`, `SetItemButtonQuality` and a tooltip through
  `GameTooltip:SetHyperlink(link)`.

## The bank (WoW Forever) [source, parts tried in the game 2026-11-15]

- Events: `BANKFRAME_OPENED`, `BANKFRAME_CLOSED`, `PLAYERBANKSLOTS_CHANGED`,
  `BANK_TABS_CHANGED`, `BAG_CONTAINER_UPDATE`.
- Bought tabs: `C_Bank.FetchPurchasedBankTabIDs(Enum.BankType.Character)` gives the
  containers' numbers (6–14). `Enum.BankType.Account` exists too (the account-wide bank).
- **Never hide `BankFrame`.** `BankFrameBaseMixin:OnHide`
  (`Mainline/BankFrameTemplates.lua:104`) closes the bank. Make it invisible:
  `BankFrame:SetAlpha(0)` and `BankFrame:SetScale(0.01)`, and restore it (`SetAlpha(1)`,
  the saved scale) when the addon's view is not shown. The window still takes a place
  among the game's panels to the left.
- **Make it invisible in the same frame as it is shown** [game 2026-11-15]:
  `BankFrame:HookScript("OnShow", …)` and `HookScript("OnHide", …)`. Waiting until the
  addon's view had been drawn (one frame later) made the old window flash. Keep a safety
  net: if something goes wrong when the view is drawn, or it has not been drawn within a
  second, the game's window is shown again. Switch view at once at `BANKFRAME_OPENED` and
  once more one frame later (the game may close and open the bags in between), without a
  fade.
- **The game shrinks the bags at the bank** [game 2026-11-15]: `GetContainerScale` (local
  in `ContainerFrame.lua`) works out `leftLimit = BankFrame:GetRight() - 25` when
  `BankFrame` is shown, and lowers the scale (down to 0.75) until the bags do not reach
  over it. That happens only when the game places the bags, so they got smaller when the
  bank opened them and not when they were already open. With an invisible bank window:
  after `UpdateContainerFrameAnchors` (`hooksecurefunc`) and when the window becomes
  invisible, work out the scale without the bank – the highest scale ≤ 1 where
  `frame:GetHeight(true) <= (GetScreenHeight() - CONTAINER_OFFSET_Y) / scale` – and set
  it, with the point's offset times `old / new`. Watch `GetContainerScale` in
  `.wow-check/watch.txt`.
- **The bank's slots** [game 2026-11-15]: tab 1 is the bank itself (48 slots in the game),
  tabs 2 to `C_Bank.FetchMaxNumBankTabs(type)` are places for bank bags, bought one at a
  time. `C_Bank.FetchPurchasedBankTabData(type)` includes bought places without a bag (0
  slots). The tab's number = `tab.ID - Enum.BagIndex.CharacterBankTab_1 + 1`. The game's
  name and icon are placeholders ("Tab 1" and a question mark) – show "Bank" and the bag's
  name. The bag itself is in `Enum.BagIndex.Characterbanktab` at the slot = the tab number:
  `ItemLocation:CreateFromBagAndSlot`, `C_Container.PickupContainerItem` to take or swap a
  bag and `GameTooltip:SetBagItem` for the tooltip (like the game's
  `BankItemButtonBagMixin`). The next place costs
  `C_Bank.FetchNextPurchasableBankTabData(type).tabCost` (copper).
- Close the bank with `C_Bank.CloseBankFrame()`.
- **Right-click in the bag at the banker**: the game's click sends along which bank is
  shown, `C_Container.UseContainerItem(bag, slot, nil, BankFrame:GetActiveBankType(), false)`
  (`ContainerFrame.lua:1611`). `GetActiveBankType` is `nil` when the bank's panel is not
  shown. The bank's own slots call `C_Container.UseContainerItem(tab, slot)` (line 454).
  Where a right-click sends an item when the bank window is invisible but open must be
  tried in the game.
- Buying a bank tab: `C_Bank.PurchaseBankTab` has `HasRestrictions = true` – call it in a
  click from the player.
- Away from the bank the content cannot be read. Save it while the bank is open, per
  character (`SavedVariablesPerCharacter`), and show it with slots that only show.

## The reagent bag together with the others [source – not built]

With a mouse the game shows the reagent bag (bag 5) in its own window. The reason is
`ENDING_BAG_INDEX`, which is set when the game's file loads and must not be changed.

**It can still be shown in the same window**, with the same technique as the bank's slots:

1. Draw the reagent bag's slots with own slots from `ContainerFrameItemButtonTemplate`, on a
   parent with `SetID(Enum.BagIndex.ReagentBag)`. Number of slots:
   `C_Container.GetContainerNumSlots(5)` (0 when no reagent bag is equipped).
2. The game's own window for the reagent bag is opened by "open all bags". Move it out of
   sight (or make it invisible like the bank window) instead of hiding it, and never open
   it from the addon's code.
3. The addon's own button opens only the combined bag (see above). The reagent bag's slots
   still work, since they are the addon's own.
4. With a controller the reagent bag is already in the combined bag – do nothing then.

Must be tried in the game with `/console taintLog 1`: clicking, dragging and using a reagent
from the own slots, and that the game's window does not show up.

The other way – moving the game's own slots out of the reagent bag's window – works only
while that window is open, and touches the game's frames more. Choose own slots.

## What can and cannot be done

| Wish | Possible? |
|---|---|
| Sort and group what shows in the game's bag | ✅ move the game's slots after the game's layout |
| Own slots for the bank and the reagent bag | ✅ the game's template on a parent with the bag's number |
| Open the bag from an own button | ✅ a secure button that clicks the game's backpack button |
| Open the bag from a slash command or an own key | ⛔ gives taint – do something else |
| Change how many bags the game's window shows | ⛔ the game's constants must not be changed |
| Hide the bank window | ⛔ closes the bank – make it invisible |
| Show the bank's content away from the bank | ⚠️ only what was saved last |
| Buy a bank place or swap a bag in the bank from own buttons | ⚠️ `C_Bank.PurchaseBankTab` in a click; otherwise the game's window |
