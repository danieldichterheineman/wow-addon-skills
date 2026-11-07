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
| `attempt to call ... (a nil value)` | Funktionen finns inte | Felstavat namn, ett API som tagits bort eller bytt namn i en patch, en fil som laddas i fel ordning i TOC-filen |
| `attempt to perform arithmetic on`, `attempt to compare` eller `attempt to concatenate` med `nil` | Ett värde saknas | Ett API som returnerade `nil`, fel ordning på argument eller returvärden |
| `bad argument #N to '...'` | Fel typ eller värde till en funktion | Funktionens signatur, med skillen `wow-api-lookup` |
| Felet nämner `secret` | Koden räknar, jämför eller testar ett secret value | Skillen `wow-midnight-restrictions` – visa värdet i stället för att räkna på det |
| `ADDON_ACTION_BLOCKED`, `ADDON_ACTION_FORBIDDEN` eller att ett addon försökt anropa en skyddad funktion | Addonkod har rört en skyddad funktion eller en säker ram, ofta i strid | `InCombatLockdown()`, skjut upp till `PLAYER_REGEN_ENABLED`, taint från addonets kod |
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

## 4. Hitta orsaken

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

## 5. Rätta

1. Gör den minsta ändringen som rättar orsaken, inte bara symptomet.
2. Lägg till ett test i testlistan i `AGENTS.md` som fångar felet om det kommer tillbaka.
3. Kör `wow-check`, låt användaren prova i spelet och skriv i `CHANGELOG.md` under
   `## Unreleased`, t.ex. `- Fixed an error when opening the bank.`
4. Släpp en rättningsversion (sista siffran höjs) enligt `wow-release`.
5. Skriv ett kort svar till rapportören som användaren kan lägga upp: tack, vad som var
   fel med en mening, och i vilken version det är rättat.
