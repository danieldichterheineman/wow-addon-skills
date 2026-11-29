# Dialogs, tip boxes and the icon picker

## Why not StaticPopup?

`StaticPopupDialogs` and `StaticPopup_Show` are the game's shared dialogs. An addon that
adds its own question there runs its code in boxes the game also uses, and can infect
(taint) the game's own questions – e.g. the one when you delete an item or leave a group.
Then the game can block the button and show "Interface action failed because of an
AddOn".

Instead build an own frame from the game's templates. It looks the same and affects
nothing else.

## An own question

`DefaultPanelFlatTemplate` gives a border, background, title and close button, the same as
the loot window. Source: `Blizzard_SharedXML/Mainline/SharedUIPanelTemplates.xml`.

```lua
-- Dialog.lua – an own dialog, e.g. "Delete the set Fishing?"
local addonName, ns = ...
local L = ns.L

local dialog

local function createDialog()
    dialog = CreateFrame("Frame", addonName .. "Dialog", UIParent, "DefaultPanelFlatTemplate")
    dialog:SetSize(320, 130)
    dialog:SetPoint("TOP", UIParent, "TOP", 0, -135) -- where the game's own questions show
    dialog:SetFrameStrata("DIALOG")
    dialog:SetToplevel(true)
    dialog:EnableMouse(true)                         -- clicks do not pass through the box
    dialog:SetTitle(L["My Addon"])                   -- so that it shows who is asking
    dialog:Hide()
    tinsert(UISpecialFrames, dialog:GetName())       -- Esc closes the box

    dialog.text = dialog:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
    dialog.text:SetPoint("TOPLEFT", 16, -34)
    dialog.text:SetPoint("TOPRIGHT", -16, -34)

    -- Optional: a field for text.
    dialog.input = CreateFrame("EditBox", nil, dialog, "InputBoxTemplate")
    dialog.input:SetSize(220, 22)
    dialog.input:SetPoint("TOP", dialog.text, "BOTTOM", 0, -8)
    dialog.input:SetAutoFocus(false)
    dialog.input:SetMaxLetters(32)

    dialog.accept = CreateFrame("Button", nil, dialog, "UIPanelButtonTemplate")
    dialog.accept:SetSize(100, 22)
    dialog.accept:SetPoint("BOTTOMRIGHT", dialog, "BOTTOM", -4, 12)
    dialog.cancel = CreateFrame("Button", nil, dialog, "UIPanelButtonTemplate")
    dialog.cancel:SetSize(100, 22)
    dialog.cancel:SetPoint("BOTTOMLEFT", dialog, "BOTTOM", 4, 12)
    dialog.cancel:SetText(CANCEL)
    dialog.cancel:SetScript("OnClick", function() dialog:Hide() end)
end

function ns.Ask(text, acceptText, onAccept)
    if not dialog then
        createDialog()
    end
    dialog.text:SetText(text)
    dialog.input:Hide()
    dialog.accept:SetText(acceptText)
    dialog.accept:SetScript("OnClick", function()
        dialog:Hide()
        onAccept()
    end)
    dialog:Show()
end
```

- Create the box the first time it is needed, not when the addon loads.
- A frame in `UISpecialFrames` must have a name, and the name must start with the addon's
  name.
- **Esc**: `UISpecialFrames` is the only way. `RegisterGameMenuEscHandler` puts the addon's
  function in a list the game's protected code reads, and in Tidy Pack it gave the box
  "blocked from an action" when Esc opened the game's menu (2026-11-12, 1.60.1). If Esc is
  to do more than close, e.g. go back one step: do that in the frame's `OnHide`.
- Always ask before something is deleted. Never delete without the player pressing a
  button: `DeleteCursorItem` also needs a hardware event (a click or a key) and deletes
  only one item per event.

## Tip boxes that point at something

The game's yellow tip boxes with an arrow (as in Edit Mode) suit a short first-time guide
for an addon. Use the template, but **not** `HelpTip:Show`: it borrows boxes from a pool
that the game's own code also goes through, e.g. every time the bag is shown, and the
addon's values can then infect the game's code (read in `Blizzard_SharedXML/HelpTip.lua`
2026-11-14, build 1.60.1.70938; see
`../../wow-combat-and-taint/references/taint-patterns.md`).

Create an own frame from the template and do the same four steps as `HelpTip:Show`:

```lua
-- One tip frame of our own, outside the game's shared pool.
local tip

local function showTip(parent, target, text, isLast, onNext)
    if not tip then
        tip = CreateFrame("Frame", nil, UIParent, "HelpTipTemplate")
    end
    tip:Hide()
    tip:Reset() -- the pool does this for the game's own tips
    tip.width = HelpTip.width
    tip:SetWidth(tip.width)
    tip:Init(parent, {
        text = text,
        buttonStyle = isLast and HelpTip.ButtonStyle.GotIt or HelpTip.ButtonStyle.Next,
        targetPoint = HelpTip.Point.BottomEdgeCenter,
        alignment = HelpTip.Alignment.Center,
        onAcknowledgeCallback = onNext, -- runs when the player presses the button
    }, target)
    tip:Show()
end

local function hideTip()
    if tip then
        tip:Hide()
    end
end
```

- `parent` is the window the tip belongs to, `target` what the arrow points at.
  `HelpTip.Point`, `HelpTip.Alignment` and `HelpTip.ButtonStyle` (None, Close, Okay, GotIt,
  Next, Exit) are the game's tables and may be read.
