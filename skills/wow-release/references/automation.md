# Automatisk publicering med GitHub Actions

När automatiken är på släpps en ny version så här: du skriver ändringsloggen, och när
användaren säger ja skapar du en versionstagg (t.ex. `v1.1.0`) och pushar den. GitHub
bygger då zip-filen med BigWigs packager och laddar upp den till CurseForge. Användaren
behöver inte ladda upp något själv.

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
| `.github/workflows/release.yml` | `release.yml.template` | Kör packagern på GitHub när en tagg pushas |

Ändra sedan i TOC-filen:

- `## Version: @project-version@` – packagern ersätter den med taggens namn. Från och med
  nu ska zip-filer inte byggas för hand, eftersom TOC-filen då skulle visa texten
  `@project-version@` i spelet.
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

Taggens namn styr filtypen:

| Taggen innehåller | Filtyp på CurseForge |
|---|---|
| varken "alpha" eller "beta", t.ex. `v1.1.0` | Release |
| "beta", t.ex. `v1.1.0-beta1` | Beta |
| "alpha", t.ex. `v1.1.0-alpha1` | Alpha |

Commits utan tagg byggs inte av arbetsflödet, eftersom det bara startar för taggar.

## Felsökning

Läs loggen med `gh run view <id> --log-failed`.

| Fel i loggen | Orsak och åtgärd |
|---|---|
| Inget laddas upp till CurseForge, men körningen lyckas | `CF_API_TOKEN` saknas som hemlighet, eller `## X-Curse-Project-ID` saknas i TOC-filen |
| `401` | Nyckeln är fel eller borttagen – låt användaren skapa en ny och byta ut hemligheten |
| `Error! No project for "..." found.` (404) | Fel projekt-id i TOC-filen |
| `Resource not accessible by integration` | GitHub-nyckeln får inte skriva. Settings → Actions → General → Workflow permissions → Read and write permissions |
| `No CurseForge game version match` | Interface-numret matchar ingen version på CurseForge än – kontrollera numret, eller vänta tills CurseForge har lagt in den nya patchen |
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
  en `.env`-fil. Det kräver bash, git, curl, jq och zip. Föredra GitHub Actions, så
  ligger nyckeln bara hos GitHub.
