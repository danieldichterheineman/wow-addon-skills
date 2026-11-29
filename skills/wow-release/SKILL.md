---
name: wow-release
description: >-
  Publicerar ett World of Warcraft-addon på CurseForge, steg för steg: kontroll före
  publicering, licens, ändringslogg och projektbeskrivning, zip-filen, projektsidan och
  första uppladdningen, moderering, och sedan nya versioner – för hand eller automatiskt
  med GitHub Actions och BigWigs packager. Använd den här skillen när användaren vill
  publicera, dela, ladda upp eller släppa ett addon, lägga ut det på CurseForge (eller
  Wago eller WoWInterface), släppa en ny version, uppdatera addonet för en ny patch,
  eller frågar hur andra spelare kan ladda ner det.
---

# Publicera ett addon

Användaren programmerar inte. Led dem genom publiceringen så att addonet klarar
CurseForges moderering första gången och följer Blizzards regler. Gör allt förarbete
själv, och låt användaren göra det som kräver deras konto.

Filer i den här skillen:

| Fil | När du läser den |
|---|---|
| `references/curseforge.md` | Alltid – regler, fält, kategorier, filkrav och Upload API:t |
| `references/automation.md` | När nya versioner ska släppas automatiskt via GitHub |
| `assets/*.template` | Licens, ändringslogg, beskrivning, `.pkgmeta`, arbetsflöde och `.gitignore` |
| `references/test-releases.md` | När addonet ska provas på en annan dator eller av en vän före publiceringen |
| `scripts/package-addon.mjs` | Bygger zip-filen för uppladdning för hand |

## Säkerhet – gäller hela tiden

- **Användaren gör själv**: skapar konton, godkänner villkor, skapar API-nycklar och
  klistrar in dem på CurseForge och GitHub. Be aldrig om en nyckel i chatten. Klistrar
  användaren ändå in en: använd den inte, och be dem ta bort den och skapa en ny.
- **Fråga först, varje gång**, innan något blir offentligt eller lämnar datorn: skapa ett
  GitHub-repo, pusha, pusha en versionstagg (det släpper en version) eller ladda upp.
- **Aldrig betalt**: slå aldrig på Premium, early access eller andra betalfunktioner för
  ett WoW-addon. Det bryter mot Blizzards policy
  (`../wow-new-addon/references/blizzard-policy.md`).
- **Lova aldrig** att CurseForge godkänner addonet.
- **Hämta eller kör inget utifrån utan ett ja**, t.ex. packagerns skript
  (`references/automation.md`, "Prova bygget utan att ladda upp"). Läs det först.

## 1. Ta reda på läget

Läs avsnittet Publicering i addonets `AGENTS.md`, och kontrollera om TOC-filen har
`## X-Curse-Project-ID:` och om `.github/workflows/release.yml` finns.

- **Aldrig publicerat** → steg 2–8.
- **Redan publicerat** → steg 9.

## 2. Kontrollera addonet

1. Kör skillen `wow-check` med publiceringsläget. Skriptet ligger i
   `../wow-check/scripts/` relativt den här skillens mapp:
   `node "<wow-check-mappen>/scripts/check-addon.mjs" "<addonmapp>" --release`.
   Rätta alla fel.
2. Fråga: "Har du provat den här versionen i spelet, och fungerar allt i testlistan?"
   Publicera inte förrän svaret är ja. Ska fler prova först (en vän, en annan dator):
   gör en testversion enligt `references/test-releases.md`.
   Räkna inte svaret förrän addonet också är provat med olika slags karaktärer och lägen
   (`../wow-new-addon/references/test-loop.md`, "Prova olika lägen"): ett fel som bara drabbar
   vissa karaktärer, t.ex. de med en specialväska, syns inte på testkaraktären. Är första
   uppladdningen angelägen innan testet är klart: kryssa i "publish manually once approved"
   (steg 7) hellre än att släppa en otestad fil.
3. Gå igenom Blizzards policy och CurseForges regler i `references/curseforge.md`. Inget
   får kräva betalning, och donationslänkar hör bara hemma längst ned på projektsidan,
   aldrig i spelet.

## 3. Förbered filerna

Skapa eller uppdatera följande i addonmappen. Visa texterna för användaren innan du
sparar dem.