- Do not use the fields `cvar`, `cvarBitfield`, `system` or `autoHideWhenTargetHides` – they
  go through the game's shared system. Remember yourself what the player has seen (in
  saved data), and hide the tip when the window closes
  (`parent:HookScript("OnHide", hideTip)`).
- One box at a time, and point only at things that are visible (`target:IsVisible()`). If
  the target is missing: skip the step.
- `HelpTip:AreHelpTipsEnabled()` says whether the player has the game's tips turned on. It
  is always false with a controller in Forever. With own boxes the addon chooses itself:
  respect the player's choice with a mouse, and feel free to show the guide with a
  controller too – then with button symbols in the text instead of a button
  (`buttonStyle = HelpTip.ButtonStyle.None`).
- Not tried in the game yet. Try: the guide shows, Next goes on, the box disappears when
  the window closes, and afterwards a protected action (e.g. disenchant) works without a
  box about blocking.

## The icon picker

`IconSelectorPopupFrameTemplate` is the game's box for a name and an icon, the same as when
you save an equipment set (`GearManagerPopupFrameMixin`). A name field at the top, the
selected icon to the right, all icons in a grid, Okay and Cancel at the bottom. Sources:
`Blizzard_SharedXML/Mainline/SharedUIPanelTemplates.xml` and `.lua`,
`Blizzard_FrameXMLBase/IconDataProvider.lua`.

The template calls `OnShow`, `OnHide`, `Update` and `OkayButton_OnClick` on the frame. Set
them on the own frame and call the template's version where needed.

```lua
local popup

local function createPopup()
    popup = CreateFrame("Frame", addonName .. "IconPopup", UIParent, "IconSelectorPopupFrameTemplate")
    popup:Hide()
    popup:ClearAllPoints()
    popup:SetPoint("TOP", UIParent, "TOP", 0, -100)
    popup:SetFrameStrata("DIALOG")
    popup:SetToplevel(true)
    popup:EnableMouse(true)
    popup.BorderBox.EditBoxHeaderText:SetText(L["Name:"])
    popup.BorderBox.IconSelectorEditBox:SetMaxLetters(32)

    function popup:OnShow()
        IconSelectorPopupFrameTemplateMixin.OnShow(self)
        self.BorderBox.IconSelectorEditBox:SetFocus()
        PlaySound(SOUNDKIT.IG_CHARACTER_INFO_OPEN)
        -- All icons, with the own equipment's icons first.
        self.iconDataProvider = CreateAndInitFromMixin(IconDataProviderMixin, IconDataProviderExtraType.Equipment)
        self:SetIconFilter(IconSelectorPopupFrameIconFilterTypes.All)
        self:Update()
        self.BorderBox.IconSelectorEditBox:OnTextChanged()
        local area = self.BorderBox.SelectedIconArea
        self.IconSelector:SetSelectedCallback(function(_, icon)
            area.SelectedIconButton:SetIconTexture(icon)
            area.SelectedIconText.SelectedIconDescription:SetText(ICON_SELECTION_CLICK)
            area.SelectedIconText.SelectedIconDescription:SetFontObject(GameFontHighlightSmall)
        end)
    end

    function popup:OnHide()
        IconSelectorPopupFrameTemplateMixin.OnHide(self)
        if self.iconDataProvider then
            self.iconDataProvider:Release() -- the list of icons is big
            self.iconDataProvider = nil
        end
    end

    function popup:Update()
        local box = self.BorderBox
        box.IconSelectorEditBox:SetText(self.startName or "")
        box.IconSelectorEditBox:HighlightText()
        local index = self.startIcon and self:GetIndexOfIcon(self.startIcon) or 1
        self.IconSelector:SetSelectedIndex(index)
        box.SelectedIconArea.SelectedIconButton:SetIconTexture(self.startIcon or self:GetIconByIndex(1))
        self.IconSelector:SetSelectionsDataProvider(GenerateClosure(self.GetIconByIndex, self),
            GenerateClosure(self.GetNumIcons, self))
        self.IconSelector:ScrollToSelectedIndex()
        self:SetSelectedIconText()
    end

    function popup:OkayButton_OnClick()
        local box = self.BorderBox
        local ok, problem = self.onAccept(box.IconSelectorEditBox:GetText(),
            box.SelectedIconArea.SelectedIconButton:GetIconTexture())
        if not ok then
            -- Like the game's own box: the error in the middle of the screen, and the box stays.
            UIErrorsFrame:AddMessage(problem or "", 1.0, 0.1, 0.1, 1.0)
            return
        end
        IconSelectorPopupFrameTemplateMixin.OkayButton_OnClick(self)
    end
end

-- onAccept(name, icon) returns true, or false and an explanation ("Name is taken.").
function ns.AskNameAndIcon(name, icon, onAccept)
    if not popup then
        createPopup()
    end
    popup:Hide()
    popup.startName, popup.startIcon, popup.onAccept = name, icon, onAccept
    popup:Show()
end
```

- `IconDataProviderExtraType`: `None`, `Spellbook`, `Equipment` or `Transmog` – which icons
  are shown first.
- `IconSelectorPopupFrameIconFilterTypes`: `All`, `Spell` or `Item`.
- With a controller in Forever: call `popup:GiveGamepadFocus()` after `Show()`, and the
  cursor lands in the box. Check first that the method exists.
- Save the icon as a file id (the number `GetIconTexture()` returns).
