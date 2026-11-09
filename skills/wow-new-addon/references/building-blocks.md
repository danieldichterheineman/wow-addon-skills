# Byggstenar

Här ser du vilka byggstenar en funktion behöver och hur filerna delas upp. API-namnen
nedan är startpunkter, inte facit: verifiera vart och ett med skillen `wow-api-lookup`
innan du använder det, och kontrollera Midnight-restriktionerna med
`wow-midnight-restrictions` för allt som kan hända i strid eller i instanser.

## Filstruktur

En fil per ansvarsområde. Ordningen i TOC-filen är laddordningen.

```
<AddonName>/
├── <AddonName>.toc   manifest och laddordning
├── Locales.lua       all text som visas i spelet (ns.L)
├── Core.lua          start, SavedVariables, events, slash-kommando
├── Window.lua        ett eget fönster (om addonet har ett)
├── Options.lua       inställningssidan (om addonet har inställningar)
├── <Funktion>.lua    en fil per större funktion, t.ex. Window.lua, Tooltip.lua
├── Bindings.xml      tangentbindningar (bara om sådana finns; listas inte i TOC)
├── .design/         skisser – följer aldrig med till spelarna
├── AGENTS.md         projektets minne
└── CLAUDE.md         pekar på AGENTS.md
```

`Locales.lua` laddas först, så att texterna finns när de andra filerna körs. `Core.lua`
skapar `ns.RegisterEvent`, som funktionsfilerna använder för sina egna events.

## Från önskemål till byggsten

| Användaren vill | Byggsten | API:er att verifiera |
|---|---|---|
| Ett eget fönster som går att flytta | `Window.lua.template`: mallen `BasicFrameTemplateWithInset` (titelrad och stängknapp), dra-och-släpp, sparad position, och storlek och låsning på inställningssidan | `CreateFrame`, `Frame:SetMovable`, `Frame:RegisterForDrag`, `Frame:StartMoving`, `Frame:StopMovingOrSizing`, `Frame:SetClampedToScreen`, `Frame:SetScale`, `Region:GetPoint` |
| Text eller ikon som alltid syns | En liten ram med en FontString eller Texture | `Frame:CreateFontString`, `Frame:CreateTexture`, `FontString:SetText` |
| Extra rader i tooltips | Efterbehandling av spelets tooltip | `TooltipDataProcessor.AddTooltipPostCall`, `Enum.TooltipDataType`, `GameTooltip:AddLine`, `GameTooltip_AddMoneyLine` för pengar |
| Meddelanden i chatten | `ns.Print` från `Core.lua` | `print` – bara i användarens eget chattfönster, aldrig i allmänna kanaler |
| Inställningssida | `Options.lua` | `Settings.RegisterVerticalLayoutCategory`, `Settings.RegisterAddOnSetting`, `Settings.CreateCheckbox`, `Settings.CreateSlider`, `Settings.CreateDropdown`, `Settings.RegisterAddOnCategory`, `Settings.OpenToCategory` |
| Kommando i chatten | Finns i `Core.lua` | `SLASH_<NAMN>1`, `SlashCmdList` |
| Rad i addonfacket vid minikartan | TOC-raderna `## AddonCompartmentFunc`, `## IconTexture` och en global funktion i `Core.lua` | Funktionen anropas med `(addonName, mouseButton)` |
| Tangentbindning | `Bindings.xml` och globalerna `BINDING_HEADER_<NAMN>` och `BINDING_NAME_<NAMN>` | Kontrollera formatet på sidan "Bindings.xml" på warcraft.wiki.gg |
| Något som ska hända med jämna mellanrum | En timer, inte en `OnUpdate` som körs varje bildruta | `C_Timer.After`, `C_Timer.NewTicker` |
| Reagera på att strid börjar eller slutar | Events | `PLAYER_REGEN_DISABLED`, `PLAYER_REGEN_ENABLED`, `InCombatLockdown` |
| Väskor och föremål | `C_Container`, `C_Item` och väskornas events | t.ex. `C_Container.GetContainerNumFreeSlots`, `BAG_UPDATE_DELAYED` |
| Skicka data mellan spelare med samma addon | Addonmeddelanden | `C_ChatInfo.RegisterAddonMessagePrefix`, `C_ChatInfo.SendAddonMessage` – begränsat i instanser och i strid, se `wow-midnight-restrictions` |
| Ändra ett av spelets fönster, t.ex. ordna om väskorna | `hooksecurefunc` på fönstrets egna funktioner, inget eget fönster – se "Ändra spelets eget fönster" nedan | `hooksecurefunc`, fönstrets funktioner i Blizzards kod, `EventRegistry:RegisterCallback` |
| Fungera med handkontroll (WoW Forever) | Spelets egna fönster och rutor – se "Handkontroll i WoW Forever" nedan | `InputUtil.IsGamepadUIEnabled`, `GamepadMode.FrameControlsManager` |

