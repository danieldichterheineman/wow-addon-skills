# Automatisk publicering med GitHub Actions

När automatiken är på släpps en ny version så här: du skriver ändringsloggen, och när
användaren säger ja skapar du en versionstagg (t.ex. `v1.1.0`) och pushar den. GitHub
bygger då zip-filen med BigWigs packager och laddar upp den till CurseForge. Användaren
behöver inte ladda upp något själv. Arbetsflödet lägger också en release med zip-filen och
ändringsloggen på GitHub.

Mallen startar bara för **rena versionstaggar** (`v1.1.0`). Testversioner (`v1.1.0-alpha1`)
läggs för hand som förhandsversioner på GitHub (se "Två spår på GitHub" nedan och
`test-releases.md`) och går inte till CurseForge.

Förutsättningar: projektet finns på CurseForge (den första filen kan ha laddats upp för
hand), användaren har ett GitHub-konto och `gh` är inloggat (`gh auth status`).

Uppgifterna gäller BigWigs packager v2 (release v2.7.0, november 2026). Kontrollera
packagerns README och wiki om något inte stämmer.

## 1. Lägg addonet i git och på GitHub

Hoppa över det som redan är gjort.

1. Skapa `.gitignore` från `assets/gitignore.template`. Den håller zip-filer och
   hemligheter utanför git.
2. `git init -b main`, `git add -A` och en första commit.
3. **Fråga användaren** om repot ska vara privat eller offentligt och om du får skapa
   det. Båda fungerar: Blizzards krav på läsbar kod uppfylls redan av att zip-filen
   innehåller koden. Privata repon har en månadsgräns för GitHub Actions i gratisplanen,
   som räcker gott för addons.
4. Skapa repot: `gh repo create <AddonName> --private --source . --push` (eller
   `--public`).

## 2. Lägg till filerna för paketeringen

| Fil | Mall | Vad den gör |
|---|---|---|
| `.pkgmeta` | `pkgmeta.template` | Säger vad paketet heter, vilka filer som utesluts och att `CHANGELOG.md` är ändringsloggen |
| `.github/workflows/release.yml` | `release.yml.template` | Kör packagern på GitHub när en tagg pushas. Byt `{{ADDON_NAME}}` mot addonets namn. |
| `.github/workflows/package-check.yml` | `package-check.yml.template` | Provbygge som startas för hand och inte laddar upp något (se "Prova bygget utan att ladda upp") |

Ändra sedan i TOC-filen:

- **Versionen** – välj ett av två sätt:
  - **Ett fast nummer** (`## Version: 1.1.0`, rekommenderas): du höjer numret före varje
    version, och kontrollsteget i arbetsflödet stoppar körningen om taggen inte stämmer med
    det. Då fungerar `package-addon.mjs` och `wow-check --release` som förut, och spelet
    visar rätt nummer även när du kör från projektmappen.
  - **`## Version: @project-version@`**: packagern ersätter den med taggens namn, så att
    numret aldrig kan bli fel. Ta då bort kontrollsteget i arbetsflödet. Zip-filer byggs
    inte längre för hand (`package-addon.mjs` stannar med ett meddelande), eftersom
    TOC-filen annars visar texten `@project-version@` i spelet – också när du kör från
    projektmappen.
- `## X-Curse-Project-ID: <id>` – om raden inte redan finns.

Kör `wow-check --release` och committa. Fråga innan du pushar.

## 3. Låt användaren lägga in nyckeln

Gå igenom stegen med användaren. Be aldrig om nyckeln i chatten.

1. Öppna `https://authors.curseforge.com/#/settings/api-tokens` och skapa en nyckel, t.ex.
   med namnet "GitHub <AddonName>". Kopiera den.
2. Öppna repot på GitHub → Settings → Secrets and variables → Actions → New repository
   secret.
3. Name: `CF_API_TOKEN`. Secret: den kopierade nyckeln. Spara.

`GITHUB_TOKEN` skapas automatiskt av GitHub och behöver inte läggas in. Arbetsflödet
använder den för att också lägga zip-filen som en release på GitHub.

## 4. Släpp en version

1. Lägg till versionen överst i `CHANGELOG.md` och committa.
2. **Fråga användaren**: "Ska jag släppa version 1.1.0 nu? Den laddas upp till CurseForge
   direkt."
3. Skapa en annoterad tagg och pusha den:

   ```bash
   git push
   git tag -a v1.1.0 -m "v1.1.0"
   git push origin v1.1.0
   ```

4. Följ körningen: `gh run list --limit 1`, sedan `gh run watch <id>`. När den är klar:
   kontrollera att filen syns under Files på CurseForge (den granskas först).

