---
name: wow-addon-anatomy
description: >-
  Grundkunskap om hur ett World of Warcraft-addon är uppbyggt och laddas: mapp och
  TOC-fil, laddordning, events som ADDON_LOADED och PLAYER_LOGIN, SavedVariables,
  addonets namnrymd, Lua 5.1-miljön, taint och strid samt Midnight-restriktionerna
  i korthet. Använd den här skillen när du skapar, ändrar, förklarar eller felsöker
  ett WoW-addon, när någon frågar hur addons fungerar, eller när en .toc- eller
  .lua-fil för WoW ska skrivas – även vid små ändringar.
---

# Så fungerar ett WoW-addon

## Byggstenarna

Ett addon är en mapp i `World of Warcraft/_retail_/Interface/AddOns/`:

```
MyAddon/
├── MyAddon.toc   # manifest: metadata och vilka filer som laddas, i ordning
├── Core.lua      # logik
└── UI.xml        # valfritt: gränssnitt i XML (kan också byggas i Lua)
```

Mappens och `.toc`-filens namn måste vara identiska. Inget kompileras – spelet läser
filerna vid inloggning eller `/reload`. Läs `references/toc.md` när du skriver eller
ändrar en `.toc`-fil.

## Livscykeln

1. Spelet läser `.toc`-filen och kör filerna uppifrån och ned, i listad ordning.
   Kod på filnivå körs direkt, men SavedVariables och spelardata är inte redo än.
2. `ADDON_LOADED` (argument: addonets namn). När namnet är ditt eget addons är
   SavedVariables inlästa. Initiera databasen här.
3. `PLAYER_LOGIN`. Alla addons är laddade och spelaren är inloggad. Bra ställe för
   uppstart som behöver spelardata.
4. `PLAYER_ENTERING_WORLD`. Kommer efter varje laddningsskärm: inloggning,
   `/reload` och instanser.
5. Vid utloggning, `/reload` eller frånkoppling skriver spelet SavedVariables till
   disk. Inget sparas däremellan, så en krasch tappar ändringar sedan förra gången.

## Namnrymd och globaler

Varje fil får `local addonName, ns = ...` av spelet. `ns` är en privat tabell som alla
addonets filer delar – använd den för att dela funktioner och data mellan filer.

Globala variabler delas med alla andra addons och med Blizzards egen kod. En krock kan
förstöra andra addons eller sprida taint (se nedan). Det som måste vara globalt är
SavedVariables, `SLASH_*` och posterna i `SlashCmdList`.

## Events

Ett addon reagerar på events via en ram:

```lua
local eventFrame = CreateFrame("Frame")
eventFrame:RegisterEvent("PLAYER_LOGIN")
eventFrame:SetScript("OnEvent", function(self, event, ...)
    -- ... är eventets argument, i den ordning spelet skickar dem
end)
```

Verifiera alltid eventets namn och argument med skillen `wow-api-lookup` innan du
skriver en handler.

## Lua-miljön

- Lua 5.1 i en sandlåda: ingen filåtkomst, inga nätverksanrop och inga externa
  bibliotek utöver dem addonet själv tar med.
- WoW-hjälpfunktioner finns globalt, t.ex. `wipe`, `strsplit`, `strtrim`, `tinsert`
  och `tremove`.
- Data kan i praktiken bara lämna spelet via SavedVariables.

## Säker kod, taint och strid

Blizzards egen kod är "säker". Addonkod är "osäker", och det som addonkod har rört blir
"tainted". Vissa funktioner (skyddade) och vissa ramar (säkra, t.ex. aktionsknappar och
enhetsramar) får osäker kod inte röra i strid. Bryter koden mot det blockeras handlingen,
och spelet visar ett fel om att ett addon försökte göra något otillåtet.

- Kontrollera `InCombatLockdown()` innan du visar, döljer, flyttar eller ändrar storlek
  på säkra ramar. Lägg ändringen i kö och utför den vid `PLAYER_REGEN_ENABLED`.
- Reagera på Blizzards funktioner med `hooksecurefunc` i stället för att skriva över dem.

## Midnight i korthet

Sedan Midnight (12.0) begränsar Blizzard medvetet vad addons kan göra i strid. Vissa
API:er returnerar "secret values": värden som kan visas med vissa widgetmetoder men inte
räknas på, jämföras eller användas för beslut. Stridsloggen är spärrad, och chatt och
addonmeddelanden begränsas i instanser. Gränssnitt, väskor, samlingar och bekvämlighet
utanför strid fungerar fortfarande bra. Det som automatiserar beslut i strid stoppas
avsiktligt.

Läs skillen `wow-midnight-restrictions` så fort en funktion rör strid, instanser, chatt
eller kommunikation mellan spelare. Restriktionerna ändras i varje patch, så kontrollera
dem också per API med `wow-api-lookup`.

## Vanliga fallgropar

- SavedVariables används innan `ADDON_LOADED` för det egna addonet → värdet är `nil`.
- En ny fil läggs inte till i `.toc`-filen → den laddas aldrig, utan felmeddelande.
- Fel Interface-nummer → addonet markeras som inaktuellt och laddas inte, om inte
  "Load out of date AddOns" är ikryssat.
- `local` glöms bort → en oavsiktlig global variabel.
- Mappen byter namn men inte `.toc`-filen → addonet syns inte i listan.
