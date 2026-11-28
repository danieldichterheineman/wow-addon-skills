# Listor, inställningssidor och tangentbindningar

## En lista som går att rulla

Spelets rullande listor (`ScrollBox`) skapar bara rader för det som syns och återanvänder
dem. Använd dem för listor som kan bli långa. Källor:
`Blizzard_SharedXML/Shared/Scroll/ScrollUtil.lua`, `ScrollTemplates.xml` och
`MinimalScrollBar.xml`.

```lua
local ROW_HEIGHT = 24

local function initRow(row, data)
    if not row.text then -- raden skapas en gång och återanvänds
        row.text = row:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
        row.text:SetPoint("LEFT", 4, 0)
    end
    row.text:SetText(data.name)
end

local scrollBox = CreateFrame("Frame", nil, page, "WowScrollBoxList")
scrollBox:SetPoint("TOPLEFT", 0, -60)
scrollBox:SetPoint("BOTTOMRIGHT", -36, 16)
local scrollBar = CreateFrame("EventFrame", nil, page, "MinimalScrollBar")
scrollBar:SetPoint("TOPLEFT", scrollBox, "TOPRIGHT", 8, 0)
scrollBar:SetPoint("BOTTOMLEFT", scrollBox, "BOTTOMRIGHT", 8, 0)

local view = CreateScrollBoxListLinearView()
view:SetElementExtent(ROW_HEIGHT)
view:SetElementInitializer("Frame", initRow) -- "Button" om raderna ska gå att klicka på
ScrollUtil.InitScrollBoxListWithScrollBar(scrollBox, scrollBar, view)
-- Rullningslisten syns bara när listan inte får plats, som på spelets egna sidor.
ScrollUtil.AddManagedScrollBarVisibilityBehavior(scrollBox, scrollBar)

-- Fyll eller uppdatera listan:
local dataProvider = CreateDataProvider()
for _, entry in ipairs(ns.GetEntries()) do
    dataProvider:Insert({ name = entry.name })
end
scrollBox:SetDataProvider(dataProvider, ScrollBoxConstants.RetainScrollPosition)
```

Visa en text (t.ex. "Your list is empty.") när listan är tom, i stället för en tom ruta.

## Inställningssidor

Mallen `Options.lua.template` i `wow-new-addon` bygger huvudsidan med spelets vanliga
rader (`Settings.RegisterVerticalLayoutCategory`). Behövs något som raderna inte klarar,
t.ex. en lista eller ett fält för att lägga till saker, gör en egen undersida:

```lua
local page = CreateFrame("Frame")          -- vanlig ram, spelet sätter storleken
-- ... bygg sidan: rubrik, fält, lista ...
local subcategory = Settings.RegisterCanvasLayoutSubcategory(category, page, L["Junk List"])
Settings.RegisterAddOnCategory(category)   -- en gång, efter alla undersidor

-- Öppna undersidan direkt, t.ex. från en meny:
Settings.OpenToCategory(subcategory:GetID())
```

- **Korta etiketter.** Spelet kortar av etiketter som är längre än ungefär "Show item level
  and BoE on gear" med "...". Lägg förklaringen i tooltipen, som spelets egna sidor gör.
- **Sidan byggs en gång.** Uppdatera innehållet i sidans `OnShow`.
- **Inga säkra knappar på sidan.** Spelet flyttar och visar sidan själv
  (`SettingsPanelMixin:DisplayLayout`). En säker knapp (`SecureActionButtonTemplate`) gör
  sidan skyddad, och i strid kan spelet då inte visa den. Skriv en text om hur man gör
  ("Click the logo to open your bags") eller använd en vanlig knapp som gör något
  oskyddat. Läst i Blizzards kod 2026-11-14, inte provat i spelet; se
  `../../wow-combat-and-taint/references/secure-buttons.md`.
- **Öppna inte spelets väskor eller andra fönster från en knapp på sidan** – se skillen
  `wow-combat-and-taint`.
- **Länkar till saker**: Shift-klick på en sak lägger bara in länken i chatten och några
  av spelets egna fält. För att fånga den i ett eget fält:
  `hooksecurefunc(ChatFrameUtil, "InsertLink", function(text) ... end)` – kontrollera
  att `ChatFrameUtil.InsertLink` finns, och gör bara något när ditt fält har fokus.

## Inställningssidor som spelets egna (Tidy Pack 1.3.0, 2026-11-28)

Kontrollerat i grenen `forever` (1.60.1.71139), byggt i Tidy Pack 1.3.0. Användaren har sett
sidorna men inte provat allt med handkontroll än.

- **Alla inställningar på spelets sida fungerar med handkontroll.** Markören når spelets
  rader (rullistor, bockrutor, knappar), så en sida med spelets vanliga rader
  (`Settings.RegisterVerticalLayoutCategory`, `Settings.RegisterAddOnSetting`) ersätter en
  egen inställningsruta i addonets fönster. Addonet öppnar den aldrig med handkontroll (se
  `wow-combat-and-taint`); skriv var den finns.
- **En knapp i kontrollernas kolumn**, t.ex. Reload Now direkt under en språklista:
  `CreateSettingsButtonInitializer(" ", L["Reload Now"], onClick, nil, false)` – namnet `" "`
  (ett mellanslag) ger en tom etikett till vänster och knappen i mitten. Med `""` hamnar
  knappen under etiketten (`SettingsButtonControlMixin:Init`). Koppla den till listan med
  `reload:SetParentInitializer(list, function() return behövs end)`.
