# Frågerutor och ikonväljaren

## Varför inte StaticPopup?

`StaticPopupDialogs` och `StaticPopup_Show` är spelets delade frågerutor. Ett addon som
lägger in en egen fråga där kör sin kod i rutor som spelet också använder, och kan smitta
(taint) spelets egna frågor – t.ex. den när man raderar en sak eller lämnar en grupp. Då
kan spelet blockera knappen och visa "Interface action failed because of an AddOn".

Bygg i stället en egen ram av spelets mallar. Den ser likadan ut och påverkar inget annat.

## En egen fråga

`DefaultPanelFlatTemplate` ger ram, bakgrund, rubrik och stängknapp, samma som
lootfönstret. Källa: `Blizzard_SharedXML/Mainline/SharedUIPanelTemplates.xml`.

```lua
-- Dialog.lua – en egen frågeruta, t.ex. "Delete the set Fishing?"
local addonName, ns = ...
local L = ns.L

local dialog

local function createDialog()
    dialog = CreateFrame("Frame", addonName .. "Dialog", UIParent, "DefaultPanelFlatTemplate")
    dialog:SetSize(320, 130)
    dialog:SetPoint("TOP", UIParent, "TOP", 0, -135) -- där spelets egna frågor syns
    dialog:SetFrameStrata("DIALOG")
    dialog:SetToplevel(true)
    dialog:EnableMouse(true)                         -- klick går inte igenom rutan
    dialog:SetTitle(L["My Addon"])                   -- så att det syns vem som frågar
    dialog:Hide()
    tinsert(UISpecialFrames, dialog:GetName())       -- Esc stänger rutan

    dialog.text = dialog:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
    dialog.text:SetPoint("TOPLEFT", 16, -34)
    dialog.text:SetPoint("TOPRIGHT", -16, -34)

    -- Valfritt: ett fält för text.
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

- Skapa rutan första gången den behövs, inte när addonet laddas.
- En ram i `UISpecialFrames` måste ha ett namn, och namnet ska börja med addonets namn.
- Fråga alltid innan något raderas. Radera aldrig utan att spelaren trycker på en knapp:
  `DeleteCursorItem` kräver dessutom en hårdvaruhändelse (ett klick eller en tangent) och
  raderar bara en sak per händelse.

## Ikonväljaren

`IconSelectorPopupFrameTemplate` är spelets ruta för namn och ikon, samma som när man
sparar ett utrustningsset (`GearManagerPopupFrameMixin`). Namnfält överst, vald ikon till
höger, alla ikoner i ett rutnät, Okay och Cancel längst ned. Källor:
`Blizzard_SharedXML/Mainline/SharedUIPanelTemplates.xml` och `.lua`,
`Blizzard_FrameXMLBase/IconDataProvider.lua`.

Mallen anropar `OnShow`, `OnHide`, `Update` och `OkayButton_OnClick` på ramen. Sätt dem
på den egna ramen och anropa mallens version där det behövs.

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
        -- Alla ikoner, med den egna utrustningens ikoner först.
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
            self.iconDataProvider:Release() -- listan med ikoner är stor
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
            -- Som spelets egen ruta: felet mitt på skärmen, och rutan står kvar.
            UIErrorsFrame:AddMessage(problem or "", 1.0, 0.1, 0.1, 1.0)
            return
        end
        IconSelectorPopupFrameTemplateMixin.OkayButton_OnClick(self)
    end
end

-- onAccept(name, icon) returnerar true, eller false och en förklaring ("Name is taken.").
function ns.AskNameAndIcon(name, icon, onAccept)
    if not popup then
        createPopup()
    end
    popup:Hide()
    popup.startName, popup.startIcon, popup.onAccept = name, icon, onAccept
    popup:Show()
end
```

- `IconDataProviderExtraType`: `None`, `Spellbook`, `Equipment` eller `Transmog` – vilka
  ikoner som visas först.
- `IconSelectorPopupFrameIconFilterTypes`: `All`, `Spell` eller `Item`.
- Med handkontroll i Forever: anropa `popup:GiveGamepadFocus()` efter `Show()`, så hamnar
  markören i rutan. Kontrollera först att metoden finns.
- Spara ikonen som fil-id (talet `GetIconTexture()` returnerar).
