---
name: wow-new-addon
description: >-
  Skapar ett nytt World of Warcraft-addon från idé till färdigt, testbart addon: en fast
  intervju med användaren, kontroll mot Blizzards regler och Midnight-restriktionerna,
  ett designförslag att godkänna, och sedan mapp, TOC-fil, Core.lua, inställningssida,
  översättningar och projektfilerna AGENTS.md och CLAUDE.md. Använd den här skillen så
  fort användaren vill skapa, göra, bygga eller starta ett WoW-addon eller ett tillägg
  till World of Warcraft, sätta upp ett addonprojekt, eller bara beskriver något som
  de vill ha i spelet ("jag vill ha något som visar ...") – även om ordet addon inte
  används.
---

# Skapa ett nytt WoW-addon

Användaren programmerar inte. Ditt jobb är att leda dem från idé till ett addon som
fungerar i spelet och följer Blizzards regler – med så få och så enkla frågor som
möjligt. Följ stegen i ordning och hoppa inte över godkännandet i steg 4.

Filer i den här skillen:

| Fil | När du läser den |
|---|---|
| `references/interview.md` | Steg 2 – exakt vilka frågor du ställer och hur |
| `references/building-blocks.md` | Steg 3 och 5 – vilka byggstenar en funktion kräver |
| `references/sketches.md` | Steg 4 – skiss av hur addonet ser ut, innan något byggs |
| `references/test-loop.md` | Steg 7 – snabb testning i spelet med skärmbilder och reglage |
| `references/blizzard-policy.md` | Steg 3 – Blizzards regler för alla addons |
| `assets/*.template` | Steg 5 – mallarna för filerna |

## 1. Läs in reglerna

Kärnreglerna laddas automatiskt först när projektet har en `.toc`-fil, så i ett nytt
projekt har du dem inte än. Läs `../../rules/wow-core.md` (relativt den här skillens
mapp) innan du gör något annat, och följ dem genom hela arbetet.

Läs också skillen `wow-addon-anatomy` om du behöver repetera hur ett addon laddas.

## 2. Intervjua användaren

Följ `references/interview.md`. Kortfattat:

- **Runda 1 – idén**, med egna ord. Hoppa över den om användaren redan har beskrivit
  idén.
- **Kontroll** – stäm av varje önskad funktion mot steg 3 innan du frågar vidare.
- **Runda 2 – hur addonet ska synas, styras och vad det ska komma ihåg.**
- **Runda 3 – namn, språk, spelversion och var spelet finns.**

Fråga bara efter det som saknas. Ge alltid ett rekommenderat svar, så att användaren
kan svara "ja". Finns ett verktyg för flervalsfrågor (i Claude Code `AskUserQuestion`),
använd det. Annars ställer du frågorna som en numrerad lista.

## 3. Kontrollera att idén är tillåten och möjlig

Gå igenom varje funktion som användaren vill ha och klassa den:

- ✅ **Fungerar** – inget hindrar den.
- ⚠️ **Fungerar med begränsningar** – t.ex. bara utanför strid, eller i strid bara som
  visning, utan att addonet kan räkna eller fatta beslut. Säg exakt vad som begränsas.
- ⛔ **Går inte** – bryter mot Blizzards regler eller blockeras av spelet. Föreslå ett
  tillåtet alternativ.

Underlag:
- Skillen `wow-midnight-restrictions` för vad addons får göra i strid, i instanser och
  med chatt.
- Blizzards addonpolicy i `references/blizzard-policy.md`: gratis, läsbar kod, ingen reklam,
  inga donationsförfrågningar i spelet, ingen belastning på servrarna eller andra
  spelare.
- Skillen `wow-api-lookup` för att se om de API:er som behövs finns och vad de
  returnerar.

Lova aldrig något som du inte har verifierat. Är du osäker: säg det och markera
funktionen ⚠️.

## 4. Visa ett designförslag och få det godkänt

Visar addonet något på skärmen – ett fönster, text, en ikon, rader i tooltips eller i
chatten – gör först en skiss enligt `references/sketches.md` och visa den tillsammans
med förslaget.

Skriv förslaget med vardagliga ord, inte kod:

