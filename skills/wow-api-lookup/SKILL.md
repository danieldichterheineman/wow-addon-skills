---
name: wow-api-lookup
description: >-
  Verifierar World of Warcraft-API:er innan de används: funktioner (C_*-namnrymder och
  globala), events och deras argument, widgetmetoder, Enum och Constants samt
  Midnight-restriktioner som secret values. Använd ALLTID den här skillen när du
  skriver, granskar eller felsöker Lua-kod för ett WoW-addon och behöver ett API som
  du inte redan verifierat i den här sessionen – även om du tror att du kan det, för
  WoW:s API ändras varje patch. Använd den också för frågor som "finns funktionen X",
  "vilka argument har eventet Y", "fungerar det här i Classic eller WoW Forever" eller
  "är det här tillåtet i Midnight".
---

# Slå upp WoW-API:er

WoW:s API ändras i nästan varje patch, och Midnight (12.x) har infört restriktioner som
din träningsdata ofta saknar. En påhittad funktion eller fel argumentordning ger fel som
syns först i spelet. Verifiera därför mot källor, i den här ordningen.

## Källor, i prioritetsordning

Har addonet redan en mapp `.wow-check/`: börja med `check-game.mjs` (skillen `wow-check`).
`--list` visar för varje funktion, event, mall och `Enum` som addonet använder om det finns
i spelversionen och i vilken av Blizzards filer, och vilka anrop spelet märkt som skyddade
eller begränsade. Källkoden som skriptet hämtat ligger i
`~/.cache/wow-addon-skills/wow-ui-source-<gren>/` och går att söka i med `grep` – snabbare
och säkrare än webben, och den enda sökningen som når Forevers kod (GitHubs kodsökning
söker bara i grenen `live`).

1. **wow-MCP:n (Hated WoW MCP)**, om den är installerad. Den bygger på Blizzards egen
   genererade API-dokumentation.
   - `wow_api_search`: funktioner och widgetmetoder
   - `wow_api_event_search`: events och argumentens ordning
   - `wow_api_type_search`: `Enum.*`, `Constants.*` och strukturer
   - `wow_api_diff`: skillnader mellan retail och Classic
   - `wow_ui_grep` och `wow_ui_read_file`: Blizzards egen UI-kod, för att se hur
     Blizzard själva använder ett API
   - `wow_api_stats`: kontrollera att datan är färsk innan du litar på den

   Verktygsnamnen kan ha ett prefix beroende på verktyg, t.ex. `mcp__wow__wow_api_search`.
2. **Context7**: `/alejandrotrevi/warcraft-wiki-md` för koncept och exempel,
   `/gethe/wow-ui-source` för Blizzards källkod. Wikin kan sakna de senaste
   Midnight-ändringarna.
3. **Webben**:
   - warcraft.wiki.gg. Sidorna `Patch_<version>/API_changes` sammanfattar vad som
     ändrats i varje patch, inklusive Blizzards egna anteckningar till addonutvecklare.
     Varje API-sida visar också i vilka spelversioner funktionen finns, även WoW Forever
     (t.ex. `Forever: 1.60.1`).
   - Blizzards genererade dokumentation som råfiler på GitHub, när wow-MCP:n saknas:
     `https://raw.githubusercontent.com/Gethe/wow-ui-source/live/Interface/AddOns/Blizzard_APIDocumentationGenerated/<Namnrymd>Documentation.lua`
     (t.ex. `ChatInfoDocumentation.lua` för `C_ChatInfo`). Grenen `live` följer retail,
     och commit-meddelandena visar versionen, t.ex. `12.1.5 (70783)`. Samma repo har
     Blizzards egen UI-kod, t.ex. `Blizzard_Settings_Shared/Blizzard_Settings.lua`.
   - **WoW Forever** har grenen `forever` i samma repo (commit-meddelanden som
     `1.60.1 (70862)`). Byt `live` mot `forever` i adressen. Forever körs på
     retail-klienten, så koden ligger i samma mappar som retail, men mappar som heter
     `Camelot` (Blizzards kodnamn för Forever) är Forevers egna ändringar. De laddas med
     villkoret `[AllowLoadGameType camelot]`, ofta efter filen i `Mainline`, och kan
     ersätta funktioner där. Läs båda. Enligt Blizzards genererade dokumentation har
     Forever 1.60.1 nästan alla funktioner från retail 12.1.5 (4 saknas) och ungefär 185
     egna, t.ex. för spelets läge för handkontroll. Verifiera därför mot `forever`, inte
     mot `live`.
   - **Vilka filer laddas?** En funktion som finns i källkoden kan ligga i en fil som
     spelversionen inte laddar. Blizzards TOC-filer styr det med villkor: i rubriken
     (`## AllowLoadGameType: standard` = bara retail, `mainline` = retail och Forever,
     `camelot` = bara Forever) och på enskilda rader (`[AllowLoadGameType camelot]`,
     `[ExcludeLoadGameType camelot]`). `[Family]` i en sökväg blir `Mainline` och `[Game]`
     blir `Camelot` i Forever. I grenen `live` har många av Blizzards addons egna
     TOC-filer per spelversion (`_Mainline`, `_Classic`). `check-game.mjs` följer villkoren
     och letar bara i det som laddas (kontrollerat 2026-11-14: 286 av Blizzards addons och
     ungefär 3 200 filer i Forever 1.60.1, 308 addons i retail 12.1.5).
4. **I spelet** (be användaren): `/api` för Blizzards inbyggda dokumentation,
   `/dump <uttryck>` för att se vad ett anrop returnerar och `/etrace` för att se events
   och deras argument medan de inträffar.

Finns ingen källa: säg det, föreslå att användaren installerar wow-MCP:n eller Context7,
och markera osäkra anrop i koden med en kommentar. Gissa inte.

## Kontrollera för varje API

- Finns det i målklienten (retail, WoW Forever eller Classic, enligt projektets AGENTS.md)?
- Exakt signatur: argument, returvärden och deras ordning.
- Är det skyddat, eller begränsat i strid? Dokumentationen märker det med
  `IsProtectedFunction = true` (bara spelets egen kod, eller inte i strid) och
  `HasRestrictions = true` (kräver t.ex. ett klick från spelaren). Se skillen
  `wow-combat-and-taint`.
- Midnight: returnerar det secret values, eller har det andra restriktioner? Blizzards
  genererade dokumentation beskriver restriktionerna per API och markerar hemliga
  argument och värden – läs dem när källan visar dem.
- Är det föråldrat? Vad ersätter det? Föredra `C_*`-namnrymderna framför gamla
  globala funktioner.

## När källorna säger olika

Blizzards genererade dokumentation (via wow-MCP:n eller `/api`) går före Blizzards
UI-källkod, som går före wikin, som går före ditt minne.

## Berätta vad du verifierade

Säg kort vilka API:er du kontrollerade och var, t.ex. "`UnitHealth` – verifierad i
wow-MCP:n för retail". Då lär sig användaren också var sanningen finns.
