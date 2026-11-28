---
name: wow-ui-frames
description: >-
  Bygger gränssnitt i World of Warcraft-addons med spelets egna mallar, så att addonet
  ser inbyggt ut och fungerar med spelets skalning och handkontroll: flikar (som i
  trollboken, med notisprick), menyer och högerklicksmenyer, knappar med meny, egna
  frågerutor i stället för StaticPopup, ikonväljaren, rullande listor, egna sidor i
  inställningarna, tangentbindningar och tooltips, samt hur ett gränssnitt utvärderas och
  görs renare (bakgrund, tomma lägen, synliga åtgärder). Använd den här skillen när ett
  addon ska visa ett fönster, en flik, en knapp, en meny, en dialog, en lista eller en
  inställningssida, när användaren beskriver hur något ska se ut eller klickas på, när
  något "ser konstigt ut", "rörigt" eller "ofärdigt" i spelet, när användaren vill ha ett
  renare eller mer professionellt utseende, eller när du undrar om spelet redan har en
  mall för något – även för små ändringar i utseendet.
---

# Gränssnitt med spelets egna mallar

Användaren programmerar inte och bedömer addonet efter hur det ser ut och känns i spelet.
Bygg därför med Blizzards egna mallar i stället för egna ramar och bilder när det går:

- Addonet ser ut som resten av spelet, även efter en patch som ändrar utseendet.
- Spelets skalning, typsnitt, ljud och tooltips följer med.
- Med handkontroll (WoW Forever) når spelets markör spelets egna knappar.

Mallarna nedan är kontrollerade i Blizzards kod (`Gethe/wow-ui-source`) för retail 12.1.5
(gren `live`) och WoW Forever 1.60.1 (gren `forever`) i november 2026, och användes i
addonet Tidy Pack. Verifiera ändå med skillen `wow-api-lookup` innan du använder dem i en
annan spelversion.

## Vad vill användaren ha?

| Användaren vill | Mall eller API | Läs |
|---|---|---|
| Flikar som byter innehåll, som i trollboken | `TabSystemTemplate` + `TabSystemTopButtonTemplate` | `references/tabs.md` |
| En prick på en flik när något väntar | `TabSystemMixin:SetTabNotification` | `references/tabs.md` |
| En knapp som öppnar en meny (t.ex. ett kugghjul) | `CreateFrame("DropdownButton")` + `SetupMenu` | `references/menus.md` |
| Högerklicksmeny på en rad eller ruta | `MenuUtil.CreateContextMenu` | `references/menus.md` |
| Bockrutor och undermenyer i en meny | `rootDescription:CreateCheckbox`, `CreateButton` som förälder | `references/menus.md` |
| En fråga ("Ta bort?") eller en ruta för att skriva ett namn | Egen ram med `DefaultPanelFlatTemplate` – **inte** `StaticPopup` | `references/dialogs.md` |
| Tips som pekar på något (en guide första gången) | Egna ramar av `HelpTipTemplate` – **inte** `HelpTip:Show` | `references/dialogs.md` |
| Välja namn och ikon (som utrustningsset) | `IconSelectorPopupFrameTemplate` + `IconDataProviderMixin` | `references/dialogs.md` |
| En lista som går att rulla | `WowScrollBoxList` + `MinimalScrollBar` + `ScrollUtil` | `references/lists-and-settings.md` |
| En egen sida i inställningarna (t.ex. en lista) | `Settings.RegisterCanvasLayoutSubcategory` | `references/lists-and-settings.md` |
| Tangentbindningar | `Bindings.xml` och en namngiven ram | `references/lists-and-settings.md` |
| Renare utseende: bakgrund, tomt läge, synlig meny på varje rad, luft | `InsetFrameTemplate`, `DropdownButton`, spelets typsnitt | `references/polish.md` |
| Flikar och D-pad med handkontroll (WoW Forever) | `SmartNavigation_AddJumpNavigationOverride`, flikar utan `SetEnabled` under markören | `references/tabs.md` |
| En inställningssida som ser ut som spelets egna | Titel, linje, rubriker och kolumner som spelets; `AddShownPredicate` | `references/lists-and-settings.md` |
| Ett eget flyttbart fönster | `Window.lua.template` i `wow-new-addon` | `../wow-new-addon/SKILL.md` |
| Flytta ett av spelets fönster (t.ex. väskorna) | Handtag över titelraden, platsen sätts tillbaka efter `UpdateContainerFrameAnchors` | `references/polish.md` |
| Ändra ett av spelets fönster | `hooksecurefunc` | `../wow-new-addon/references/building-blocks.md` |

