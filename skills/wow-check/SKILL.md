---
name: wow-check
description: >-
  Granskar ett World of Warcraft-addon innan det lämnas över, testas eller publiceras:
  kör ett granskningsskript (TOC-filen, filer som saknas eller inte laddas, syntaxfel i
  Lua 5.1, oavsiktliga globala variabler, borttagna API:er, spärrad stridslogg,
  kvarlämnade mallplatshållare) och går sedan igenom en checklista för Blizzards regler, strid och
  Midnight, prestanda och tydlighet. Använd den här skillen efter varje större ändring
  i ett addon, när ett nytt addon är klart, innan något publiceras, och när användaren
  ber om en granskning, kontroll eller "kolla att allt stämmer".
---

# Granska ett addon

Granskningen har två delar. Skriptet hittar mekaniska fel. Checklistan täcker det som
kräver omdöme. Gör båda.

## 1. Kör skriptet

```bash
node "<den här skillens mapp>/scripts/check-addon.mjs" "<addonmapp>"
```

`<addonmapp>` är mappen som innehåller `.toc`-filen. Skriptet kräver Node.js och skriver
ut fel (✖), varningar (⚠) och tips (ℹ). Slutkoden är 1 om det finns fel.

Spelversionen läses från `## Interface:` och TOC-filernas namn och står i rubriken:
retail (110000 och uppåt), WoW Forever (16001 i 1.60.1, eller TOC-filer som slutar på
`_Forever` eller `_Camelot`) eller Classic. Forever körs på retail-klienten och granskas
som retail: de borttagna funktionerna och den spärrade stridsloggen gäller där också.

Lägg till `--release` före en publicering. Då kontrolleras också licens, ändringslogg
för versionen i TOC-filen (och att rubriken `## Unreleased` är bytt), titeln mot
CurseForges namnregler, projekt-id:t, sparad speldata och zip-filer i mappen, och att
`.pkgmeta` utesluter utvecklingsfilerna.

Lägg till `--names` för att få en lista över alla namn som addonet gör globala: mappen
och TOC-filen, titeln, sparade inställningar, projekt-id på webbplatserna,
slash-kommandon, globala funktioner och variabler, namngivna ramar (i Lua och XML),
addonmeddelanden och tangentbindningar. Det är det som måste döpas om i en egen kopia av
någon annans addon. Bibliotek i `Libs/` räknas inte, och deras globala variabler varnas
det inte heller för.

Lägg till `--apis` för att få en lista över varje funktion, namnrymd (t.ex.
`C_Timer.After`), metod, `Enum`/`Constants` och event som addonet använder, med antal och
var de först förekommer. Använd listan för att verifiera API:erna och vid uppdatering
för en ny patch.

- **Fel** ska rättas innan addonet lämnas över.
- **Varningar** ska rättas, eller förklaras i `AGENTS.md` om de är avsiktliga.
- **Tips** är saker att tänka på.

Skriptet läser Lua-koden med tolkaren luaparse (`scripts/vendor/luaparse.cjs`), som
följer samma grammatik som WoW (Lua 5.1). Därför hittar det syntaxfel – t.ex. ett `end`
som saknas, ett felstavat ord eller en text utan slutcitattecken – och varje tilldelning
till en global variabel, exakt och med radnummer. Det kör inte koden: logiska fel och
fel användning av API:er syns först i spelet.

Kör skriptet igen efter rättningarna, tills det inte hittar några fel.

### Städa: hitta oanvänd kod

När användaren vill rensa upp, eller efter att funktioner har tagits bort eller bytt namn:

```bash
node "<den här skillens mapp>/scripts/find-unused.mjs" "<addonmapp>"
```

Skriptet listar medlemmar i addonets delade tabell (`ns`) som definieras men aldrig används,
sådana som används men aldrig definieras, och lokala variabler och funktioner som bara
förekommer en gång. Det ändrar ingenting. Ett fynd är en fråga och inget facit: ett värde kan
vara en mall (t.ex. `locale` i `Locales.lua`) eller användas av ett annat addon. Läs koden
runt varje fynd, ta bort det som är säkert och skriv i `AGENTS.md` vad som städades och vad som
lämnades med avsikt. Sök också efter kommentarer och namn som beskriver sådant som inte finns
längre (`grep` på gamla funktionsnamn), och efter sparade inställningar som inte läses
(`ns.defaults` mot var nycklarna används). En nyckel som tas bort ur sparad data får en migrering
(`../wow-maintain/references/saved-data.md`).

## 2. Gå igenom checklistan

Gå igenom varje punkt mot koden. Skriv kort vad du kontrollerade.

**API:er**
- [ ] Varje API, event och widgetmetod är verifierad med `wow-api-lookup` för målklienten.
- [ ] Inga funktioner används som du bara "minns".

**Strid och Midnight** (skillen `wow-midnight-restrictions`)
- [ ] Inga säkra ramar visas, döljs, flyttas eller ändras medan `InCombatLockdown()` är sant.
- [ ] Värden som kan vara secret räknas, jämförs eller testas aldrig – de visas bara.
- [ ] Ingen funktion bygger på stridsloggen.
- [ ] Addonmeddelanden och chatt fungerar även när chattlåsningen är aktiv, eller väntar
      tills den är över.
- [ ] Varje begränsning (⚠) står i `AGENTS.md` och har en kommentar i koden.

**Struktur**
- [ ] Inga globala variabler utom SavedVariables, `SLASH_*`, `SlashCmdList`,
      `BINDING_*`, funktioner som TOC-filen pekar på och namngivna ramar som börjar
      med addonets namn.
- [ ] Blizzards funktioner skrivs aldrig över. `hooksecurefunc` används för att reagera
      på dem.
- [ ] SavedVariables används först efter `ADDON_LOADED` för det egna addonet, och nya
      standardvärden skriver inte över sparad data.
- [ ] All text som visas i spelet går via `ns.L`.

**Blizzards policy** (`wow-new-addon/references/blizzard-policy.md`)
- [ ] Ingen betalfunktion, reklam eller donationsförfrågan i spelet.
- [ ] Koden är läsbar – inget dolt, packat eller obfuskerat.
- [ ] Inga automatiska meddelanden till andra spelare, och inget som belastar servrarna.
- [ ] Inget automatiserar spelandet åt spelaren.

**Prestanda**
- [ ] Addonet reagerar på events i stället för att fråga spelet hela tiden.
- [ ] `OnUpdate` och timers gör bara något när det behövs.
- [ ] Events som inte längre behövs avregistreras.

**Tydlighet**
- [ ] Varje fil har en kort kommentar högst upp om vad den gör.
- [ ] Kommentarerna är på svenska och identifierarna på engelska.
- [ ] `AGENTS.md` beskriver funktionerna, besluten och testlistan som de ser ut nu.

**Inför publicering** (skillen `wow-release`)
- [ ] Den här versionen är provad i spelet av användaren.
- [ ] `CHANGELOG.md` beskriver versionen med ord som spelare förstår.
- [ ] `README.md` beskriver vad addonet gör och nämner alla begränsningar (⚠).

## 3. Rapportera

Berätta för användaren med vardagliga ord:
- vad som var fel och hur du rättade det
- vad som inte gick att kontrollera härifrån och därför måste testas i spelet
- vilka punkter i testlistan som användaren ska prova
