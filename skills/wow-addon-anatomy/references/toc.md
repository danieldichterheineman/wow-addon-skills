# TOC-filen i detalj

Läs den här filen när du skapar eller ändrar en `.toc`-fil. Uppgifterna gäller 12.1.5
(november 2026). Formatet får ibland nya möjligheter i en patch – kontrollera mot sidan
"TOC format" på warcraft.wiki.gg om du är osäker.

## Format

- Rader som börjar med `##` är direktiv: `## Namn: värde`.
- Rader som börjar med ett enkelt `#` är kommentarer.
- Övriga rader är filer som ska laddas, relativt addonmappen, i ordning. Bara `.lua`- och
  `.xml`-filer listas. Bilder och ljud listas inte. `Bindings.xml` laddas automatiskt.
- Använd `\` i sökvägar (`Libs\LibStub\LibStub.lua`), som wikin rekommenderar.
- Börja filen med `## Interface:`. Börja inte med en kommentarsrad – i 12.0.7 fanns en
  bugg där alla direktiv hoppades över om första raden var en kommentar.
- En rad får vara högst 1024 tecken. Resten ignoreras utan varning.
- Spara helst som UTF-8 utan BOM.
- `/reload` läser in nya filer och ändrade direktiv. En ny eller omdöpt TOC-fil kräver
  att spelet startas om.

## Vanliga direktiv

| Direktiv | Betydelse |
|---|---|
| `## Interface: 120105` | Klientversionen addonet är byggt för. Flera versioner kan anges kommaseparerade. |
| `## Title: My Addon` | Namnet i addonlistan. `## Title-deDE:` osv. ger översatta namn – lägg dem efter `Title`. |
| `## Notes: ...` | Beskrivning, visas som tooltip i addonlistan. Kan översättas på samma sätt. |
| `## Category: Inventory` | Rubrik i addonlistan (sedan 11.1.0). Använd ett namn från sidan "Addon Categories" på wikin. |
| `## Group: MainAddon` | Visar addonet indraget under ett huvudaddon (sedan 11.1.0). |
| `## Author:` / `## Version:` | Metadata. Läses i koden med `C_AddOns.GetAddOnMetadata(addonName, "Version")`. |
| `## IconTexture: Interface\Icons\...` | Ikon i addonlistan och addonfacket. `## IconAtlas:` är ett alternativ. |
| `## AddonCompartmentFunc: MyAddon_OnClick` | Global funktion som körs vid klick i addonfacket vid minikartan. Den anropas med `(addonName, mouseButton)`. `...FuncOnEnter` och `...FuncOnLeave` finns för hovring. |
| `## SavedVariables: MyAddonDB` | Globala variabler som sparas per konto. |
| `## SavedVariablesPerCharacter: MyAddonCharDB` | Sparas per karaktär. |
| `## LoadSavedVariablesFirst: 1` | Läser in SavedVariables innan någon fil körs (sedan 11.1.5). |
| `## Dependencies: OtherAddon` | Måste laddas före (även `RequiredDeps` eller annat som börjar på `Dep`). |
| `## OptionalDeps: OtherAddon` | Laddas före om det finns installerat. |
| `## LoadOnDemand: 1` | Laddas först när något anropar `C_AddOns.LoadAddOn`. |
| `## LoadWith: OtherAddon` | Laddas när det andra addonet laddas. |
| `## DefaultState: disabled` | Användaren måste själv slå på addonet i listan. |
| `## AllowLoadGameType: standard` / `## ExcludeLoadGameType: vanilla` | Begränsar vilka spelversioner som laddar addonet. |
| `## X-Website: ...` | Egna fält med prefixet `X-`. Läses med `C_AddOns.GetAddOnMetadata`. |

`120105` är bara ett exempel på formatet (patch 12.1.5). Hämta värdet så som
`wow-new-addon/references/interview.md` beskriver.

## Flera klienter

- Klientspecifika TOC-filer heter `MyAddon_<Suffix>.toc`. Klienten väljer först filen för
  den exakta spelversionen, sedan filen för familjen och sist `MyAddon.toc`.
  - Familjer: `_Mainline` (retail och dess varianter, även WoW Forever) och `_Classic`
    (alla Classic-versioner).
  - Exakta spelversioner: `_Standard` (retail, sedan 12.1.5), `_Forever` eller `_Camelot`
    (WoW Forever, sedan 1.60.1, Interface 16001), `_Vanilla`, `_TBC`, `_Wrath`, `_Cata`,
    `_Mists` m.fl. Spelversionen för `AllowLoadGameType` heter `forever` eller `camelot`.
- Ett addon som bara är byggt för retail behöver bara `MyAddon.toc`.
- Enskilda filrader kan villkoras: `StandardOnly.lua [AllowLoadGameType standard]` eller
  `German.lua [AllowLoadTextLocale deDE]`. Sedan 12.0.7 går det också för direktiv, t.ex.
  `## Dep: Addon_X [AllowLoadGameType classic]`.
- Blizzards egna TOC-filer (i `Gethe/wow-ui-source`, kontrollerat i 1.60.1 och 12.1.5)
  använder namnen `standard` (bara retail), `mainline` (familjen: retail och WoW Forever),
  `camelot` (bara WoW Forever) och `classic`, `vanilla`, `tbc`, `wrath`, `cata`, `mists`.
  `[ExcludeLoadGameType camelot]` hoppar över en rad i Forever.
- Filrader kan innehålla variabler som `[Family]` (blir `Mainline` eller `Classic`),
  `[Game]` (spelversionen, t.ex. `Standard`, eller `Camelot` i WoW Forever) och
  `[TextLocale]` (spelets språk), t.ex. `Locales\[TextLocale].lua`.