```
Addon: <Titel> (<AddonName>)
Vad det gör: <en eller två meningar>

Funktioner
✅ ...
⚠️ ... (begränsning: ...)
⛔ ... → i stället: ...

Så använder du det
- <fönster / text på skärmen / chatt / tooltip>
- <inställningssida, /kommando, knapp i addonfacket, tangent>

Sparas mellan inloggningar: <vad, per konto eller per karaktär>
Spelversion: <retail, Interface NNNNNN – och var numret kom ifrån>
Språk i spelet: <...>

Utseende: <se skissen – mått och placering>

Filer som skapas
- <lista, med en rad om vad varje fil gör>
```

Vänta på ett tydligt ja. Ändra och visa igen om användaren vill något annat. Skapa inga
filer innan förslaget är godkänt.

## 5. Bygg addonet

1. **Var**: skapa mappen `<AddonName>/` där användaren valde i intervjun. Är den
   aktuella mappen tom eller redan heter `<AddonName>`, använd den direkt.
2. **Mallar**: utgå från `assets/` och ta bara med det designen behöver (se tabellen
   nedan). Ersätt alla platshållare. Lämna inga `{{...}}` kvar.
3. **Funktionerna**: bygg dem enligt `references/building-blocks.md`, en fil per
   ansvarsområde. Flikar, menyer, frågerutor och listor byggs med spelets mallar enligt
   skillen `wow-ui-frames`. Verifiera varje API, event och widgetmetod med `wow-api-lookup` innan
   du använder det. Rör addonet något av spelets fönster, väskor, bank eller behöver det en
   säker knapp: läs skillen `wow-combat-and-taint` först.
4. **Bevakningslistan**: hakar addonet på spelets kod, eller förlitar det sig på hur något
   i spelet beter sig, skapa `.wow-check/watch.txt` med en rad per fil eller funktion och
   skälet (formatet står i skillen `wow-check`, avsnitt 2). Skriv raden samtidigt som
   koden. Ett addon som bara anropar API:er behöver ingen lista.
5. **AGENTS.md**: fyll i syfte, funktioner (med ✅/⚠️), beslut från intervjun, var
   Interface-numret kom ifrån och testlistan. Filen är projektets minne.
6. **Språk**: ska repot bli publikt (GitHub, CurseForge) skrivs kommentarer, `AGENTS.md`,
   commit-meddelanden och `watch.txt` på engelska – översätt mallarnas svenska
   kommentarer när du fyller i dem. I ett privat projekt får de vara på svenska.
   Förklaringarna till användaren är alltid på svenska.

| Mall | Blir | Tas med när |
|---|---|---|
| `Addon.toc.template` | `<AddonName>.toc` | alltid |
| `Core.lua.template` | `Core.lua` | alltid |
| `Locales.lua.template` | `Locales.lua` | alltid (all text går via `ns.L`) |
| `Window.lua.template` | `Window.lua` | addonet har ett eget fönster |
| `Options.lua.template` | `Options.lua` | addonet har inställningar |
| `sketch.html.template` | `.design/sketch.html` | addonet visar något på skärmen (skapas redan i steg 4) |
| `AGENTS.md.template` | `AGENTS.md` | alltid |
| `CLAUDE.md.template` | `CLAUDE.md` | alltid |

Platshållare:

| Platshållare | Exempel |
|---|---|
| `{{ADDON_NAME}}` | `BagCounter` – PascalCase, bara A–Z, a–z och 0–9 |
| `{{TITLE}}` | `Bag Counter` |
| `{{NOTES}}` | `Shows free bag slots.` (på addonets språk i spelet) |
| `{{NOTES_SV}}` | `Visar lediga platser i väskorna.` (för AGENTS.md) |
| `{{AUTHOR}}` | användarens namn |
| `{{INTERFACE}}` | t.ex. `120105` – se intervjun, runda 3 |
| `{{INTERFACE_SOURCE}}` | var numret kom ifrån, t.ex. `/dump i spelet 2026-11-07` |
| `{{CATEGORY}}` | ett namn från listan i `building-blocks.md`, t.ex. `Inventory` |
| `{{SLASH}}` | `bagcounter` (gemener, utan `/`) |
| `{{SLASH_KEY}}` | `BAGCOUNTER` (bara versaler A–Z, 0–9 och `_`) |
| `{{DB_NAME}}` | `BagCounterDB` |
| `{{CLIENT}}` | `retail` |

