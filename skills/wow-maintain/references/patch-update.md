# Uppdatera för en ny patch

Varje större patch ändrar Interface-numret, och ofta också API:er och
Midnight-restriktionerna. Ett addon med gammalt Interface-nummer visas som "out of date"
och laddas bara om spelaren kryssar i "Load out of date AddOns". Ett addon som använder
ett borttaget API ger Lua-fel.

## 1. Ta reda på vad som har ändrats

1. **Det nya Interface-numret**: hämta det som `../wow-new-addon/references/interview.md`
   beskriver.
2. **API-ändringarna**: läs sidan `Patch_<version>/API_changes` på warcraft.wiki.gg för
   varje patch sedan förra uppdateringen. Där står vad som lagts till, ändrats och tagits
   bort, och Blizzards egna anteckningar till addonutvecklare.
3. **Blizzards övergångsfiler**: i GitHub-repot `Gethe/wow-ui-source` (gren `live`) ligger
   `Interface/AddOns/Blizzard_Deprecated/`. Där finns gamla funktionsnamn som fortfarande
   fungerar en tid. Ett API som bara finns där kommer att tas bort – byt det nu.
   Exempel: `GetAddOnMetadata` blev föråldrad i 10.1.0 och togs bort helt i 11.0.2.
4. **Med wow-MCP:n**: `wow_api_diff` visar skillnaderna direkt.

## 2. Kontrollera addonet

1. Kör `wow-check` med `--apis`. Skriptet listar varje API, Blizzard-tabell och event
   som addonet använder, och varnar redan för API:er som är borttagna i retail.
2. Jämför listan med ändringarna från steg 1, och kontrollera varje API som berörs med
   `wow-api-lookup`.
3. Gå igenom alla funktioner som är ⚠️ i `AGENTS.md` mot skillen
   `wow-midnight-restrictions` och patchens anteckningar – restriktionerna ändras ofta.
4. Rätta det som behövs, en sak i taget.

## 3. Uppdatera och testa

1. Byt `## Interface:` i varje TOC-fil. Stöder addonet flera spelversioner i samma TOC,
   byt bara det värde som gäller den nya patchen.
2. Skriv i `AGENTS.md` var numret kom ifrån.
3. Låt användaren prova hela testlistan i spelet.
4. **Före patchen** (valfritt): har användaren tillgång till testservern (PTR) kan addonet
   provas där innan patchen kommer. PTR-klienten har en egen spelmapp med egen
   `Interface/AddOns`. Använd i så fall testserverns Interface-nummer.

## 4. Släpp versionen

Skriv t.ex. `- Updated for patch 12.2.0.` i `CHANGELOG.md` och släpp versionen enligt
steg 9 i `wow-release`. Är det bara Interface-numret som ändrats räcker en
rättningsversion (sista siffran höjs).
