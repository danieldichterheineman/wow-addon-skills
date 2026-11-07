# CurseForge för WoW-addons

Uppgifterna är hämtade i november 2026 från CurseForges supportsidor, villkor och blogg
samt från källkoden till BigWigs packager. CurseForge ändrar ibland sina regler – läs
"Moderation Policies" på support.curseforge.com om något verkar ha ändrats.

## Villkor

- Författaren måste vara myndig och godkänna CurseForges **Mod Authors Terms**.
  Författaren behåller äganderätten till addonet men ger CurseForge (Overwolf) rätt att
  lagra, sprida och visa det.
- Förbjudet enligt villkoren: skadlig kod, intrång i andras upphovsrätt eller varumärken,
  och att kopiera kod, text eller design från andra CurseForge-projekt. Krav på
  attribution i öppen källkod ska följas.
- **Premium Mods, early access och CurseForge Pro** finns, men för WoW-addons strider
  betalfunktioner mot Blizzards policy. Använd dem aldrig.
- **Rewards Program**: CurseForge delar ut poäng till författare (18 år eller äldre) som
  kan lösas in mot pengar eller presentkort. Spelarna betalar ingenting, och det är
  vanligt bland WoW-författare. Användaren väljer själv om de vill gå med, under
  inställningarna för Rewards Program i Authors Console.
- CurseForge ordnar ibland tävlingar för WoW-addons, t.ex. Midnight-tävlingen 2026
  (avslutad).

## Modereringsregler

Varje nytt projekt och varje ny fil granskas, med både automatiska och manuella
kontroller. CurseForge granskar omkring 2 000 nya projekt i veckan, så det kan dröja
några dagar. Det finns inga särskilda regler för WoW – de allmänna gäller:

| Del | Regel |
|---|---|
| Namn | Unikt och på engelska. Inget spelnamn ("WoW", "Warcraft"), ingen kategori eller klass ("Addon", "Mod") och inga versionsnummer. Inte för långt. |
| Logga (avatar) | Egen kvadratisk PNG, minst 400×400 pixlar. Inte enfärgad eller en enkel gradient, inte en befintlig logga eller spelgrafik, inget upphovsrättsskyddat. Undvik WebP. |
| Sammanfattning | En mening om vad addonet gör, inte vem som gjort det. Inte kopierad från beskrivningen. Visas i sökresultaten. |
| Beskrivning | Konkret: vad addonet gör, hur det används, vad som skiljer det från liknande addons. Engelska först om det finns översättningar. Inga textväggar och inga versaler i onödan. Det här är den vanligaste orsaken till att projekt skickas tillbaka. |
| Länkar | Inga nedladdningslänkar till andra sidor. Donationslänkar och egna webbplatser bara längst ned, efter beskrivningen, i rimlig storlek. Gör inte reklam för funktioner som kräver donation. |
| Upphovsrätt | Andras bilder, kod eller musik kräver licens eller uttryckligt tillstånd, och ska krediteras. |
| Forks | Kontrollera att originalets licens tillåter det, kreditera och länka originalet, och beskriv vad som är ändrat. Utan licens gäller "All Rights Reserved". |
| Uppdateringar | Varje fil ska ha en ändringslogg. Inga uppdateringar som knappt ändrar något, inga likadana projekt och inga omladdningar utan ändringar. |
| Avslag | Ta aldrig bort och ladda upp projektet igen. Rätta det som efterfrågas, eller överklaga via ett supportärende – vänligt. |
| AI-bilder | Skärmbilder som är ändrade med AI och kan ge fel bild av addonet ska ha en tydlig märkning. |
| Återkoppling | En kanal för felrapporter och idéer rekommenderas starkt, t.ex. kommentarerna eller GitHub Issues. |

Användaren måste dessutom följa Blizzards policy och användarvillkor – CurseForge
kräver att projekt följer spelutvecklarens regler.

## Fälten när projektet skapas

| Fält | Värde |
|---|---|
| Game | World of Warcraft |
| Name | Se namnreglerna ovan |
| Summary | En mening |
| Class | Addons |
| Main category | En kategori ur listan nedan |
| Additional categories | Högst fyra. Orelaterade kategorier kan göra att projektet skickas tillbaka. |
| Logo | Se reglerna för logga ovan |
| Allow Comments | På (rekommenderas). Stängs de av ska beskrivningen länka till en annan kanal. |
| Experimental | Av – experimentella projekt syns inte i CurseForge-appen |
| Text editor | WYSIWYG, eller Markdown om beskrivningen klistras in från `README.md` |
| Description | Innehållet i `README.md` |
| License | MIT License, eller det användaren valt |

Efter att projektet skapats finns också: bilder (rekommenderas: skärmbilder från spelet
med addonet påslaget), källkodslänk (t.ex. GitHub), felrapportering, donationsmetod och
medlemmar.

## Kategorier för WoW-addons på CurseForge

CurseForges kategorier är inte samma som TOC-filens `## Category:`. Listan kommer från
filtret på curseforge.com/wow (november 2026) och kan ha fler kategorier än dessa.

