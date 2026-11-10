# Menyer

Spelets menysystem (`Blizzard_Menu`, sedan 11.0) ersätter de gamla `UIDropDownMenu`.
Använd aldrig `UIDropDownMenu_*` i nya addons. Källa: `Blizzard_Menu/MenuUtil.lua`,
`DropdownButton.lua` och `MenuConstants.lua` (retail 12.1.5 och Forever 1.60.1).

## En knapp med meny

`DropdownButton` är spelets egen menyknapp. Menyn byggs först när den öppnas, så den kan
visa olika val beroende på läget, t.ex. om spelaren håller en sak på markören.

```lua
local function buildMenu(owner, rootDescription)
    rootDescription:CreateTitle(L["My Addon"])
    rootDescription:CreateButton(L["Settings..."], function()
        ns.OpenSettings()
    end)
end

local button = CreateFrame("DropdownButton", nil, parent)
button:SetSize(26, 26)
button:SetPoint("TOPRIGHT", parent, "TOPRIGHT", -9, -34)
button:SetNormalAtlas("questlog-icon-setting")          -- spelets kugghjul
button:SetHighlightAtlas("questlog-icon-setting", "ADD")
button:SetupMenu(buildMenu)
button:SetMenuAnchor(CreateAnchor("TOPRIGHT", button, "BOTTOMRIGHT", 0, -2))
-- En sak som släpps på knappen öppnar också menyn.
button:SetScript("OnReceiveDrag", function(self) self:OpenMenu() end)
-- Spelet meddelar när menyn öppnas och stängs.
button:RegisterCallback(DropdownButtonMixin.Event.OnMenuOpen, function() end, button)
button:RegisterCallback(DropdownButtonMixin.Event.OnMenuClose, function() end, button)
```

En vanlig rullgardinsmeny med vald text (som i inställningar) är mallen
`WowStyle1DropdownTemplate` på en `DropdownButton`. På inställningssidan används i stället
`Settings.CreateDropdown`.

## Högerklicksmeny

```lua
row:RegisterForClicks("LeftButtonUp", "RightButtonUp")
row:SetScript("OnClick", function(self, mouseButton)
    if mouseButton == "RightButton" then
        MenuUtil.CreateContextMenu(self, function(owner, rootDescription)
            rootDescription:CreateTitle(self.name)
            rootDescription:CreateButton(L["Rename..."], function() ns.AskRename(self.index) end)
            rootDescription:CreateButton(L["Delete..."], function() ns.AskDelete(self.index) end)
        end)
    end
end)
```

## Det som går att lägga i en meny

| Anrop | Blir |
|---|---|
| `rootDescription:CreateTitle(text)` | Rubrik som inte går att klicka på |
| `rootDescription:CreateButton(text, func)` | Vanligt val. Returnerar en beskrivning. |
| `parent:CreateButton(text)` utan funktion, och sedan `parent:CreateButton(...)` på den | Undermeny (en pil ▸ visas) |
| `rootDescription:CreateCheckbox(text, isSelected, setSelected)` | Bockruta. `isSelected()` returnerar sant/falskt. |
| `rootDescription:CreateRadio(text, isSelected, setSelected, data)` | Ett av flera val |
| `rootDescription:CreateDivider()` | Linje |
| `rootDescription:CreateSpacer()` | Luft |

Ikoner i texten: `("|T%s:14:14|t %s"):format(icon, name)`.

### Vad händer efter ett klick?

En knapp stänger hela menyn. En bockruta eller ett radioval låter menyn stå kvar, så att
man kan bocka i flera. Vill du stänga ändå, returnera ett värde ur `MenuResponse` från
funktionen:

| Värde | Betyder |
|---|---|
| `MenuResponse.Open` | Menyn står kvar som den är |
| `MenuResponse.Refresh` | Menyn byggs om (t.ex. nya texter) |
| `MenuResponse.Close` | Bara den här undermenyn stängs |
| `MenuResponse.CloseAll` | Alla menyer stängs |

```lua
local setMenu = rootDescription:CreateButton(L["Add to Set"])
for index, set in ipairs(ns.GetSets()) do
    setMenu:CreateCheckbox(set.name, function()
        return ns.IsInSet(index, itemID)
    end, function()
        ns.ToggleInSet(index, itemID)
        return MenuResponse.CloseAll
    end)
end
setMenu:CreateButton(L["New Set..."], function() ns.AskNewSet(itemID) end)
```

## Tips

- **En sak på markören** (`GetCursorInfo()` ger `"item", itemID`): menyn kan visa val för
  just den saken. Anropa `ClearCursor()` i valets funktion, så går saken tillbaka till sin
  plats.
- **Håll menyerna korta.** Fler än fem eller sex val på samma nivå: dela upp i undermenyer.
- **Text som slutar med "..."** betyder att valet öppnar en ruta där man får bekräfta.
  Val utan "..." händer direkt.
- **Handkontroll (Forever)**: spelets menyer fungerar med markören. En meny kan därför vara
  reserven när något annat (t.ex. flikar) är svårt att nå.

## Undermenyer nära skärmens kant

Spelet håller en meny på skärmen: hamnar den för nära kanten flyttas den in. En undermeny
öppnas däremot åt vänster när det inte finns plats åt höger, och **pilen pekar ändå åt höger**.
Det ser fel ut, och väskfönstret står nästan alltid vid högerkanten. Det som fungerat (Tidy
Pack, provat i 1.60.1 2026-11-10):

- **Sätt knappen där menyn får plats.** En radknapp längst till höger på raden ger en meny vid
  kanten. Direkt efter radens innehåll öppnas menyn mitt i fönstret, och undermenyn får plats.
- **Platt lista i stället för undermeny** när valen är få (upp till ungefär sex): en rubrik
  (`CreateTitle`) och raderna direkt under. Fler val: behåll undermenyn.
- **Öppna menyn vid saken** (`MenuUtil.CreateContextMenu(ruta, ...)`) i stället för från en knapp
  i fönstrets hörn. Den står då mitt i fönstret.
- En knapp som måste sitta i hörnet (t.ex. i fönsterhuvudet) får undermenyer åt vänster. Det
  är samma beteende som spelets egna menyer – lägg hellre de valen i en meny som öppnas på
  annat håll än att försöka flytta menyn.

## Ett kugghjul för addonet, tre punkter för en rad

Två kugghjul som gör olika saker förvirrar. Kugghjulet betyder "hela addonet" (inställningar,
listor) och finns på ett ställe. En rad med egna val får `...` (en `DropdownButton` med en
text i stället för en bild, tooltip "More options"). Lägg de vanligaste kryssrutorna direkt i
kugghjulets meny (`CreateDivider`, `CreateCheckbox` som läser och skriver samma värde som
inställningssidan).