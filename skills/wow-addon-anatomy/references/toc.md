# TOC-filen i detalj

Läs den här filen när du skapar eller ändrar en `.toc`-fil. Formatet får ibland nya
möjligheter i en patch – kontrollera mot sidan "TOC format" på warcraft.wiki.gg om du är
osäker.

## Format

- Rader som börjar med `##` är direktiv: `## Namn: värde`.
- Rader som börjar med ett enkelt `#` är kommentarer.
- Övriga rader är filer som ska laddas, relativt addonmappen, i ordning.
- Börja filen med `## Interface:`. Börja inte med en kommentarsrad – i 12.0.7 fanns en
  bugg där alla direktiv hoppades över om första raden var en kommentar.
- Spara helst som UTF-8 utan BOM.

## Vanliga direktiv

| Direktiv | Betydelse |
|---|---|
| `## Interface: 120105` | Klientversionen addonet är byggt för. Flera versioner kan anges kommaseparerade. |
| `## Title: My Addon` | Namnet i addonlistan. |
| `## Notes: ...` | Beskrivning, visas som tooltip i addonlistan. |
| `## Author:` / `## Version:` | Metadata. Läses i koden med `C_AddOns.GetAddOnMetadata(addonName, "Version")`. |
| `## SavedVariables: MyAddonDB` | Globala variabler som sparas per konto. |
| `## SavedVariablesPerCharacter: MyAddonCharDB` | Sparas per karaktär. |
| `## Dependencies: OtherAddon` | Måste laddas före (även `RequiredDeps` eller annat som börjar på `Dep`). |
| `## OptionalDeps: OtherAddon` | Laddas före om det finns installerat. |
| `## LoadOnDemand: 1` | Laddas först när något uttryckligen laddar det. |
| `## IconTexture: ...` | Ikon i addonlistan. |

`120105` är bara ett exempel på formatet (patch 12.1.5). Hämta alltid värdet från den
installerade klienten med `/dump select(4, GetBuildInfo())`.

## Flera klienter

- Klientspecifika TOC-filer: `MyAddon_Mainline.toc` gäller retail, och det finns
  motsvarande suffix för Classic-varianterna. Klienten väljer den mest specifika filen
  och faller annars tillbaka på `MyAddon.toc`. Kontrollera aktuella suffix på wikin.
- Sedan 12.0.7 kan enskilda direktiv villkoras per speltyp, t.ex.
  `## Dep: Addon_X [AllowLoadGameType classic]`.