| Fil | Mall | Innehåll |
|---|---|---|
| `LICENSE` | `LICENSE.template` | MIT om användaren inte vill något annat |
| `CHANGELOG.md` | `CHANGELOG.md.template` | En rad per ändring, nyaste versionen först, på engelska |
| `README.md` | `README.md.template` | Projektbeskrivningen på engelska – används på både CurseForge och GitHub |
| TOC-filen | – | `## Version:` satt till versionen som släpps, t.ex. `1.0.0` |

- **Versionsnummer**: föreslå `1.0.0` för den första offentliga versionen. Förklara
  sedan formatet: sista siffran för rättningar (`1.0.1`), mittensiffran för nya
  funktioner (`1.1.0`) och första siffran för stora förändringar (`2.0.0`).
- **Namnet**: kontrollera det mot CurseForges namnregler i `references/curseforge.md` och
  sök på CurseForge efter namnet, så att det inte redan finns.
- **Ändringsloggen för den första versionen**: har addonet bara funnits som testversioner,
  slå ihop allt under `## Unreleased` och äldre avsnitt som aldrig släppts till ett enda
  avsnitt, t.ex. `## 1.0.0 (2026-11-09)` med raden "First public release." och en kort
  lista över vad addonet gör. Spelare bryr sig inte om ändringar mellan testversioner.
- **Logga**: CurseForge kräver en egen kvadratisk PNG-bild, minst 400×400 pixlar.
  WoW-ikoner, spelets logga, andras bilder och bilder som bara är en färg eller en
  färgövergång godkänns inte. Har användaren ingen: erbjud dig att rita ett förslag enligt
  `references/curseforge.md` (avsnittet Logga). Spara den i addonets `.design/`.
- **Skärmbilder** (rekommenderas): se avsnittet Skärmbilder i `references/curseforge.md`.

## 4. Skriv texterna till projektsidan

Sammanställ allt användaren ska fylla i, i ett block som går att kopiera:

```
Name:        <unikt engelskt namn, utan "WoW", "Addon" eller versionsnummer>
Summary:     <en mening om vad addonet gör>
Class:       Addons
Main category:        <från listan i curseforge.md>
Additional categories: <högst fyra, eller inga>
License:     MIT License
Description: <innehållet i README.md>
```

Kontrollera texterna mot modereringsreglerna i `references/curseforge.md`. Spara blocket
också i addonets `.design/curseforge-page.md`, tillsammans med fälten för den första
filen (steg 7), så att användaren kan öppna det medan de fyller i.

## 5. Bygg zip-filen

```bash
node "<den här skillens mapp>/scripts/package-addon.mjs" "<addonmapp>"
```

Skriptet lägger `<AddonName>-<version>.zip` i `<addonmapp>/.release/`. Addonmappen ligger
direkt i zip-filen, och utvecklingsfiler (`AGENTS.md`, `CLAUDE.md`, dolda filer) följer
inte med. Visa listan över filer som skriptet skriver ut, och berätta var zip-filen
ligger.

**På en Mac** syns mappar som börjar med en punkt (`.release`, `.design`) inte i Finder
eller i webbläsarens filväljare. Erbjud dig att kopiera zip-filen och loggan till
användarens mapp Hämtade filer (`~/Downloads`) – skriptet gör det med `--downloads`.
Tips till användaren: ⌘ + Shift + G i en filväljare tar emot en hel sökväg, även till
dolda mappar.

## 6. Låt användaren skapa projektet

Gå igenom stegen med användaren, ett i taget. Be om en skärmbild när de är osäkra, och
svara med exakt vad de ska skriva i varje fält. Formuläret ändras ibland – utgå från
skärmbilden, och rätta `references/curseforge.md` om något har bytt namn.

1. Logga in eller skapa ett konto på curseforge.com och godkänn villkoren för
   författare.
2. Öppna Authors Console (authors.curseforge.com) och klicka **Create A Project**.
   Formuläret har fyra steg: **Choose Game** (World of Warcraft), **General**,
   **Description** och **License**.
3. **General**: namn, logga, sammanfattning, kategori, **Allow Comments** påslaget och
   **Unlisted project** avslaget (annars syns addonet inte i sökningen). Hoppa över
   Social Links om repot är privat.
4. **Description**: välj Markdown om det går, och klistra in `README.md`. Ge texten i ett
   kodblock i chatten, så att den är lätt att kopiera.
5. **License**: MIT License eller det användaren valt.

När projektet är skapat har det flikarna Description, General, License, Files, Source,
Media, Default Relations, Members och Issues. Projektet syns inte för andra förrän det är
godkänt.