Achievements · Action Bars · Artwork · Auction & Economy · Audio & Video ·
Bags & Inventory · Boss Encounters · Buffs & Debuffs · Camping · Chat & Communication ·
Class (med en underkategori per klass) · Combat (Caster, Damage Dealer, Healer, Tank) ·
Companions (Battle Pets) · Data Export · Development Tools · Garrison · Guild · Housing ·
Libraries · Mail · Map & Minimap · Minigames · Miscellaneous ·
Plugins (Data Broker, FuBar, Titan Panel) · Professions (en underkategori per yrke) ·
PvP (Arena, Battleground) · Quests & Leveling · Roleplay (Transmogrification) · Tooltip ·
Twitch Integration · Unit Frames (HUDs, Raid Frames)

Förslag utifrån TOC-kategorin:

| `## Category:` | CurseForge |
|---|---|
| Action Bars | Action Bars |
| Auctions | Auction & Economy |
| Buffs & Debuffs | Buffs & Debuffs |
| Chat | Chat & Communication |
| Collections | Achievements, Companions eller Transmogrification |
| Combat | Combat |
| Data Broker | Plugins → Data Broker |
| Development Tools | Development Tools |
| Dungeons & Raids | Boss Encounters |
| Housing | Housing |
| Inventory, Loot, Equipment | Bags & Inventory |
| Libraries | Libraries |
| Map | Map & Minimap |
| Media | Artwork eller Audio & Video |
| Minigames | Minigames |
| Pet Battles | Companions → Battle Pets |
| Professions | Professions |
| PvP | PvP |
| Quests | Quests & Leveling |
| Roleplay | Roleplay |
| Unit Frames | Unit Frames |
| Övriga | Miscellaneous, eller Tooltip om addonet främst ändrar tooltips |

## Filen

- En äkta `.zip`-fil (inte en omdöpt `.rar` eller `.7z`), mindre än 2 GB.
- Addonmappen ska ligga direkt i zip-filen: `BagCounter-1.0.0.zip` → `BagCounter/…`. En
  extra mapp runt om gör att addonet inte laddas efter installation.
- Display name är valfritt, men ge varje fil ett eget namn, t.ex. `BagCounter 1.0.0`.
- Release type:
  - **Release** – det vanliga. Laddas ner av alla i CurseForge-appen.
  - **Beta** – bara för den som valt att få betaversioner.
  - **Alpha** – bara för den som valt att få alfaversioner.
  - Projektet syns i CurseForge-appen först när det har minst en Release-fil.
- Game version: en eller flera, t.ex. `12.1.5` för Interface `120105`.
- Related projects: Required Dependency (laddas ner automatiskt), Optional Dependency,
  Embedded Library, Incompatible och Tool.
- Filen kan släppas direkt efter godkännandet eller vid en vald tidpunkt.

## Upload API:t

API:t för författare används av BigWigs packager och kan användas direkt. Dokumentationen
heter "CurseForge API" på support.curseforge.com.

- **Adress för WoW**: `https://wow.curseforge.com`
- **Nyckel**: skapas av användaren på `https://authors.curseforge.com/#/settings/api-tokens`.
  Skickas i headern `X-Api-Token` (eller som parametern `token`). Utan nyckel svarar
  API:t med 401.
- **Spelversioner**: `GET /api/game/versions` enligt dokumentationen. Packagern använder
  `GET /api/game/wow/versions`. Svaret är en lista med `id`, `gameVersionTypeID`, `name`
  (t.ex. `12.1.5`) och `slug`. Versionstyperna (`gameVersionTypeID`) enligt packagern:
  retail `517`, Classic Era `67408`, TBC `73246`, Wrath `73713`, Cata `77522`,
  Mists `79434`, Titan `81212`, Forever `88568`.
- **Ladda upp**: `POST /api/projects/{projectId}/upload-file`, multipart med fälten
  `metadata` (JSON) och `file`. Svar: `{ "id": <filens id> }`.

  | Fält i `metadata` | Värde |
  |---|---|
  | `changelog` | Text |
  | `changelogType` | `text`, `html` eller `markdown` (standard `text`) |
  | `displayName` | Valfritt namn på filen |
  | `gameVersions` | Lista med versionernas `id` från versionslistan |
  | `releaseType` | `alpha`, `beta` eller `release` |
  | `isMarkedForManualRelease` | `true` om filen ska släppas för hand efter godkännandet |
  | `relations.projects` | Lista med `{ "slug": ..., "type": ... }`, där `type` är `embeddedLibrary`, `incompatible`, `optionalDependency`, `requiredDependency` eller `tool` |

- **Ändra en fil**: `POST /api/projects/{projectId}/update-file` med `fileID` och de fält
  som ska ändras.
- **Översättningar** (bara WoW): `GET /api/projects/{projectId}/localization/export` och
  `POST /api/projects/{projectId}/localization/import`. Packagerns nyckelord
  `@localization(...)@` hämtar översättningarna när zip-filen byggs. Bara aktuellt om
  användaren vill låta andra översätta addonet på CurseForge.

## Core API:t – behövs inte för att publicera

`https://api.curseforge.com` (headern `x-api-key`) är till för appar som läser
CurseForges katalog: spel, kategorier, sökning, projekt, filer och nedladdningslänkar.
Nyckeln kräver en ansökan som CurseForge granskar, och villkoren ("3rd Party API Terms")
tillåter bara appar som tillför något eget. Använd det inte för att publicera.