5. Läs loggen, inte bara den gröna bocken: `gh run view <id> --log` ska ha raden
   `Uploading ... to https://wow.curseforge.com/projects/<id>` följd av `Success!`. Säg till
   användaren vad du inte kan se härifrån: om filen redan är godkänd och synlig.

**Det här gör uppladdningen, och det här gör den inte** (Tidy Pack 1.0.1, 2026-11-10):

| | |
|---|---|
| Filen och spelversionen | laddas upp |
| Ändringsloggen | laddas upp – hela `CHANGELOG.md`, om `.pkgmeta` har `manual-changelog` |
| Filens namn på CurseForge | sätts av `-n` (se nedan) |
| Summary, Description, bilder, Source och Issues | **ändras inte** – användaren klistrar själv in nya `README.md` |
| Granskning | varje ny fil granskas ("Processing"), även i ett godkänt projekt |

**Filens namn.** Utan flaggan `-n` heter filen taggen och speltypen, t.ex. `v1.0.1-forever`
(zip-filen `TidyPack-v1.0.1-forever.zip`). Mallen sätter därför
`-n "<Addon>-<version>:<Addon>-<version>"` – delen före kolon är zip-filens namn, delen efter
är namnet som visas på CurseForge. Versionen läses ur TOC-filen i kontrollsteget, eftersom
packagerns egen `{project-version}` är taggen med sitt `v`. Ett mellanslag i visningsnamnet
blir ett understreck (`TidyPack_1.0.1`), så använd bindestreck. Namnet på en fil som redan
laddats upp kan användaren byta för hand (Display name); zip-filens namn går inte att ändra.
Provbygget visar båda namnen i loggen: `Creating archive: TidyPack-1.0.1.zip (TidyPack-1.0.1)`.

Taggens namn styr filtypen. Med mallens filter (`vN.N.N`) startar bara den första raden;
byt filtret till `'**'` om taggar med alpha och beta också ska laddas upp till CurseForge
(packagern markerar då också GitHub-releasen som förhandsversion):

| Taggen innehåller | Filtyp på CurseForge |
|---|---|
| varken "alpha" eller "beta", t.ex. `v1.1.0` | Release |
| "beta", t.ex. `v1.1.0-beta1` | Beta |
| "alpha", t.ex. `v1.1.0-alpha1` | Alpha |

Commits utan tagg byggs inte av arbetsflödet, eftersom det bara startar för taggar.

## Två spår på GitHub: testversioner och riktiga versioner

Båda ligger i samma repo, på samma sida (Releases). En release kan markeras som
förhandsversion (pre-release), och det är skillnaden mellan spåren:

| Spår | Tagg | Skapas av | Till CurseForge? |
|---|---|---|---|
| Riktiga versioner | `v1.1.0` | Arbetsflödet, som lägger releasen med zip-filen på GitHub och laddar upp till CurseForge | Ja |
| Testversioner | `v1.1.0-alpha1` | Du, med `gh release create … --prerelease` (se `test-releases.md`) | Nej, med mallens filter |

- GitHubs märke "Latest" och adressen `…/releases/latest` pekar alltid på den senaste
  riktiga versionen, aldrig på en förhandsversion. Ett repo som bara har förhandsversioner
  svarar "Not Found" på `releases/latest` (kontrollerat).
- Låt arbetsflödet skapa riktiga releaser: skapa taggen med `git tag -a` och `git push`, inte
  med `gh release create`. Packagern ersätter texten och zip-filen i en release som redan
  finns för taggen.
- Vill du hellre ha ett enda arbetsflöde för båda spåren: byt filtret till `'**'`. Då blir
  också alpha- och beta-taggar CurseForge-filer (Alpha och Beta), och packagern markerar
  GitHub-releasen som förhandsversion. Det kräver att projektet redan är godkänt och att
  testarna vet att Alpha-filer finns.

## Prova bygget utan att ladda upp

Gör det före första släppet, så att zip-filen blir rätt.

**Enklast: på GitHub.** Lägg `package-check.yml` (från mallen) i repot, pusha (fråga först) och
starta den: `gh workflow run package-check.yml --ref main`, sedan `gh run watch <id>`.
Inget behöver installeras. Flaggan `-d` hoppar över uppladdningen och ingen nyckel skickas med,
så ingenting kan laddas upp. Zip-filen sparas som en nedladdningsbar fil (`gh run download
<id> -n <Addon>-package-check`).

- Läs i loggen: `Current version`, `Build type` och `Game version`. Provet för Tidy Pack gav
  `1.60.1` (WoW Forever, ur `## Interface: 16001`) och byggtypen `version-forever`.
- Byggtypen följer taggen: en ren `vN.N.N` ger Release, annars Alpha eller Beta. Körs provet
  på en commit efter en alpha-tagg (`git describe`) blir det Alpha; det ändras inte av
  arbetsflödet utan av vad som är närmast föregående tagg.
