---
name: wow-check
description: >-
  Granskar ett World of Warcraft-addon innan det lämnas över, testas eller publiceras,
  och kontrollerar det mot spelets egen källkod efter en patch. Ett granskningsskript
  hittar fel i TOC-filen, filer som saknas eller inte laddas, syntaxfel i Lua 5.1,
  oavsiktliga globala variabler, borttagna API:er, spärrad stridslogg, kvarlämnade
  mallplatshållare och kod som får spelet att blockera addonet (taint). Ett andra skript
  läser Blizzards källkod: det kontrollerar att allt addonet använder finns i
  spelversionen, och visar efter en uppdatering av spelet bara det som ändrats i det
  addonet bygger på. Sedan följer en checklista för Blizzards regler, strid, Midnight,
  prestanda och tydlighet. Använd den här skillen efter varje större ändring i ett addon,
  när ett nytt addon är klart, innan något publiceras, när spelet har uppdaterats eller
  användaren frågar om något har ändrats i spelet, och när användaren ber om en
  granskning, kontroll eller "kolla att allt stämmer".
---

# Granska ett addon

Granskningen har tre delar. Det första skriptet hittar mekaniska fel i addonets egna
filer. Det andra jämför addonet med spelets källkod. Checklistan täcker det som kräver
omdöme. Gör alla tre vid en full granskning; efter en patch räcker oftast del 2.

| Skript | Frågan det svarar på | Behöver |
|---|---|---|
| `scripts/check-addon.mjs` | Är addonets filer rätt skrivna? | Bara addonmappen |
| `scripts/check-game.mjs` | Finns allt addonet använder i spelet, och vad har ändrats sedan sist? | Spelets källkod (hämtas med `--fetch`) |
| `scripts/find-unused.mjs` | Finns kod som inte används? | Bara addonmappen |
| `scripts/check-locales.mjs` | Stämmer översättningarna med texterna i koden? | Bara addonmappen (mappen `Locales/`) |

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

**Varningar om taint.** Skriptet varnar för kod som gör spelets egna delar till addonets,
så att spelet senare blockerar något ("blocked from an action"): spelets väskor som öppnas
från addonets kod (`OpenAllBags`, `ToggleAllBags`, `ToggleBag` m.fl.), `StaticPopup`,
`HelpTip:Show`, `RegisterGameMenuEscHandler`, `SetScript` på en av spelets ramar och
funktioner som skrivs över. Fält som sätts i spelets tabeller och varje säker ram ger ett
tips. Skälen och vad man gör i stället står i skillen `wow-combat-and-taint`.

Skriptet läser Lua-koden med tolkaren luaparse (`scripts/vendor/luaparse.cjs`), som
följer samma grammatik som WoW (Lua 5.1). Därför hittar det syntaxfel – t.ex. ett `end`
som saknas, ett felstavat ord eller en text utan slutcitattecken – och varje tilldelning
till en global variabel, exakt och med radnummer. Det varnar också när ett namn används
innan raden där det deklareras med `local` längre ner i samma fil (t.ex. en funktion som
anropar `local function updateMarker` som står under den). Koden går att läsa, men Lua
läser då den globala variabeln, som är nil i spelet. Rätta genom att flytta deklarationen
högre upp, eller skriv `local updateMarker` överst och `updateMarker = function(...)`
längre ner. Det kör inte koden: logiska fel och fel användning av API:er syns först i
spelet.

Kör skriptet igen efter rättningarna, tills det inte hittar några fel.

### Städa: hitta oanvänd kod

När användaren vill rensa upp, eller efter att funktioner har tagits bort eller bytt namn:

```bash
node "<den här skillens mapp>/scripts/find-unused.mjs" "<addonmapp>"
```

Skriptet listar medlemmar i addonets delade tabell (`ns`) som definieras men aldrig används,
sådana som används men aldrig definieras, och lokala variabler och funktioner som bara
förekommer en gång. Det ändrar ingenting. Ett fynd är en fråga och inget facit: ett värde kan
vara en mall eller användas av ett annat addon. Läs koden
runt varje fynd, ta bort det som är säkert och skriv i `AGENTS.md` vad som städades och vad som
lämnades med avsikt. Sök också efter kommentarer och namn som beskriver sådant som inte finns
längre (`grep` på gamla funktionsnamn), och efter sparade inställningar som inte läses
(`ns.defaults` mot var nycklarna används). En nyckel som tas bort ur sparad data får en migrering
(`../wow-maintain/references/saved-data.md`).