Finns önskemålet inte i tabellen: sök i Blizzards egen UI-kod (`wow_ui_grep` i
wow-MCP:n, eller GitHub-repot `Gethe/wow-ui-source`) efter hur Blizzard själva gör
något liknande.

## Ändra spelets eget fönster

Ibland är det bättre att ändra ett av spelets fönster än att bygga ett eget. Då följer
spelets knappar, sökruta och tooltips med, och med handkontroll också spelets styrning.
Addonet Tidy Pack (WoW Forever) gör så med väskfönstret `ContainerFrameCombinedBags`:
det flyttar spelets egna rutor till grupper i stället för att skapa nya.

1. **Läs spelets kod för fönstret** (`wow_ui_grep` i wow-MCP:n eller repot
   `Gethe/wow-ui-source`, för WoW Forever grenen `forever`). Leta upp funktionerna som
   spelet kör när fönstret uppdateras. För väskfönstret är det `UpdateFrameSize`,
   `UpdateItemLayout` och `UpdateItems` i `Blizzard_UIPanels_Game/Mainline/ContainerFrame.lua`.
2. **Haka på med `hooksecurefunc`.** Addonets funktion körs direkt efter spelets, med samma
   argument (först fönstret självt), och spelets funktion gör som vanligt. För skript som
   `OnShow` finns på samma sätt `frame:HookScript("OnShow", funktion)`. Skriv aldrig över
   spelets funktioner eller skript. Då körs spelets kod som addonkod (taint), och skyddade
   handlingar, som att använda en sak, blockeras.
3. **Kontrollera att fönstret och funktionerna finns** innan du hakar på. Blizzard byter
   ibland namn i en patch. Saknas något: skriv ett meddelande i chatten och låt spelets
   fönster vara som det är.
4. **Spara ingen egen data i spelets ramar.** Lägg den i en egen tabell med ramen som
   nyckel, t.ex. `setmetatable({}, { __mode = "k" })`, så släpps ramen när spelet slutar
   använda den.
5. **Kontrollera om ramarna är skyddade** innan addonet flyttar, visar eller döljer dem i
   strid. Står det `protected="true"` eller en `Secure`-mall i spelets XML gäller reglerna
   för säkra ramar. Väskfönstrets rutor (`ContainerFrameItemButtonTemplate`) är inte
   skyddade.
6. **Skriv i addonets `AGENTS.md`** vilka av spelets namn addonet använder och i vilka av
   Blizzards filer de finns, så att de går att kontrollera efter varje patch.

Många av spelets fönster skickar också egna händelser via `EventRegistry`, t.ex.
`ContainerFrame.OpenBag` och `ContainerFrameItemButton.OnItemClicked` (sist i spelets klick
på en ruta). Lyssna med `EventRegistry:RegisterCallback("<händelse>", funktion, ägare)`.
Funktionen får ägaren som första argument.

```lua
-- Bags.lua – ordnar om rutorna i spelets väskfönster, direkt efter spelets egen utläggning.
local addonName, ns = ...
local L = ns.L

local function relayout(bagFrame)
    if not bagFrame:IsShown() then
        return
    end
    for _, button in bagFrame:EnumerateValidItems() do
        -- Flytta rutan med button:ClearAllPoints() och button:SetPoint(...),
        -- eller dölj den med button:Hide().
    end
end

ns.OnLoad(function()
    local bagFrame = ContainerFrameCombinedBags
    if not (bagFrame and bagFrame.UpdateItemLayout and bagFrame.UpdateItems) then
        ns.Print(L["Couldn't find the game's bag window, so the bags look as usual."])
        return
    end
    hooksecurefunc(bagFrame, "UpdateItemLayout", relayout)
    hooksecurefunc(bagFrame, "UpdateItems", relayout)
end)
```

## Handkontroll i WoW Forever

WoW Forever har ett eget läge för handkontroll. En markör hoppar mellan knapparna i
spelets fönster, och varje fönster har egna handlingar på handkontrollens knappar, t.ex.
Use och Sell i väskfönstret. Läget finns i Forever (1.60.1) men inte i retail (12.1.5). Fråga tidigt om addonet ska fungera med handkontroll, eftersom det avgör
om addonet kan ha ett eget fönster. Kontrollerat i grenen `forever` i `Gethe/wow-ui-source`
(1.60.1):

- **Är läget på?** `InputUtil.IsGamepadUIEnabled()` är sant när spelet visar gränssnittet
  för handkontroll (`Blizzard_SharedXML/Mainline/InputUtil.lua`). Funktionen och tabellen
  `GamepadMode` saknas i retail. Ska addonet fungera där också, kontrollera först:
  `InputUtil.IsGamepadUIEnabled and InputUtil.IsGamepadUIEnabled()`.
