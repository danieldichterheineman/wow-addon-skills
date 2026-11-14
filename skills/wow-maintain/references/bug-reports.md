# Fel och felrapporter

## 1. Samla information

Ett fel går nästan alltid att rätta om man vet exakt vad som hände. Behöver du mer
information från en spelare, skriv ett svar som användaren själv lägger upp, t.ex. som
kommentar på CurseForge eller i GitHub Issues. Skicka aldrig något själv.

```
Thanks for the report! To track this down, could you tell me:
1. Which version of the addon you have (shown in the AddOns list).
2. Which version of WoW (Retail or which Classic), and the patch number.
3. The exact error text. The addons BugSack and BugGrabber capture it so you
   can copy it, or type /console scriptErrors 1 in chat to see errors on screen.
4. What you did right before it happened, step by step.
5. Whether it still happens with only this addon enabled.
```

## 2. Läsa ett felmeddelande

Ett Lua-fel ser ut ungefär så här:

```
Interface/AddOns/BagCounter/Core.lua:42: attempt to index field 'db' (a nil value)
```

Det betyder: i filen `Core.lua`, på rad 42, hände det som står efter kolonet. Under
meddelandet visar BugSack och spelets felruta en *stack*, alltså vilka funktioner som
anropade varandra fram till felet. Den översta raden i addonets egna filer är oftast
platsen att börja på.

| Meddelandet innehåller | Betyder oftast | Titta efter |
|---|---|---|
| `attempt to index ... (a nil value)` | Koden läser något inuti en tabell som inte finns, eller inte finns än | SavedVariables som används före `ADDON_LOADED`, en ram som inte har skapats, ett API som returnerade `nil` |
| `attempt to ... upvalue 'x' (a nil value)` | En lokal variabel på filens nivå har inget värde än | Variabeln sätts först av en annan funktion som inte hunnit köras, t.ex. före första utläggningen efter inloggning eller `/reload`. Räkna ut värdet innan det används, eller ge variabeln ett startvärde. Prova direkt efter `/reload` |
| `attempt to call ... (a nil value)` | Funktionen finns inte | Felstavat namn, ett API som tagits bort eller bytt namn i en patch, en fil som laddas i fel ordning i TOC-filen |
| `attempt to perform arithmetic on`, `attempt to compare` eller `attempt to concatenate` med `nil` | Ett värde saknas | Ett API som returnerade `nil`, fel ordning på argument eller returvärden |
| `bad argument #N to '...'` | Fel typ eller värde till en funktion | Funktionens signatur, med skillen `wow-api-lookup` |
| Felet nämner `secret` | Koden räknar, jämför eller testar ett secret value | Skillen `wow-midnight-restrictions` – visa värdet i stället för att räkna på det |
| `ADDON_ACTION_BLOCKED`, `ADDON_ACTION_FORBIDDEN` eller att ett addon försökt anropa en skyddad funktion | Addonkod har rört en skyddad funktion eller en säker ram, ofta i strid | `InCombatLockdown()`, skjut upp till `PLAYER_REGEN_ENABLED`, taint från addonets kod. Se avsnitt 4 om rutan "blocked from an action" |
| `stack overflow` | En funktion anropar sig själv utan slut | Rekursion, eller två funktioner som anropar varandra |
| `script ran too long` | Koden tar för lång tid i en och samma bildruta | Stora loopar – dela upp arbetet med `C_Timer` |

## 3. Verktyg i spelet

| Verktyg | Vad det gör |
|---|---|
| `/console scriptErrors 1` | Visar Lua-fel i en ruta på skärmen (`0` stänger av) |
| BugSack och BugGrabber | Två addons på CurseForge som fångar alla fel med kopierbar text. Rekommendera dem både till användaren och till spelare som rapporterar fel. |
| `/dump <uttryck>` | Skriver ut ett värde, t.ex. `/dump BagCounterDB` |
| `/tinspect <tabell>` | Öppnar en tabell i ett fönster att bläddra i |
| `/etrace` | Visar events medan de inträffar, med argument |
| `/fstack` | Visar vilka ramar som ligger under muspekaren |
| `/reload` | Läser in alla addons på nytt |

## 4. Läs spelets egna filer

Finns spelet på den här datorn kan du läsa vad som hänt utan att be användaren kopiera
något ur spelet – bra för användare som inte har felrutorna påslagna. `<spel>` är mappen
för spelversionen (`_retail_`, `_classic_era_`, `_forever_`). Kontrollerat i WoW Forever
1.60.1 på en Mac.