### Översättningar

Har addonet en mapp `Locales/` med översättningar, kör efter varje ändring av en text i koden:

```bash
node "<den här skillens mapp>/scripts/check-locales.mjs" "<addonmapp>"
```

Skriptet jämför varje fil i `Locales/` med texterna i koden (`L["..."]`). Fel: syntaxfel och
`%s`/`%d` i en annan ordning än i engelskan (texten blir fel i spelet). Varningar: texter som
saknas (visas på engelska) och översättningar av texter som inte finns i koden längre (engelskan
har ändrats – översätt igen). `--keys` skriver ut alla engelska texter, som underlag för en ny
översättning. Hur översättningar byggs: `../wow-maintain/references/translations.md`.

## 2. Kontrollera mot spelets källkod

```bash
node "<den här skillens mapp>/scripts/check-game.mjs" "<addonmapp>" --fetch
```

Skriptet läser Blizzards gränssnittskod (GitHub-repot `Gethe/wow-ui-source`, gren `live`
för retail och `forever` för WoW Forever – valet följer `## Interface:` i TOC-filen).
`--fetch` hämtar eller uppdaterar koden med git till en mapp i hemmappens `.cache`
(ungefär 60 MB första gången). Utan nätverk: ange en egen kopia med `--source <mapp>`.

Skriptet gör tre saker:

1. **Finns allt?** Det räknar ut vilka av Blizzards filer spelversionen faktiskt laddar
   (TOC-filernas villkor, t.ex. `[AllowLoadGameType camelot]`) och letar där upp varje
   funktion, API, event, `Enum`, mall, ramtyp, typsnitt, hook och CVar som addonet
   använder. Det som inte finns står under **✖ SAKNAS**. En metod som Blizzards
   dokumentation inte tar upp (t.ex. `GameTooltip:AddDoubleLine` och `:SetBagItem`) räknas
   som befintlig om spelets egen kod anropar den med kolon (`x:Namn(...)`) i en av de
   laddade filerna. Den står då under **ℹ BARA I SPELETS EGNA ANROP**, med var spelet
   anropar den, och behöver ingen `ignore`-rad.
2. **Vad har ändrats?** Varje sak får ett fingeravtryck av sin kod eller dokumentation.
   `--save` sparar dem i addonets `.wow-check/game-baseline.json`. Nästa körning jämför,
   och visar bara det som är borta eller ändrat – med raderna som skiljer:
   - **⚠ ÄNDRAT I SPELET** – API:er (argument, returvärden, strukturer, flaggor), events,
     `Enum`-värden, mallar, funktioner som addonet hakar på, och allt i bevakningslistan.
     Läs varje ändring och bedöm om addonet påverkas.
   - **ℹ Ändrad kod i funktioner som addonet bara anropar** – oftast ofarligt. `--full`
     visar skillnaden.
3. **Bevakning.** `.wow-check/watch.txt` listar det addonet bygger på *utan att anropa
   det*: en funktion vars beteende en egen knapp förlitar sig på, eller en hel fil eller
   mapp som addonet ändrar fönstret för. En rad per sak, med skälet efter ` -- `:

   ```
   # Paths are relative to Interface/AddOns in the game's UI source.
   Blizzard_UIPanels_Game/Mainline/ContainerFrame.lua -- the window this addon rearranges
   Blizzard_GamepadSmartNavigation/ -- the controller cursor
   BankFrameBaseMixin:OnHide -- closes the bank; the addon makes the frame invisible instead
   ignore LibQuestieDB -- an optional dependency, called inside pcall
   ```

   För en bevakad fil visar rapporten vilka funktioner som är nya, borta eller ändrade.
   `ignore <namn>` tystar ett namn som inte kan finnas i spelets kod (ett annat addons
   globala namn, eller en text som spelets Lua aldrig använder, eller en metod som varken
   står i dokumentationen eller anropas av spelet men fungerar i spelet). Skriv filen på
   engelska om repot är publikt.

