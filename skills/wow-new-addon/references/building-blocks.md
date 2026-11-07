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

Finns önskemålet inte i tabellen: sök i Blizzards egen UI-kod (`wow_ui_grep` i
wow-MCP:n, eller GitHub-repot `Gethe/wow-ui-source`) efter hur Blizzard själva gör
något liknande.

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
