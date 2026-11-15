# Uppdatera för en ny patch

Varje uppdatering av spelet kan ändra API:er, spelets egna fönster och
Midnight-restriktionerna, och större patchar ändrar Interface-numret. Ett addon med
gammalt Interface-nummer visas som "out of date" och laddas bara om spelaren kryssar i
"Load out of date AddOns". Ett addon som använder något som tagits bort ger Lua-fel.

Målet är att bara behöva läsa det som faktiskt har ändrats. Därför sparar addonet ett
läge i `.wow-check/`: fingeravtryck av allt i spelets kod som addonet använder eller
bygger på. Efter en uppdatering jämför ett skript läget med spelets nya kod.

## 1. Kör patchkontrollen

```bash
node "<pluginet>/skills/wow-check/scripts/check-game.mjs" "<addonmapp>" --fetch
```

`--fetch` hämtar spelets senaste källkod (GitHub-repot `Gethe/wow-ui-source`, som brukar
uppdateras inom ett dygn efter varje bygge). Skriptet och alla flaggor beskrivs i
`../../wow-check/SKILL.md`, avsnitt 2.

| Rapporten säger | Gör så här |
|---|---|
| "Inget nytt i spelet sedan läget sparades" | Ingenting. Spelet har inte uppdaterats. |
| "Spelet har uppdaterats, men inget av det addonet bygger på har ändrats" | Kör igen med `--save` och checka in. Gå till steg 3 om Interface-numret har ändrats. |
| ✖ SAKNAS | Något addonet använder är borta eller omdöpt. Måste rättas – steg 2. |
| ⚠ DEFINITIONEN ÄR BORTA | Namnet nämns fortfarande, men koden eller dokumentationen är borta. Ofta ett API som är på väg bort. Slå upp det med `wow-api-lookup`. |
| ⚠ ÄNDRAT I SPELET | Läs varje ändring (raderna med `-` och `+`) och bedöm – steg 2. |
| ℹ Ändrad kod i funktioner som addonet bara anropar | Oftast ofarligt. Läs med `--full` om funktionen är central för addonet. |
| ℹ BARA I SPELETS EGNA ANROP | Metoden står inte i Blizzards dokumentation, men spelets kod anropar den – den finns. Inget att göra. |
| "Spelet är version X (Interface N), men TOC-filen har M" | Interface-numret ska bytas – steg 3. |

**Saknas `.wow-check/`** (ett äldre addon, eller ett som inte gjorts med pluginet): kör
skriptet en gång för att se att allt finns, skriv `watch.txt` (se nedan) och spara med
`--save`. Då är läget det bygge som kontrollerades – ändringar före det syns inte, så läs
också steg 4 den första gången.

**Bevakningslistan** (`.wow-check/watch.txt`) är det som gör kontrollen träffsäker. Där
står det addonet bygger på utan att anropa det: fönster som addonet ordnar om, funktioner
som en egen knapp förlitar sig på, mallar vars inre funktioner addonet anropar. Gå igenom
addonets `AGENTS.md` ("Så fungerar det", ⚠️-funktionerna) och koden (varje
`hooksecurefunc`, `HookScript` och varje av spelets ramar som addonet rör) och lägg in det
som saknas. En hel fil eller mapp går bra när addonet bygger på mycket i den.

## 2. Bedöm och rätta

För varje ✖ och ⚠:

1. **Läs skillnaden.** Rapporten visar funktionens namn, filen och raderna som ändrats.
   Hela ändringen mellan två byggen finns på adressen som rapporten skriver ut
   (`github.com/Gethe/wow-ui-source/compare/…`).
2. **Fråga vad addonet antar.** Raden i `watch.txt` säger varför saken bevakas. Stämmer
   antagandet fortfarande? En ny rad i en funktion som addonet hakar på spelar oftast
   ingen roll; ett nytt argument, en ny ordning på anropen eller ett omdöpt fält gör det.
3. **Slå upp ersättaren** med `wow-api-lookup` när något är borta.
4. **Rätta en sak i taget**, och kör `check-addon.mjs` efter varje.
5. **Gå igenom alla ⚠️-funktioner** i `AGENTS.md` mot skillen `wow-midnight-restrictions`
   och `wow-combat-and-taint` när ändringen rör strid, säkra ramar eller spelets fönster.
6. **Skriv i `AGENTS.md`** vad som ändrades i spelet och vad addonet gör nu, med bygget
   och datum.

## 3. Uppdatera och testa

1. Byt `## Interface:` i varje TOC-fil när spelets version har ändrats. Stöder addonet
   flera spelversioner i samma TOC, byt bara det värde som gäller den nya patchen. Hämta
   numret som `../../wow-new-addon/references/interview.md` beskriver, och skriv i
   `AGENTS.md` var det kom ifrån.
2. Låt användaren prova i spelet: först det som rör de ändrade delarna, sedan resten av
   testlistan. Vänta på svar.
3. Kör `check-game.mjs` med `--save` och checka in `.wow-check/game-baseline.json`
   tillsammans med rättelserna. Spara inte läget förrän ändringarna är genomgångna –
   annars försvinner de ur nästa rapport.
4. **Före patchen** (valfritt): har användaren tillgång till testservern (PTR) kan addonet
   provas där innan patchen kommer. PTR-klienten har en egen spelmapp med egen
   `Interface/AddOns`. Använd i så fall testserverns Interface-nummer.

## 4. Det skriptet inte ser

Skriptet läser Blizzards Lua, XML och API-dokumentation. Det ser inte:

- **Ändrat beteende i spelets motor**: ett API som har samma signatur men gör något annat,
  nya secret values, nya spärrar. Läs sidan `Patch_<version>/API_changes` på
  warcraft.wiki.gg för större patchar – där står också Blizzards egna anteckningar till
  addonutvecklare.
- **Spelets data**: bilder (atlasnamn), föremål, typer och texter. Sådant syns i spelet.
- **Funktioner på väg bort**: `Interface/AddOns/Blizzard_Deprecated/` i källkoden har
  gamla funktionsnamn som fortfarande fungerar en tid. Ett API som bara finns där kommer
  att tas bort – byt det nu. Exempel: `GetAddOnMetadata` blev föråldrad i 10.1.0 och togs
  bort helt i 11.0.2.
- **Det som inte står i `watch.txt`.** Hittar ni ett fel i spelet efter en patch som
  kontrollen inte varnade för: lägg till det addonet byggde på i `watch.txt`, så fångas
  det nästa gång.

Med wow-MCP:n visar `wow_api_diff` också skillnader mellan spelversioner.

## 5. Släpp versionen

Skriv t.ex. `- Updated for patch 12.2.0.` i `CHANGELOG.md` och släpp versionen enligt
steg 9 i `wow-release`. Är det bara Interface-numret som ändrats räcker en
rättningsversion (sista siffran höjs).