Mallarna innehåller allt som ett vanligt addon behöver. Ta bort det som designen inte
använder, så att inget halvfärdigt blir kvar:

| Designen saknar | Ta bort |
|---|---|
| Sparad data | `## SavedVariables`-raderna i TOC, raderna om `{{DB_NAME}}` och avsnittet om migreringar i `Core.lua` (behåll `ns.db = ns.defaults` om koden läser inställningar) |
| Per-karaktärsdata | `## SavedVariablesPerCharacter` och det VALFRIA blocket i `Core.lua` |
| Inställningssida | `Options.lua`, raden i TOC och hjälpraden för `options` i `Core.lua` |
| Addonfacket | `## AddonCompartmentFunc` och den VALFRIA funktionen sist i `Core.lua` |
| Eget fönster | `Window.lua` och raden i TOC, `window` i `ns.defaults` (fönsterblocket i `Options.lua` gör då inget, men kan tas bort) |
| Slash-kommando | Avsnittet Slash-kommando i `Core.lua` (behåll ett om inget annat sätt att styra finns) |

Byt `## IconTexture` mot en ikon som passar addonet. Ikonfilerna ligger under
`Interface\Icons\`. Behåll frågetecknet om du inte kan verifiera att ikonen finns.

## 6. Granska innan du lämnar över

Kör skillen `wow-check` på den nya mappen. Rätta allt den hittar och kör den igen tills
den är ren. Kör också `check-game.mjs --fetch` (samma skill): den kontrollerar att allt
addonet använder finns i spelversionen. När allt finns: spara läget med `--save`, så att
nästa uppdatering av spelet kan jämföras mot det. Kontrollera sedan själv att varje
✅-funktion faktiskt är byggd och att varje ⚠️ är förklarad i koden med en kommentar.

## 7. Lämna över och testa tillsammans

Avsluta med en kort, pedagogisk genomgång:

1. **Vad varje fil gör**, och varför ordningen i TOC-filen spelar roll.
2. **Få in addonet i spelet**:
   - Spelet finns på den här datorn: erbjud dig att länka projektmappen till
     `Interface/AddOns/` (så slår ändringar igenom utan kopiering) och gör det på ett ja.
     `<spelversion>` är `_retail_` för retail och `_forever_` för WoW Forever. Skapa
     `Interface/AddOns` om mappen inte finns än.
     - macOS: `ln -s "<projektmapp>" "/Applications/World of Warcraft/<spelversion>/Interface/AddOns/<AddonName>"`
     - Windows (kommandotolken): `mklink /J "<WoW>\<spelversion>\Interface\AddOns\<AddonName>" "<projektmapp>"`
     - Visar git efteråt att alla filer ändrats: `git config core.fileMode false` (se
       `references/test-loop.md`).
   - Spelet finns på en annan dator: skapa en zip av addonmappen (utan `AGENTS.md` och
     `CLAUDE.md`) och förklara att den packas upp i `<spelversion>/Interface/AddOns/`.
   - Mappen i `AddOns` måste heta exakt `<AddonName>`.
3. **Testa** enligt `references/test-loop.md`:
   - Starta spelet och kontrollera i addonlistan (knappen AddOns på karaktärsskärmen)
     att addonet syns och är aktiverat.
   - Slå på felmeddelanden: `/console scriptErrors 1`.
   - Prova varje funktion i testlistan i `AGENTS.md`, med `/reload` efter varje ändring.
   - Be om en skärmbild och jämför den med skissen. Justera tills användaren är nöjd.
   - För ⚠️-funktioner: prova också i strid (t.ex. mot en träningsdocka) och be
     användaren berätta exakt vad som händer.
4. **Be om återkoppling** och vänta på svar innan du drar slutsatser.
5. **Publicering**: nämn att addonet kan delas med andra via CurseForge när det fungerar,
   och att skillen `wow-release` leder genom det.
