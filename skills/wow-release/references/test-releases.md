# Testversioner före publiceringen

Före den första publiceringen behöver addonet ofta provas på en annan dator, av en vän
eller av användaren själv på en annan dator. Lägg då en testversion som förhandsversion
(pre-release) under Releases i addonets GitHub-repo. Där finns zip-filen kvar med sin
ändringslogg, och testaren laddar ner den från en länk.

Fråga först. En release på GitHub är offentlig om repot är publikt, och syns för alla med
åtkomst om det är privat.

## Så gör du

1. **Kontrollera**: `wow-check` ger inga fel, och allt är committat och pushat (fråga före
   push).
2. **Bygg zip-filen**: `node "<wow-release-mappen>/scripts/package-addon.mjs" "<addonmapp>"`.
   Versionen i zip-filens namn kommer från TOC-filen.
3. **Döp om kopian** efter testversionen, så att testarna ser vilken de har:
   `cp ".release/<Addon>-<version>.zip" "<tillfällig mapp>/<Addon>-<version>-alpha1.zip"`.
4. **Skapa förhandsversionen** med en tagg som har `alpha` i namnet:

   ```bash
   gh release create v<version>-alpha1 "<tillfällig mapp>/<Addon>-<version>-alpha1.zip" \
     --prerelease --target main --title "<Titel> <version>-alpha1" --notes-file "<anteckningar>.md"
   ```

   Anteckningarna: vad som är nytt sedan förra testversionen och vad testaren ska prova,
   på svenska eller engelska efter vem som testar.
5. **Kontrollera** att filen kom fram oskadd: `gh release download v<version>-alpha1
   --dir "<annan tillfällig mapp>"` och jämför `shasum -a 256` för båda filerna.
6. **Skicka zip-filen** till användaren (t.ex. med verktyget för att skicka filer) och
   ge länken till releasen.
7. **Skriv i addonets `AGENTS.md`** (avsnittet Publicering) vilka testversioner som finns.

Testaren packar upp zip-filen i spelets `Interface/AddOns` (`_retail_`, `_classic_era_`,
`_forever_` …), så att mappen heter exakt som addonet.

## Bra att veta

- Höj inte `## Version:` för varje testversion. Testversionerna heter `alpha1`, `alpha2`
  osv. efter versionen som ska släppas.
- **Automatisk publicering**: mallens `.github/workflows/release.yml` startar bara för
  rena versionstaggar (`vN.N.N`). Testtaggar som `v1.1.0-alpha1` startar ingenting och
  laddas inte upp till CurseForge, så förhandsversionerna görs för hand som ovan. Bara om
  filtret har ändrats till `'**'` blir alpha- och beta-taggar CurseForge-filer. Fråga alltid
  innan en tagg pushas. Se "Två spår på GitHub" i `automation.md`.
- **Två spår**: förhandsversioner (testare) och riktiga versioner (spelare) ligger på samma
  sida, Releases. GitHubs "Latest" pekar alltid på den senaste riktiga versionen.
- **Felrapporter från testare**: be om raden som addonet skriver i chatten, eller om
  `/console scriptErrors 1` och en skärmbild av felrutan. Se
  `../../wow-maintain/references/bug-reports.md`.