Finns önskemålet inte i tabellen: leta i Blizzards kod efter ett fönster i spelet som gör
något liknande, och använd samma mall. Be gärna användaren om en skärmbild av förebilden
(t.ex. "flikarna i trollboken"), och hitta fönstrets kod med sökning på texten som syns.

## Regler som gäller alla mallar

1. **Mallar som skapas i Lua.** Spelets XML-mallar sätter ibland värden (`KeyValues`)
   innan mallens `OnLoad` körs. Skapas ramen med `CreateFrame(..., "Mall")` från Lua går
   det inte att sätta dem i förväg. Läs mallens `OnLoad` och sätt det som saknas direkt
   efter `CreateFrame` (se flikarna i `references/tabs.md`).
2. **Skriv aldrig över spelets funktioner.** Ändra en mall genom att sätta funktioner på
   den egna ramen (`function frame:OnShow() ... end`) och anropa mallens version från
   mixin-tabellen, t.ex. `IconSelectorPopupFrameTemplateMixin.OnShow(self)`.
3. **Använd inte spelets delade rutor.** `StaticPopup_Show`, `HelpTip:Show` och
   `RegisterGameMenuEscHandler` delas av hela spelet. Ett addon som lägger sin text eller
   sin funktion där kan smitta spelets egen kod (taint), så att spelet blockerar t.ex.
   frågan när man raderar en sak eller sin egen meny. Bygg egna ramar av spelets mallar,
   och stäng fönster med Esc via `UISpecialFrames`. Skälen står i skillen
   `wow-combat-and-taint`.
4. **Namngivna ramar** får bara heta något som börjar med addonets namn
   (t.ex. `TidyPackSetDialog`). Ge en ram ett namn bara när det behövs: för
   `Bindings.xml`, för `UISpecialFrames` (stäng med Esc) eller för att spelet ska kunna
   spara dess position.
5. **Strid.** Skyddade ramar (säkra knappar) kan inte skapas, flyttas, visas eller döljas i
   strid. Vanliga ramar kan det, men handlingar som att ta på utrustning kan vara spärrade
   – se `wow-midnight-restrictions`. En vanlig ram med en säker knapp i sig räknas också
   som skyddad i strid. Lägg därför aldrig en säker knapp på en sida i spelets
   inställningar eller i ett annat fönster som spelet visar åt addonet – se
   `../wow-combat-and-taint/references/secure-buttons.md`.
6. **Text** går via `ns.L`. Spelets egna strängar (t.ex. `BACKPACK_TOOLTIP`, `OKAY`,
   `CANCEL`, `ICON_SELECTION_CLICK`) är redan översatta och kan användas direkt.
7. **Prova i spelet** med en skärmbild efter varje ändring av utseendet
   (`../wow-new-addon/references/test-loop.md`). Mallar beter sig ibland annorlunda än koden
   ser ut, t.ex. den valda flikens text (se `references/tabs.md`).

## Skillnader mellan retail och WoW Forever

Forever har samma mallar som retail, plus några tillägg:

- Flikar med fyrkantiga ikoner (`squareMode` i `TabSystemTemplates`) – bara i Forever.
- `MenuUtil.CreateRedHighlightButton` och `MenuUtil.CreateSearchEntry` – bara i Forever.
- Spelets tips (`HelpTip`), hjälpskyltar och nybörjarguide är avstängda med handkontroll i
  Forever. En introduktion byggs alltid med egna ramar av mallen `HelpTipTemplate`
  (`references/dialogs.md`), och de visas då också med handkontroll om addonet vill.

Ska addonet fungera i båda, kontrollera att en Forever-funktion finns innan den anropas.
