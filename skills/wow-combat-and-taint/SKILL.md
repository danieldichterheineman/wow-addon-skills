---
name: wow-combat-and-taint
description: >-
  Hur ett World of Warcraft-addon undviker att spelet blockerar det: taint (när spelets
  egen kod räknas som addonets), skyddade funktioner, säkra ramar och strid. Vilka av
  spelets delade system ett addon inte ska använda (StaticPopup, HelpTip, Esc-listan),
  hur en säker knapp klickar på spelets egna knappar, hur egna rutor för saker i väskor
  och bank byggs så att klicken fungerar, och hur orsaken till en blockering hittas.
  Använd den här skillen när ett addon ändrar, hakar på, öppnar eller döljer något av
  spelets egna fönster, när det använder säkra knappar (SecureActionButtonTemplate), när
  det visar frågor eller tips, när det rör väskor, bank, reagensväska, handlare eller att
  använda saker, när spelet visar "has been blocked from an action only available to the
  Blizzard UI" eller "Interface action failed because of an AddOn", när något slutar
  fungera i strid, och varje gång sådan kod granskas.
---

# Strid, skyddade handlingar och taint

Spelet litar bara på sin egen kod. Addonets kod får läsa nästan allt och rita vad den
vill, men vissa handlingar får bara spelet självt göra: använda en sak, kasta en
besvärjelse, och visa eller flytta vissa fönster i strid. Den här skillen samlar det som
gått fel i riktiga addons och det som står i Blizzards källkod, så att det inte behöver
letas upp igen.

Filer i den här skillen:

| Fil | När du läser den |
|---|---|
| `references/taint-patterns.md` | Innan du rör något av spelets fönster, och när spelet har blockerat något |
| `references/secure-buttons.md` | När addonet behöver en knapp som gör något skyddat (öppna väskan, använda en sak) |
| `references/bags-and-bank.md` | När addonet rör väskor, bank, reagensväskan eller rutor för saker |
| `references/gamepad-cursor.md` | När addonet ska fungera med handkontroll i WoW Forever (markören, LB/RB, D-pad) |

## Så fungerar det

- **Säker och osäker kod.** Blizzards kod körs som säker. Addonets kod är osäker
  ("tainted"). Varje värde som addonets kod skapar eller ändrar bär addonets märke.
- **Taint sprider sig.** När spelets kod läser ett märkt värde blir resten av just den
  körningen märkt. Det kan ske långt senare och på ett annat ställe än där addonet skrev
  värdet – därför är felen svåra att koppla ihop.
- **Skyddade funktioner** vägrar köras av märkt kod. Spelet visar då rutan "<addon> has
  been blocked from an action only available to the Blizzard UI" (eventet
  `ADDON_ACTION_FORBIDDEN`).
- **Säkra ramar** (ramar med en `Secure…`-mall, eller `protected="true"` i spelets XML)
  får inte visas, döljas, flyttas, få ny förälder eller nya attribut av addonets kod i
  strid. Försöket ger "Interface action failed because of an AddOn" (eventet
  `ADDON_ACTION_BLOCKED`). En ram kan bli skyddad utan att själv vara det – se
  `references/secure-buttons.md`.
- **Säkert sätt att reagera på spelets kod:** `hooksecurefunc` och `HookScript`. Addonets
  funktion körs efter spelets, och spelets körning förblir säker.

## Tumregler

1. **Öppna aldrig spelets fönster åt spelaren från addonets kod** när fönstret innehåller
   knappar som gör skyddade saker (väskor, bank, trollbok, actionbars). Spelet bygger
   knapparna när fönstret öppnas, och då blir de addonets. Låt en säker knapp klicka på
   spelets egen knapp. Att stänga ett fönster är ofarligt.
2. **Använd inte spelets delade system**: `StaticPopup`, `HelpTip:Show`,
   `RegisterGameMenuEscHandler`. Bygg egna ramar av spelets mallar. `UISpecialFrames`
   (stäng med Esc) går bra.
3. **Skriv aldrig i spelets tabeller och ramar.** Inga egna fält på spelets ramar, inga
   ändrade konstanter (t.ex. `ENDING_BAG_INDEX`), inga överskrivna funktioner, ingen
   `SetScript` på spelets ramar. Egen data ligger i en egen tabell med ramen som nyckel.
4. **Dölj inte ett fönster vars `OnHide` gör något.** Läs spelets kod först. Bankfönstret
   stänger banken när det döljs; gör det osynligt i stället.
5. **Säkra knappar**: sätt attribut, plats och synlighet bara utanför strid, och återställ
   alltid ett attribut som ändras i `PreClick`. Lägg inte en säker knapp i ett fönster som
   spelet själv visar och flyttar (t.ex. en sida i inställningarna).
6. **Egna rutor för saker** byggs av spelets mall `ContainerFrameItemButtonTemplate` med
   väskans nummer på föräldern (`SetID`) – inte med egna klickfunktioner som anropar
   `C_Container.UseContainerItem`.
