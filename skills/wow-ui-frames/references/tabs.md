# Flikar

## Vilken sorts flik?

Spelet har fyra sorters flikar. Välj den som passar fönstret, och fråga användaren om de
har en förebild i spelet.

| Mall | Sitter | Exempel i spelet |
|---|---|---|
| `PanelTabButtonTemplate` | Under fönstret, byter hela fönstrets innehåll | Handlarens Merchant/Buyback, karaktärsfönstret |
| `PanelTopTabButtonTemplate` | Ovanpå, inuti ett fönster | Samlingarnas Items/Sets |
| `TabSystemTemplate` + `TabSystemTopButtonTemplate` | Ovanpå, större och tydligare, med notisprick | Trollboken (retail och Forever) |
| `LargeSideTabButtonTemplate` | Ikoner på sidan | Forevers bank |

Rekommendera `TabSystemTemplate` när användaren vill ha "stora och tydliga" flikar. Den
har inbyggt stöd för lika breda flikar, ljud, tooltips, avstängda flikar och en notisprick.

## TabSystemTemplate

Källa: `Blizzard_SharedXML/Shared/TabSystem/TabSystemTemplates.lua` och `.xml`
(samma i retail 12.1.5 och Forever 1.60.1; Forever har dessutom fyrkantiga ikonflikar).

```lua
-- Tabs.lua – flikarna Bags och Sets ovanpå väskfönstret.
local addonName, ns = ...
local L = ns.L

local TAB_WIDTH = 90 -- alla flikar lika breda

local function createTabs(parent, onSelect)
    local tabSystem = CreateFrame("Frame", nil, parent, "TabSystemTemplate")
    -- Mallens OnLoad skapar knapppoolen med self.tabTemplate, men en ram som skapas i Lua
    -- har inget tabTemplate då. Sätt mallen och skapa poolen själv, direkt efteråt.
    tabSystem.tabTemplate = "TabSystemTopButtonTemplate"
    tabSystem.tabPool = CreateFramePool("BUTTON", tabSystem, tabSystem.tabTemplate)
    tabSystem.minTabWidth, tabSystem.maxTabWidth = TAB_WIDTH, TAB_WIDTH
    tabSystem.spacing = 2
    tabSystem.tabSelectSound = SOUNDKIT.IG_CHARACTER_INFO_TAB

    -- Flikarna hänger ovanpå föräldern: nederkanten 2 enheter in i fönstrets kant.
    tabSystem:SetPoint("BOTTOMLEFT", parent, "TOPLEFT", 62, -2)

    -- Anropas när spelaren klickar. Returnera true om du själv markerar fliken.
    tabSystem:SetTabSelectedCallback(function(tabID)
        onSelect(tabID)
        return true
    end)

    for _, label in ipairs({ L["Bags"], L["Sets"] }) do
        local tabID = tabSystem:AddTab(label)
        local tab = tabSystem:GetTabButton(tabID)
        -- Större text än mallens standard (GameFontNormalSmall), som i trollboken.
        tab.selectedFontObject, tab.unselectedFontObject = GameFontHighlight, GameFontNormal
        -- Den valda fliken är avstängd och visar texten i knappens "disabled"-stil.
        -- Utan den här raden blir den valda flikens text mindre än de andras.
        tab:SetDisabledFontObject(GameFontHighlight)
        tab:UpdateTabWidth()
    end
    tabSystem:SetTabVisuallySelected(1)
    return tabSystem
end
```

### Metoder

| Metod | Gör |
|---|---|
| `tabSystem:AddTab(text)` | Lägger till en flik och returnerar dess nummer (1, 2, …) |
| `tabSystem:GetTabButton(tabID)` | Flikens knapp, för typsnitt, tooltip och egna skript |
| `tabSystem:SetTabSelectedCallback(func)` | `func(tabID, isUserAction)`; returnera `true` för att själv markera fliken |
| `tabSystem:SetTabVisuallySelected(tabID)` | Markerar en flik utan att anropa funktionen ovan |
| `tabSystem:SetTabNotification(tabID, true/false)` | Visar eller döljer spelets notisprick på fliken |
| `tabSystem:SetTabEnabled(tabID, enabled, reason)` | Stänger av en flik, med en förklaring i tooltipen |
| `tabSystem:SetTabShown(tabID, shown)` | Döljer en flik |
| `tab:SetTooltipText(text)` | Tooltip på en flik |

### Bra att veta

- **Notispricken** sitter ovanför fliken när `isTabOnTop` är sant
  (`TabSystemTopButtonTemplate`), annars under. Använd den sparsamt, för något som spelaren
  bör titta på, t.ex. "ett set saknar en sak". Uppdatera den när datan ändras, inte bara
  när fliken öppnas.
- **Den valda fliken är högre** än de andra i spelets mall. Vill användaren att alla
  flikar alltid är lika stora: lika `minTabWidth` och `maxTabWidth` ger samma bredd, och
  höjden följer mallen.
- **Byt flik när man drar något över den**, som spelets egna flikar:
  `tab:HookScript("OnEnter", function() if GetCursorInfo() then visaFliken() end end)`.
- **Öppna alltid på första fliken** om användaren inte vill annat:
  `parent:HookScript("OnHide", function() visaFörstaFliken() end)`.
- **Flikar på spelets eget fönster** (som i Tidy Pack) hänger ovanför fönstrets kant. Lägg
  dem till höger om fönstrets porträtt eller ikon, och kontrollera med en skärmbild att de
  inte täcker titeln.
- **Handkontroll**: flikarna är vanliga knappar. Prova att markören når dem. Ge annars
  samma val i en meny (se `menus.md`) som reserv.
