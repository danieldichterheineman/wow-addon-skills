---
name: wow-maintain
description: >-
  Vidareutvecklar och underhåller ett befintligt World of Warcraft-addon: nya funktioner
  och ändringar, fel och felrapporter från spelare, uppdatering för en ny patch, och
  sparad data som byter form (migrering) – utan att spelarnas inställningar går
  förlorade. Använd den här skillen när användaren vill lägga till, ändra eller ta bort
  något i ett addon som redan finns, när något har slutat fungera, när en spelare har
  rapporterat ett fel eller önskat något, när en ny patch har kommit, när addonet visas
  som "out of date", när ett addon som inte gjorts med det här pluginet ska tas över,
  när användaren vill ladda ner någon annans addon och ändra det, rädda det eller
  göra en egen version av det, och när addonet ska översättas till spelets språk eller
  få ett språkval – även om användaren bara beskriver vad som ska bli annorlunda.
---

# Vidareutveckla ett addon

Användaren programmerar inte. Ett addon som andra spelare använder måste fortsätta
fungera för dem: deras sparade inställningar får aldrig gå förlorade, och varje ny
version ska vara provad och beskriven i ändringsloggen.

Filer i den här skillen:

| Fil | När du läser den |
|---|---|
| `references/saved-data.md` | Så fort en ändring rör det addonet sparar mellan inloggningar |
| `references/bug-reports.md` | Vid fel, felmeddelanden och felrapporter från spelare |
| `references/patch-update.md` | När spelet har uppdaterats, en ny patch är på väg, eller användaren undrar om något har ändrats i spelet |
| `references/existing-addons.md` | När addonet är gjort av någon annan: licens, nedladdning och valet mellan att ändra direkt, göra en egen kopia eller bygga ett tilläggsaddon |
| `references/translations.md` | När addonet ska översättas, spelaren ska kunna välja språk, eller en text i koden ändras i ett översatt addon |

## 1. Läs in addonet

1. Läs addonets `AGENTS.md`, `CHANGELOG.md` och TOC-filen (version, Interface och
   SavedVariables). Kärnreglerna är redan inlästa, eftersom projektet har en `.toc`-fil.
2. **Är addonet gjort av någon annan** (t.ex. nedladdat från CurseForge): följ
   `references/existing-addons.md` först – licensen och valet av sätt kommer före allt
   annat.
3. **Saknas `AGENTS.md`**: kartlägg addonet först. Läs varje fil i TOC-ordning och skriv
   en `AGENTS.md` utifrån mallen i `../wow-new-addon/assets/AGENTS.md.template`: syfte,
   funktioner, filer, vad som sparas och hur, events, kommandon och en testlista. Visa
   sammanfattningen för användaren.
4. Kör skillen `wow-check` för att se läget innan du ändrar något. Finns `.wow-check/`
   i addonet: kör också `check-game.mjs --fetch`, så vet du om spelet har ändrats sedan
   läget sparades. Finns mappen inte: skapa den enligt `references/patch-update.md`.
5. Använder projektet git: kontrollera att inget är oincheckat. Använder det inte git:
   föreslå `git init` och en första commit, så att varje ändring går att ångra. Fråga
   först.

## 2. Vad gäller det?

| Användaren vill | Gör så här |
|---|---|
| En ny funktion, eller ändra eller ta bort något | Steg 3 |
| Rätta något som inte fungerar, eller svara på en felrapport | `references/bug-reports.md`, sedan steg 4–6 |
| Ändra, rädda eller göra en egen version av någon annans addon | `references/existing-addons.md`, sedan steg 3–6 |
| Uppdatera för en ny patch | `references/patch-update.md`, sedan steg 5–6 |
| Översätta addonet, eller låta spelaren välja språk | `references/translations.md`, sedan steg 4–6 |
| Publicera en ny version | Steg 6 |

## 3. Ändra eller lägg till en funktion

1. **Förstå önskemålet.** Ställ bara de frågor som behövs, med ett rekommenderat svar,
   som i `../wow-new-addon/references/interview.md`. Kommer önskemålet från en spelare:
   användaren bestämmer om det ska göras.
2. **Klassa** den nya eller ändrade funktionen ✅/⚠️/⛔ som i steg 3 i `wow-new-addon`,
   med skillen `wow-midnight-restrictions` för allt som rör strid, instanser och chatt.
3. **Ge ett kort förslag** med vardagliga ord: vad spelaren märker, vilka filer som
   ändras, och om sparad data påverkas. Ändras utseendet: uppdatera eller gör en skiss
   enligt `../wow-new-addon/references/sketches.md` och visa den. Vänta på ett ja.
4. **Sparad data påverkas?** Följ `references/saved-data.md`. En ny inställning med ett
   standardvärde räcker oftast. Ändras eller försvinner något som redan sparas behövs en
   migrering.
5. Gå vidare till steg 4.

## 4. Bygg och granska

1. Gör en sak i taget. Verifiera varje API med skillen `wow-api-lookup`. Rör ändringen
   spelets fönster, säkra knappar, väskor eller bank: läs skillen `wow-combat-and-taint`
   först, och lägg det i spelets kod som ändringen bygger på i `.wow-check/watch.txt`.
2. Kör `wow-check` och rätta det den hittar. `check-game.mjs` visar om något nytt som
   addonet använder saknas i spelversionen; spara läget med `--save` när ändringen är
   klar.
3. Uppdatera `AGENTS.md`: funktionslistan, beslut med datum, avsnittet Sparad data och
   testlistan (lägg till ett test för varje ny funktion och varje rättat fel).
4. Skriv ändringen i `CHANGELOG.md` under rubriken `## Unreleased` överst, på engelska och
   med ord som spelare förstår. Rubriken byts mot versionsnumret när versionen släpps.
5. Använder projektet git: committa med ett tydligt meddelande. Pusha bara efter ett ja.

## 5. Testa i spelet

Följ `../wow-new-addon/references/test-loop.md`: be om en skärmbild när utseendet har
ändrats, och jämför den med skissen. Be användaren göra `/reload` och prova:
- det som är nytt eller rättat
- resten av testlistan i `AGENTS.md`, så att inget annat har gått sönder
- med de sparade inställningarna från förra versionen, om sparad data påverkas (se
  `references/saved-data.md`)
- i strid, för allt som är ⚠️

Vänta på återkoppling innan du drar slutsatser.

## 6. Släpp en ny version

Om addonet är publicerat, följ steg 9 i skillen `wow-release`. Välj versionsnummer så
här:

| Ändringen | Exempel |
|---|---|
| Bara rättningar | `1.2.0` → `1.2.1` |
| Nya funktioner, inget försvinner | `1.2.1` → `1.3.0` |
| Något försvinner eller beter sig helt annorlunda | `1.3.0` → `2.0.0` – förklara tydligt i ändringsloggen |

Samla gärna flera små ändringar i en version. CurseForge tillåter inte uppdateringar
som knappt ändrar något.