7. **Med handkontroll (WoW Forever)**: stäng aldrig av eller på knappen under markören,
   skriv inga egna fält på knappar som markören når, lägg inga egna knappbindningar, öppna
   ingen meny från addonets kod, och sätt markörens värden bara med `SmartNavigation_*`
   utanför strid – hopp med knappar, aldrig med funktioner
   (`references/gamepad-cursor.md`).
8. **Vänta in stridens slut** (`PLAYER_REGEN_ENABLED`) för allt som inte får göras i
   strid, med en enda lyssnare som registreras en gång.
9. **Varje sådant val skrivs i addonets `AGENTS.md`** med skälet, och spelets funktioner
   som valet bygger på läggs i `.wow-check/watch.txt` (se nedan).

## Vad vill addonet göra?

| Addonet vill | Gör så här | Läs |
|---|---|---|
| Öppna väskan från en egen knapp | Säker knapp med `type` = `click` på `MainMenuBarBackpackButton` | `references/secure-buttons.md` |
| Öppna väskan från ett slash-kommando eller addonmenyn | Går inte utan taint. Öppna addonets egen sida i stället, med en säker knapp där | `references/taint-patterns.md` |
| Visa saker i egna rutor som går att klicka, dra och använda | `ContainerFrameItemButtonTemplate` på en förälder med `SetID(väska)` | `references/bags-and-bank.md` |
| Ersätta bankfönstret | Egna rutor, och spelets fönster osynligt men inte dolt | `references/bags-and-bank.md` |
| Visa reagensväskan tillsammans med de andra | Egna rutor för väska 5 – ändra aldrig `ENDING_BAG_INDEX` | `references/bags-and-bank.md` |
| Ställa en fråga | Egen ram av `DefaultPanelFlatTemplate` | `../wow-ui-frames/references/dialogs.md` |
| Visa tips som pekar på något | Egna ramar av `HelpTipTemplate` | `../wow-ui-frames/references/dialogs.md` |
| Stänga ett eget fönster med Esc | `tinsert(UISpecialFrames, namn)` | `../wow-ui-frames/references/dialogs.md` |
| Reagera när spelet lägger ut ett fönster | `hooksecurefunc(ram, "Metod", funktion)` | `../wow-new-addon/references/building-blocks.md` |
| Styra handkontrollens markör (D-pad i rader, dölja ramar, LB/RB) | `SmartNavigation_AddJumpNavigationOverride` och `SmartNavigation_MarkFrameIgnored` utanför strid | `references/gamepad-cursor.md` |
| Radera, sälja eller använda en sak åt spelaren | Bara i ett klick från spelaren – se tabellen över föremål | `../wow-new-addon/references/building-blocks.md` |

## Verktygen

- `check-addon.mjs` (skillen `wow-check`) varnar för mönstren ovan: öppna väskor,
  `StaticPopup`, `HelpTip:Show`, `RegisterGameMenuEscHandler`, `SetScript` på spelets
  ramar, fält och funktioner som skrivs i spelets tabeller, och tipsar om varje säker ram.
- `check-game.mjs` (samma skill) läser spelets källkod. Den listar vilka av addonets
  anrop som spelet märkt som skyddade eller begränsade (`--list`), och bevakar
  funktionerna i `.wow-check/watch.txt`. Varje gång addonet börjar förlita sig på hur en
  av spelets funktioner beter sig – utan att anropa den – ska funktionen in i den filen
  med en rad om varför. Då visar kontrollen efter nästa patch om den har ändrats.

## När spelet har blockerat något

1. Läs funktionens namn. Addonet ska skriva det i chatten
   (`ADDON_ACTION_FORBIDDEN`/`ADDON_ACTION_BLOCKED`, kod i avsnittet Robusthet i
   `building-blocks.md`), och spelets loggar har resten
   (`../wow-maintain/references/bug-reports.md`, avsnitt 4).
2. Slå på spårningen: `/console taintLog 1`, gör om felet, och läs
   `Logs/taint.log` i spelmappen. Raderna visar vilket värde som bar addonets märke och
   var spelet läste det.
3. Fråga: vad har addonet skapat, öppnat eller skrivit som spelets kod sedan använde?
   Jämför med `references/taint-patterns.md`.
4. Rätta orsaken, inte symptomet – en `pcall` runt anropet hjälper inte.
5. Lägg ett test i testlistan som gör just den skyddade handlingen efter `/reload`
   (t.ex. disenchant, använda en sak på en annan), och skriv mönstret i addonets
   `AGENTS.md`.

## Hur säker är uppgiften?

Varje uppgift i referensfilerna är märkt:

- **[spelet]** – felet eller lösningen är sedd i spelet, med datum och version.
- **[källkod]** – läst i Blizzards kod (`Gethe/wow-ui-source`), med fil och bygge, men inte
  provad i spelet.

Lita på [spelet]. Behandla [källkod] som en välgrundad förväntan: bygg efter den, men be
användaren prova, och ändra märkningen när det är gjort. Allt gäller WoW Forever 1.60.1
(bygge 70938, november 2026) om inget annat står; samma kod finns i retail 12.1.5 utom
det som ligger i mappar som heter `Camelot`.
