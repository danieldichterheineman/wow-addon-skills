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
   Publicera inte förrän svaret är ja.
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
- **Logga**: CurseForge kräver en egen kvadratisk PNG-bild, minst 400×400 pixlar. Be
  användaren om en. WoW-ikoner, spelets logga och andras bilder får inte användas.
- **Skärmbilder** (rekommenderas): be användaren ta två eller tre bilder i spelet med
  addonet synligt. Tangenten Print Screen sparar dem i spelmappens `Screenshots`.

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

Kontrollera texterna mot modereringsreglerna i `references/curseforge.md`.

## 5. Bygg zip-filen

```bash
node "<den här skillens mapp>/scripts/package-addon.mjs" "<addonmapp>"
```

Skriptet lägger `<AddonName>-<version>.zip` i `<addonmapp>/.release/`. Addonmappen ligger
direkt i zip-filen, och utvecklingsfiler (`AGENTS.md`, `CLAUDE.md`, dolda filer) följer
inte med. Visa listan över filer som skriptet skriver ut, och berätta var zip-filen
ligger.

## 6. Låt användaren skapa projektet

Gå igenom stegen med användaren, ett i taget:

1. Logga in eller skapa ett konto på curseforge.com och godkänn villkoren för
   författare.
2. Öppna Authors Console (authors.curseforge.com) och skapa ett nytt projekt för
   World of Warcraft.
3. Fyll i fälten från steg 4 och ladda upp loggan.
4. Låt "Allow Comments" vara påslaget. Kryssa **inte** i "Experimental" – då syns
   addonet inte i CurseForge-appen.
5. Lägg in skärmbilderna under fliken Images.

## 7. Låt användaren ladda upp den första filen

Under fliken Files i projektet:

| Fält | Värde |
|---|---|
| File | zip-filen från steg 5 |
| Display name | `<AddonName> <version>`, t.ex. `BagCounter 1.0.0` |
| Release type | **Release** – projektet syns i appen först när det finns en Release-fil |
| Game version | versionen från `## Interface:`, t.ex. `120105` → `12.1.5` |
| Changelog | avsnittet för versionen i `CHANGELOG.md` |
| Related projects | bara om addonet kräver eller bäddar in andra projekt |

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
   användaren har addonet på GitHub eller vill ha det där.

## 9. Släpp en ny version

Gör så här för varje ny version, även när det bara gäller en ny patch:

1. **Ändringarna är provade i spelet** och `wow-check --release` ger inga fel.
2. **Ny patch?** Följ `../wow-maintain/references/patch-update.md`: nytt Interface-nummer,
   kontroll av ändrade API:er och test i spelet.
3. **Ändringsloggen**: byt rubriken `## Unreleased` i `CHANGELOG.md` mot versionsnumret
   och datumet, t.ex. `## 1.1.0 (2026-11-20)`, eller skriv ett nytt avsnitt om det saknas.
   CurseForge kräver en ändringslogg för varje fil. Samla små rättningar till en version
   i stället för att släppa många små – CurseForge tillåter inte uppdateringar som
   knappt ändrar något.
4. **Släpp versionen**:
   - **För hand**: höj `## Version:` i TOC-filen, bygg zip-filen (steg 5) och låt
     användaren ladda upp den under Files (steg 7).
   - **Automatiskt**: fråga användaren och skapa sedan versionstaggen enligt
     `references/automation.md`. Följ körningen tills den är klar.
5. **Kontrollera** att den nya filen syns på CurseForge och uppdatera `AGENTS.md`.