Flaggor: `--list` skriver ut allt addonet använder och var i spelets kod det finns, och
vilka anrop spelet märkt som skyddade eller begränsade. `--game forever|retail` väljer
spelversion när TOC-filen har flera. Slutkoden är 1 om något saknas.

**Arbetsgång efter en uppdatering av spelet** (hela rutinen står i
`../wow-maintain/references/patch-update.md`):

1. Kör med `--fetch`. Står det "Inget nytt i spelet" eller "inget av det addonet bygger på
   har ändrats" är du klar – spara med `--save` om bygget är nytt.
2. Annars: gå igenom ✖ och ⚠, rätta addonet, och låt användaren prova i spelet.
3. Kör med `--save` och checka in `.wow-check/game-baseline.json` tillsammans med
   rättelserna.

**När bevakningslistan ska fyllas på:** varje gång addonet börjar förlita sig på hur något
i spelet beter sig – en hook, en mall vars funktioner anropas, ett fönster som görs
osynligt, en av spelets knappar som en säker knapp klickar på. Skriv raden samtidigt som
koden.

Skriptet läser kod utan att köra den. Det ser att något finns och om det har ändrats, men
inte om addonet fungerar. Det kan inte kontrollera bilder (atlasnamn ligger i spelets
data), fält på tabeller som en funktion lämnar tillbaka, eller metoder på lokala variabler
mer än till namnet. Mappen `.wow-check/` följer aldrig med i paketet till spelarna.

## 3. Gå igenom checklistan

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

**Taint och säkra ramar** (skillen `wow-combat-and-taint`)
- [ ] Addonet öppnar inga av spelets fönster med skyddade knappar (väskor, bank) från sin
      egen kod. En säker knapp klickar på spelets egen knapp.
- [ ] Inga av spelets delade rutor används: `StaticPopup`, `HelpTip:Show`,
      `RegisterGameMenuEscHandler`.
- [ ] Inga fält sätts på spelets ramar, och spelets tabeller och konstanter ändras inte.
- [ ] Inget av spelets fönster döljs utan att dess `OnHide` är läst.
- [ ] Varje säker knapp har rätt attribut även efter ett klick i strid, och ingen ligger i
      ett fönster som spelet själv visar och flyttar.
- [ ] Det addonet bygger på i spelets kod står i `.wow-check/watch.txt`, med skälet.

**Robusthet**
- [ ] Inget kan bli osynligt: en okänd typ eller grupp hamnar i en reservgrupp.
- [ ] Listor som spelet kan svara på (typer, klasser, flikar) frågas efter, med en reserv.

**Struktur**
- [ ] Inga globala variabler utom SavedVariables, `SLASH_*`, `SlashCmdList`,
      `BINDING_*`, funktioner som TOC-filen pekar på och namngivna ramar som börjar
      med addonets namn.
- [ ] Blizzards funktioner skrivs aldrig över. `hooksecurefunc` används för att reagera
      på dem.
- [ ] SavedVariables används först efter `ADDON_LOADED` för det egna addonet, och nya
      standardvärden skriver inte över sparad data.
- [ ] All text som visas i spelet går via `ns.L`.

**Blizzards policy** (`../wow-new-addon/references/blizzard-policy.md`)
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
- [ ] Identifierarna är på engelska. Kommentarer och dokument är på engelska om repot är
      eller ska bli publikt, annars på svenska – aldrig blandat i samma fil.
- [ ] `AGENTS.md` beskriver funktionerna, besluten och testlistan som de ser ut nu.

**Inför publicering** (skillen `wow-release`)
- [ ] Den här versionen är provad i spelet av användaren.
- [ ] `CHANGELOG.md` beskriver versionen med ord som spelare förstår.
- [ ] `README.md` beskriver vad addonet gör och nämner alla begränsningar (⚠).

## 4. Rapportera

Berätta för användaren med vardagliga ord:
- vad som var fel och hur du rättade det
- vad som inte gick att kontrollera härifrån och därför måste testas i spelet
- vilka punkter i testlistan som användaren ska prova
