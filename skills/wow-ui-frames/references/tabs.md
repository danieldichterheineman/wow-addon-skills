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
- **Handkontroll**: flikarna är vanliga knappar. Prova att markören når dem. Se nästa
  avsnitt.

## Handkontroll: flikar och D-pad (WoW Forever)

Från Tidy Pack 1.3.0 (2026-11-28, bygge 1.60.1.71139). Reglerna bakom står i
`../../wow-combat-and-taint/references/gamepad-cursor.md`.

### Flikar som byter under markören

Med handkontroll har addonets egna knappar inget A (spelets bindningar gäller bara spelets
rutor), så en flik byts bäst när markören flyttas till den: haka på
`SmartNavigation:SelectButton` och byt vy en bildruta senare, med flikens ljud.

Fällan: spelets `TabSystemButtonArtMixin:SetTabSelected` stänger av den valda fliken
(`SetEnabled(false)`) och sätter på de andra, och knappen under markören får aldrig stängas
av eller på. Dela därför upp valet:

- Medan markören står på en flik: rita bara om flikarnas utseende, utan `SetEnabled`.
- När markören har lämnat flikarna: gör spelets vanliga val (`SetTabVisuallySelected`).

```lua
-- Ritar flikraden som om tabID vore vald – samma som spelets SetTabSelected, men utan SetEnabled.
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
        tab:SetDisabledFontObject(font) -- den förra fliken är fortfarande avstängd
        tab.Text:SetPoint("CENTER", tab, "CENTER", 0, tab:GetTextYOffset(selected))
    end
end
```

Utan `drawTabs` stod den förra fliken kvar som gul medan den nya visades [spelet 2026-11-28].
Med `drawTabs` byter färgen direkt [spelet 2026-11-28, efter `/reload`]. Fyrkantiga flikar (`squareMode`) har andra texturer –
läs `SetTabSelected` i `TabSystemTemplates.lua`.

### D-pad i rader

Spelets fria styrning väljer den närmaste knappen inom 45° från riktningen
(`DEFAULT_DIRECTION_BUFFER` i `SmartNavigation.lua`). I ett vanligt rutnät fungerar det, men
med grupper sida vid sida och rader av olika längd hoppade markören snett, upp en rad, över
en rad eller ingenstans [spelet, Tidy Pack 2026-11-28]. Lös det med spelets egna hopp
(`SmartNavigation_AddJumpNavigationOverride`, som spelets questlista och brevlåda också
använder):

- Höger/vänster: nästa/föregående ruta i raden, sedan vidare till nästa/föregående rad.
  `true` som mål betyder "gör ingenting" (spelets `SmartNavigation_AddIgnoreInputNavigationOverride`)
  – för höger på sista rutan och vänster på första.
- Ned/upp: raden direkt under/över, rutan närmast i sidled.
- Upp från översta raden och ned från nedersta: `SmartNavigation_ClearJumpNavigationOverridesInDirection`,
  så att den fria styrningen når flikar, knappar i huvudet och raden längst ned.
- Enstaka hopp som den fria styrningen missar läggs till för hand (Tidy Pack: höger från
  sista fliken till kugghjulet, ned från en flik till första rutan).

```lua
-- rows = { { knapp, knapp, … }, … } uppifrån och ned, efter varje utläggning. Bara utanför strid.
local sent = setmetatable({}, { __mode = "k" }) -- det som redan skickats, per knapp

local function send(button, dirKey, wanted) -- wanted: en knapp, true (ingenting) eller nil (fri styrning)
    sent[button] = sent[button] or {}
    if sent[button][dirKey] == wanted then
        return -- varje ändring är ett anrop till spelet; skicka bara det som ändrats
    end
    local direction = SMART_NAV_INPUT_DIRECTION[dirKey:upper()]
    if wanted == nil then
        SmartNavigation_ClearJumpNavigationOverridesInDirection(button, direction)
    else
        SmartNavigation_AddJumpNavigationOverride(button, direction, wanted) -- aldrig en funktion
    end
    sent[button][dirKey] = wanted
end
```

Räkna ut ned/upp med rutornas mitt (`GetCenter`). Efter en utläggning i strid gäller de gamla
raderna tills striden är slut. Provat med handkontroll i Tidy Pack 1.3.0 [spelet 2026-11-28].