| Fil | Vad den har |
|---|---|
| `<spel>/WTF/SavedVariables/Blizzard_Console.lua` | Spelets konsollogg (`messageHistory`) med alla Lua-fel, t.ex. `Lua Error: Interface/AddOns/X/Layout.lua:280: attempt to perform arithmetic on upvalue 'contentHeight' (a nil value)` och stacken under. Filen skrivs när spelet laddar om eller loggar ut, så be användaren göra `/reload` först. |
| `<spel>/WTF/Account/<konto>/<server-karaktär>/AddOns.txt` | Vilka addons som är på, t.ex. `TidyPack: disabled`. Visar om användaren tryckt Disable i en varningsruta. |
| `<spel>/WTF/Account/<konto>/SavedVariables/<Addon>.lua` | Addonets sparade data. Karaktärsdata ligger under karaktärens egen mapp. |
| `<spel>/Logs/` | Spelets övriga loggar. `/console taintLog 1` slår på loggen över taint (`Logs/taint.log` enligt wikin, inte kontrollerat i Forever). |

Sök med `grep -n "Lua Error" <fil> | cut -c1-300 | tail`. Filerna och sökvägarna kan
innehålla kontonummer och karaktärsnamn: läs bara det som behövs för felet och citera inte
mer än felraden.

### Rutan "X has been blocked from an action only available to the Blizzard UI"

Det är spelets ruta för `ADDON_ACTION_FORBIDDEN`. Den visar bara addonets namn, men eventet
skickar också namnet på funktionen som stoppades. Lyssna på det (och på
`ADDON_ACTION_BLOCKED`, som gäller strid) och skriv funktionens namn i chatten en gång, så
att en testare kan skicka raden vidare (kod i `../../wow-new-addon/references/building-blocks.md`,
avsnittet Robusthet).

- **Tryck Ignore, inte Disable.** Disable stänger av addonet (det står som `disabled` i
  `AddOns.txt`), och efter omladdningen är spelets egna fönster tillbaka – det ser ut som att
  felet försvann. Slå på addonet igen under Esc → AddOns.
- **Rätta de vanliga Lua-felen först**, de står i konsolloggen. Kvarstår rutan: slå på
  `taintLog`, och läs raden som addonet skrev i chatten.
- **Jämför med de kända mönstren** i skillen `wow-combat-and-taint`
  (`references/taint-patterns.md`): väskor som öppnas från addonets kod, spelets delade
  rutor, fält i spelets ramar och säkra knappar. Kör `check-addon.mjs`, som varnar för dem.
- **Kom rutan efter en uppdatering av spelet?** Kör `check-game.mjs --fetch` och läs vad
  som ändrats i det addonet bygger på (`patch-update.md`).
- Med handkontroll (Forever) kör spelets markör addonets kod när den hamnar på addonets
  knappar. Se avsnittet om handkontroll i `building-blocks.md`.

## 5. Hitta orsaken

0. **Börja i spelets egna loggar** (avsnitt 4), om spelet finns på den här datorn.
1. **Återskapa felet** tillsammans med användaren, med samma steg som rapportören.
2. **Uteslut andra addons**: stäng av alla andra i addonlistan och prova igen. Försvinner
   felet är det en krock – ofta samma globala namn, samma slash-kommando eller två addons
   som ändrar samma Blizzard-ram.
3. **Läs koden** vid filen och raden i felmeddelandet, och följ stacken bakåt.
4. **Kontrollera API:erna** på raden med `wow-api-lookup`. Kom felet efter en patch: läs
   `patch-update.md`.
5. **Behövs mer information**, lägg in tillfälliga utskrifter mellan `--@debug@` och
   `--@end-debug@`. BigWigs packager kommenterar bort dem i paketet, men ta ändå bort dem
   när felet är rättat. Skriv aldrig felsökningstext i chatten hos spelarna.

## 6. Rätta

1. Gör den minsta ändringen som rättar orsaken, inte bara symptomet.
2. Lägg till ett test i testlistan i `AGENTS.md` som fångar felet om det kommer tillbaka.
3. Kör `wow-check`, låt användaren prova i spelet och skriv i `CHANGELOG.md` under
   `## Unreleased`, t.ex. `- Fixed an error when opening the bank.`
4. Släpp en rättningsversion (sista siffran höjs) enligt `wow-release`.
5. Skriv ett kort svar till rapportören som användaren kan lägga upp: tack, vad som var
   fel med en mening, och i vilken version det är rättat.
