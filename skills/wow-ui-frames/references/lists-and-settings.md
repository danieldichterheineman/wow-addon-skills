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
- **Länkar till saker**: Shift-klick på en sak lägger bara in länken i chatten och några
  av spelets egna fält. För att fånga den i ett eget fält:
  `hooksecurefunc(ChatFrameUtil, "InsertLink", function(text) ... end)` – kontrollera
  att `ChatFrameUtil.InsertLink` finns, och gör bara något när ditt fält har fokus.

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