- **Media**: skärmbilderna (se `references/curseforge.md`).
- **Source**: länk till GitHub-repot, bara om repot är publikt.
- **Default Relations**: beroenden som gäller alla filer (se steg 7).
- **Members** och **Issues** behövs oftast inte.

## 7. Låt användaren ladda upp den första filen

Under fliken Files, **Add File**:

| Fält | Värde |
|---|---|
| File | zip-filen från steg 5 |
| Display name | `<AddonName> <version>`, t.ex. `BagCounter 1.0.0` |
| Publicering | "I would like to publish this file manually once approved" – kryssa i om användaren inte har provat färdigt. Filen granskas, men släpps först när användaren själv publicerar den. |
| Game version | versionen från `## Interface:`, t.ex. `120105` → `12.1.5`, `16001` → `1.60.1` (WoW Forever) |
| Release type | **Release** – projektet syns i appen först när det finns en Release-fil |
| Changelog | avsnittet för versionen i `CHANGELOG.md`, i ett kodblock i chatten |
| Related projects | **Add related project** → sök på namnet → välj typ. Se nedan. |

Typen av beroende:

- **Optional Dependency** – addonet använder det andra addonet om det finns (t.ex.
  `## OptionalDeps:` i TOC-filen). Det vanliga.
- **Required Dependency** – CurseForge-appen installerar det andra addonet åt alla som
  laddar ner ditt. Bara när addonet inte fungerar utan det (`## Dependencies:`).
- **Embedded Library** – ett bibliotek som ligger i addonets `Libs/`.

Kontrollera att det är rätt projekt (namn, upphovsperson och id) innan användaren väljer
det.

Filen får sedan statusen "Under Review". Förklara att modereringen kan ta några dagar,
och att CurseForge skickar en notis om något behöver ändras. Ber de om ändringar:
hjälp användaren att rätta det som efterfrågas. Ta aldrig bort projektet för att ladda
upp det igen.

## 8. Efter godkännandet

1. Be användaren om projektets id. Det står i rutan "About Project" på projektsidan.
2. Lägg till `## X-Curse-Project-ID: <id>` i TOC-filen.
3. Fyll i avsnittet Publicering i `AGENTS.md`: adress, id, datum och hur nya versioner
   släpps.
4. Erbjud automatisk publicering enligt `references/automation.md`. Rekommendera den om
   användaren har addonet på GitHub eller vill ha det där, och att bygget provas utan
   uppladdning först. Förklara de två spåren på GitHub: rena versioner (`v1.1.0`) laddas upp
   av arbetsflödet, testversioner (`v1.1.0-alpha1`) läggs för hand som förhandsversioner.

## 9. Släpp en ny version

Gör så här för varje ny version, även när det bara gäller en ny patch:

1. **Ändringarna är provade i spelet** och `wow-check --release` ger inga fel.
   Har addonet `.wow-check/`: kör `check-game.mjs --save` och checka in
   `game-baseline.json` med versionen, så att nästa patchkontroll jämför mot det som släpptes.
   (Tidy Pack 1.3.0 släpptes utan det, och nästa körning visade 17 namn som "nytt i addonet".)
2. **Ny patch?** Följ `../wow-maintain/references/patch-update.md`: nytt Interface-nummer,
   kontroll av ändrade API:er och test i spelet.
3. **Ändringsloggen**: byt rubriken `## Unreleased` i `CHANGELOG.md` mot versionsnumret
   och datumet, t.ex. `## 1.1.0 (2026-11-20)`, eller skriv ett nytt avsnitt om det saknas.
   Läs igenom avsnittet som en spelare innan du byter rubriken: efter många små ändringar säger
   raderna ofta emot varandra (en knapp som först lades till och sedan byttes ut, en inställning
   som bytt namn). Skriv då om avsnittet så att det beskriver versionen som den är, gärna
   under New, Changed och Fixed.
   CurseForge kräver en ändringslogg för varje fil. Samla små rättningar till en version
   i stället för att släppa många små – CurseForge tillåter inte uppdateringar som
   knappt ändrar något.
4. **Släpp versionen**:
   - **För hand**: höj `## Version:` i TOC-filen, bygg zip-filen (steg 5) och låt
     användaren ladda upp den under Files (steg 7).
   - **Automatiskt**: fråga användaren och skapa sedan versionstaggen enligt
     `references/automation.md`. Följ körningen tills den är klar.
5. **Kontrollera** att den nya filen syns på CurseForge och uppdatera `AGENTS.md`.