- **Rader som bara ska synas ibland**: `initializer:AddShownPredicate(function() return … end)`.
  Spelet frågar igen varje gång sidan visas – t.ex. rader som bara gäller musen
  (`not InputUtil.IsGamepadUIEnabled()`), eller en rad per sparad karaktär som försvinner när
  den glöms.
- **Stäng aldrig inställningarna från addonets kod** (`SettingsPanel:Close`,
  `HideUIPanel(SettingsPanel)`). `SettingsPanelMixin:Close` sparar alla ändrade inställningar
  och tangentbindningar (`ExitWithCommit`), eller visar spelets `StaticPopup` om något inte är
  tillämpat – i addonets namn (`Blizzard_SettingsPanel.lua` rad 256) [källkod]. Be spelaren
  stänga själv.

### Egna undersidor i spelets layout

En sida från `Settings.RegisterCanvasLayoutSubcategory` är tom. Så här ser spelets egna sidor
ut, mätt i spelets kod och på skärmbilder (Tidy Pack 2026-11-28):

| Del | Värde |
|---|---|
| Titel | `GameFontHighlightHuge`, `SetPoint("TOPLEFT", 7, -22)` |
| Linje under titeln | `SetAtlas("Options_HorizontalDivider", true)`, `SetPoint("TOP", 0, -50)` |
| Rubrik för ett avsnitt | `GameFontHighlightLarge` (vit), 7 in, i en rad som är 45 hög (texten 16 ned) |
| Etikett | `GameFontNormal` (guld), 37 in, rader 26 höga |
| Kontroll (knapp, fält, lista) | vänsterkanten 80 till vänster om mitten: `SetPoint("LEFT", page, "TOP", -80, 0)` |
| Knapp på egen rad | 200 bred, 22 hög |

Första rubriken under linjen står 56 + 16 ned. Lägg en liten logga eller liknande på titelns
rad, ovanför linjen, med samma högerkant som huvudsidans knapp Defaults.

## Egna sidor med flera rader och en detaljlista

En sida som listar dina egna saker (t.ex. grupper) och visar innehållet i den valda raden byggs
så (Tidy Pack, `GroupsPage.lua`):

- Raderna är vanliga `Button` i en ram med fast höjd (högst ett litet antal, t.ex. 8), som visas
  och döljs efter behov. Knappar efter sista raden ankras relativt den ramen och flyttas vid varje
  uppdatering, så att det som sitter under dem följer med.
- Detaljlistan är en `WowScrollBoxList` med `CreateDataProvider` (se ovan).
- Pilar upp och ned: mallarna `UIPanelScrollUpButtonTemplate` och `UIPanelScrollDownButtonTemplate`
  är vanliga 18 × 16-knappar (de används inte längre för rullningslister). Ge dem egna `OnClick`.
- **Ankra en ram med två hörn i samma riktning mot samma ram**: `TOPLEFT` och `TOPRIGHT` mot
  föregående del, inte `TOPLEFT` och `RIGHT` mot sidan. Det senare binder också höjden och ger
  fel storlek på en ram (för text spelar det ingen roll).
- Ritar du om sidan från andra filer: gör en funktion som kontrollerar `page:IsVisible()` först.
- Låt en sak eller typ ligga i högst en grupp (en bockruta flyttar den), annars blir det oklart
  var den visas.

## Tangentbindningar

Egna rader under Esc → Options → Keybindings → AddOns. Spelet läser `Bindings.xml` i
addonmappen själv. Filen listas **inte** i TOC-filen.

```xml
<Bindings>
	<Binding name="MYADDON_TOGGLE" header="MYADDON" category="ADDONS">MyAddonKeys:Toggle()</Binding>
	<Binding name="MYADDON_ACTION_1" category="ADDONS">MyAddonKeys:Action(1)</Binding>
</Bindings>
```

```lua
-- Texterna i listan: globaler som spelet läser (tillåtna enligt kärnreglerna).
BINDING_HEADER_MYADDON = L["My Addon"]
BINDING_NAME_MYADDON_TOGGLE = L["Show or hide My Addon"]
BINDING_NAME_MYADDON_ACTION_1 = L["Action 1"]

-- Bindningarna anropar en namngiven ram, så att addonet inte behöver globala funktioner.
local keys = CreateFrame("Frame", "MyAddonKeys")
function keys:Toggle() ns.ToggleWindow() end
function keys:Action(number) ns.DoAction(number) end
```

- `category` är namnet på en global sträng. `"ADDONS"` ger rubriken AddOns.
  `header` ger en egen rubrik inom den, med texten i `BINDING_HEADER_<header>`.
- Spelaren väljer själv tangenterna. Addonet ska aldrig binda tangenter åt spelaren.
- Handlingar som är skyddade i strid (t.ex. att ta på utrustning) gäller också när de körs
  från en tangent.
- Med handkontroll i Forever: lägg inte egna bindningar på handkontrollens knappar.
  Spelets knappsystem (`InputBindingManager`) delas, och en bindning från ett addon kan
  smitta spelets egna knappar.