- **Knapparna för att använda saker finns bara i spelets egna fönster.** Väskfönstret
  bygger sina knappar (Use, Equip, Sell, Split, Destroy, länka i chatten) i
  `ContainerFrameCombinedBagsMixin:SetupGamepad`, och de gäller bara spelets egna rutor.
  Ett eget fönster får inte de knapparna. Att använda en sak är dessutom skyddat:
  `C_Container.UseContainerItem` får bara anropas av säker kod, så ett eget fönster
  behöver säkra knappar (`SecureActionButtonTemplate`). Enklast är att ändra spelets
  fönster i stället (se ovan).
- **Ett eget fönster i handkontrollens styrning.** `GamepadMode.FrameControlsManager:FrameShown(frame)`
  när fönstret öppnas, och `FrameHidden(frame)` när det stängs, låter markören hoppa dit.
  Addons får bara anropa dem utanför strid. Spelet kontrollerar
  `C_RestrictedActions.IsAddOnRestrictionActive(Enum.AddOnRestrictionType.Combat)`, och i
  strid stoppas anropet med spelets meddelande i chatten om en blockerad handling. Ett
  eget fönster som öppnas i strid kommer alltså inte med.
- **Spelets fönster ser annorlunda ut med handkontroll.** Väskfönstret lägger t.ex. in
  väskorna man bär (`GamepadBagBar`, från `Blizzard_MainMenuBarBagButtons/Camelot/`) i
  rutnätet, och nyckelringen när inställningen `showKeyring` är på. Prova addonet med både
  mus och handkontroll.

## Utseende

Blizzard kräver inte att addons följer spelets grafiska profil – policyn har inga regler
om design, och addons som gör om hela gränssnittet är tillåtna. Det som gäller:

- **Innehåll** inom åldersgränsen ESRB "T" (Blizzards policy). CurseForge förbjuder
  vuxeninnehåll.
- **Andras bilder, typsnitt och ljud** kräver en licens som tillåter spridning (för
  typsnitt t.ex. SIL Open Font License) och ska krediteras.
- **Spelets egna bilder och ikoner**: peka på dem med sökväg eller fil-id, som mallen gör
  med `## IconTexture`. Kopiera inte in Blizzards bildfiler i addonet, och låt inte
  addonet se ut att vara officiellt från Blizzard.
- **Tekniska gränser**: egna ramar formger du fritt. Blizzards egna ramar går oftast att
  ändra, men säkra ramar är låsta i strid, och sedan Midnight får addons inte ändra vissa
  delar av vissa objekt alls (t.ex. byta textur) – se `wow-midnight-restrictions`.

Bra att göra, men inget krav:

- Utgå från spelets utseende: Blizzards ramar och typsnitt (t.ex. mallen
  `BackdropTemplate` och typsnittsobjekt som `GameFontNormal`) gör att addonet känns
  inbyggt och följer spelets skalning.
- Låt spelaren flytta, dölja och ändra storleken på det addonet visar, och spara
  positionen.
- Läsbar text, och lita inte bara på färger – tänk på färgblinda.
- Täck inte viktiga delar av standardgränssnittet.

## Prestanda och hänsyn

Blizzards policy förbjuder addons som försämrar servrarnas prestanda eller stör andra
spelare. Det betyder i praktiken:

- Reagera på events i stället för att fråga spelet hela tiden. Avregistrera events som
  inte längre behövs.
- Använd timers med rimliga intervall. Måste du använda `OnUpdate`, begränsa hur ofta
  koden faktiskt gör något.
- Uppdatera bara gränssnittet när något har ändrats.
- Skicka aldrig automatiska meddelanden i allmänna kanaler, och skicka addonmeddelanden
  sparsamt.
- Skapa inga nya tabeller eller ramar i kod som körs ofta. Återanvänd dem.

## Bibliotek

Bygg utan externa bibliotek om det går – det är enklare att förstå och underhålla.
Behövs ett bibliotek (t.ex. Ace3 eller LibStub), lägg det i `Libs/`, lista filerna först
i TOC-filen, kontrollera bibliotekets licens och skriv beslutet i `AGENTS.md`.

## Kategorier för `## Category`

Välj den som passar bäst, stavad exakt så här:

Action Bars · Auctions · Buffs & Debuffs · Chat · Collections · Combat · Data Broker ·
Development Tools · Dungeons & Raids · Equipment · Expansion Features · Housing ·
Inventory · Libraries · Loot · Map · Media · Minigames · Other · Pet Battles ·
Professions · PvP · Quests · Roleplay · UI Overhaul · Unit Frames · User Interface

Listan kommer från sidan "Addon Categories" på warcraft.wiki.gg, som också har
översättningar (`## Category-deDE:` osv.).