- Zip-filen heter `<Addon>-<tagg>-forever.zip` för Forever (suffixet följer spelversionen).
- **Jämför** den med zip-filen från `package-addon.mjs`: samma filer, och byte för byte lika
  när flaggan `-u` används. Utan `-u` skriver packagern Windows-radslut (CRLF) i alla
  textfiler. Spelet läser båda, men `-u` gör att spelare får samma filer som du provat.
- `upload-artifact` hoppar över dolda mappar som standard, och `.release` är en dold mapp.
  Utan `include-hidden-files: true` blir artefakten tom ("No files were found") fast bygget
  lyckades.

**Alternativ: på Macen.**

1. **bash 4.3 eller nyare krävs.** Macens egen bash är 3.2, och skriptet stannar då med
   "bash version 4.3 or above is required". `brew install bash` ger en nyare i
   `/opt/homebrew/bin/bash`. Det ändrar datorn, så fråga först.
2. **Hämta skriptet bara efter ett ja**: `release.sh` ur BigWigsMods/packager, i samma
   version som arbetsflödet kör (en tagg som `v2.7.0`), till en ny, tom mapp. Läs igenom det
   innan det körs: det ska bara tala med CurseForge, Wago, WoWInterface och GitHub, och bara
   radera i sin egen byggmapp. Kör det aldrig som `curl … | bash`.
3. **Kör i projektmappen**, med den nya bash:
   `/opt/homebrew/bin/bash <mapp>/release.sh -d -r <utmapp>`. `-d` hoppar över uppladdningen
   och `-r` flyttar byggmappen, så att den inte krockar med `.release/`. Jämför filerna i
   zip-filen med den som `package-addon.mjs` bygger.
4. **Spelversionen** läser packagern ur `## Interface:` i TOC-filen: `16xxx` blir WoW Forever
   (spelversionstyp `88568`), annars retail eller Classic efter numret. Provkörningen visar
   vilken typ det blev.

Uppladdning med API:t till ett projekt som ännu inte är godkänt är inte verifierad. Vänta
med första riktiga taggen tills projektet är godkänt, om du inte provar och ser vad som
händer.

## Felsökning

Läs loggen med `gh run view <id> --log-failed`.

| Fel i loggen | Orsak och åtgärd |
|---|---|
| Inget laddas upp till CurseForge, men körningen lyckas | `CF_API_TOKEN` saknas som hemlighet, eller `## X-Curse-Project-ID` saknas i TOC-filen |
| `401` | Nyckeln är fel eller borttagen – låt användaren skapa en ny och byta ut hemligheten |
| `Error! No project for "..." found.` (404) | Fel projekt-id i TOC-filen |
| `Resource not accessible by integration` | GitHub-nyckeln får inte skriva. Settings → Actions → General → Workflow permissions → Read and write permissions |
| `No CurseForge game version match` | Interface-numret matchar ingen version på CurseForge än – kontrollera numret, eller vänta tills CurseForge har lagt in den nya patchen |
| `The tag is v1.1.0, but … says version …` | Kontrollsteget stoppade körningen: taggen stämmer inte med `## Version:` i TOC-filen. Inget har laddats upp. Höj numret, committa och skapa taggen igen (ta bort den felaktiga taggen först, med användarens ja) |
| Ändringsloggen saknas eller är fel | `.pkgmeta` pekar inte på `CHANGELOG.md`, eller filen heter något annat |

## Mer som packagern kan

- **Wago Addons och WoWInterface**: lägg till `## X-Wago-ID:` eller `## X-WoWI-ID:` i
  TOC-filen och hemligheterna `WAGO_API_TOKEN` eller `WOWI_API_TOKEN`, och lägg till dem
  under `env:` i arbetsflödet. Användaren skapar nycklarna på respektive webbplats.
- **Nyckelord i koden**: `@project-version@` blir versionen. Kod mellan `--@debug@` och
  `--@end-debug@` kommenteras bort i paketet, och kod mellan `--@do-not-package@` och
  `--@end-do-not-package@` tas bort helt. Se wikisidan "Repository Keyword Substitutions".
- **Bibliotek**: `externals` i `.pkgmeta` hämtar bibliotek vid paketeringen, och
  `embedded-libraries`, `required-dependencies` och `optional-dependencies` visar
  relationerna på CurseForge.
- **Flera spelversioner**: en TOC-fil per spelversion, eller flera värden i
  `## Interface:`. Packagern sätter rätt spelversioner på CurseForge utifrån dem.
- **Lokalt**: packagern (`release.sh`) kan också köras på datorn och läser då nycklar ur
  en `.env`-fil. Det kräver bash 4.3 eller nyare (inte Macens egen), git, curl, jq och zip. Föredra GitHub Actions, så
  ligger nyckeln bara hos GitHub.
