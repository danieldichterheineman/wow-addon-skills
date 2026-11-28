# Renare och mer inbyggt utseende

Användaren bedömer addonet efter hur det ser ut i spelet. Det här är sådant som gjorde
Tidy Pack renare och närmare spelets eget gränssnitt, och metoden för att hitta det.
Kontrollerat i Blizzards kod för retail 12.1.5 och WoW Forever 1.60.1; utseendet är inte
provat i spelet förrän användaren har skickat en skärmbild, så säg det.

## Så utvärderar du ett gränssnitt

1. **Titta på en skärmbild**, inte bara på koden. Be om en av varje flik eller läge, gärna
   med den spelmiljö användaren har (handkontroll visar andra saker än mus).
2. **Lista vad som stör**, rangordnat: de tre största sakerna först. Jämför med spelets egna
   fönster (trollboken, banken, handlaren) och skriv vad de gör annorlunda.
3. **Föreslå några åtgärder** (A, B, C …) med en rekommendation, och be användaren välja.
   Lägg inte till något som inte tar bort något annat: fler delar blir rörigare.
4. **Bygg, be om nya skärmbilder** och justera värden (färg, luft). Skriv i
   `AGENTS.md` vad som inte är provat.

## Åtgärder som fungerat

### Solid bakgrund när addonet döljer delar av spelets fönster
Spelets fönster har en halvgenomskinlig bakgrund (`PANEL_BACKGROUND_COLOR`). Det syns knappt
när rutnätet är fullt av rutor, men döljer addonet de tomma rutorna lyser världen och
questlistan igenom. `InsetFrameTemplate` är spelets infällda yta (som i handlarens och
bankens fönster): marmor (`Interface\FrameGeneral\UI-Background-Marble`, `Bg`) och en ram
(`NineSlice`). Källa: `Blizzard_SharedXML/Mainline/SharedUIPanelTemplates.xml`.

```lua
local inset = CreateFrame("Frame", nil, parentFrame, "InsetFrameTemplate")
inset.Bg:SetVertexColor(0.4, 0.4, 0.4)  -- marmorn är ljus; gör den mörkare
inset:SetPoint("TOPLEFT", content, "TOPLEFT", -4, 4)       -- lite utanför innehållet
inset:SetPoint("BOTTOMRIGHT", content, "BOTTOMRIGHT", 4, -4)
```

Sätt ankarna när innehållets storlek är känd, och uppdatera dem varje gång den ändras.
Justera färgen efter en skärmbild.

### Ett tomt läge som förklarar sig
En tom lista ska inte vara en grå text i ett hörn. Gör som spelets egna tomma listor: en kort
mening i vit text (`GameFontHighlight`, inte `GameFontDisable`, som är svår att läsa mot en
genomskinlig bakgrund) mitt i fönstret, med den knapp som löser det under. Meningen säger
vad man kan göra: "No sets yet. Create one to put on your gear with one click." När listan
har rader flyttas knappen till sin vanliga plats.

### Åtgärder som syns och går att nå
En åtgärd som bara finns på högerklick syns inte, och med handkontroll går den inte att nå.
Ge raden en synlig menyknapp, spelets kugghjul (`questlog-icon-setting`) som en
`DropdownButton`, som öppnar samma meny som högerklicket (se `menus.md`). Behåll högerklick
som genväg. Lägg de vanligaste valen överst, t.ex. "Add What I'm Wearing" i en set-meny.

### Släppplatser som säger vad de gör
En tom ruta där man släpper en sak behöver visa det: en rubrik som är en uppmaning (t.ex. "Add to
bag" i stället för "Free"), ett **+** mitt i rutan (samma tecken överallt i addonet) och en
tooltip med antalet lediga platser och vad man gör. Placera den där den inte kostar en egen rad,
t.ex. på översta raden bredvid den första lilla gruppen. Med handkontroll är den ofta den enda
släppplatsen, eftersom spelets väskknappar kan vara dolda. Låt markören börja på en riktig sak,
inte på den.

### Luft innanför en egen bakgrund
Lägger du en bakgrund (se ovan) ska sakerna ha luft innanför dess kant, inte bara mellan fönstrets
ram och bakgrunden: ca 12 enheter, annars ser innehållet tryckt ut. Bakgrunden ligger nära
fönstrets kant och innehållet flyttas in. Marmorn i `InsetFrameTemplate` blir nästan svart vid
`SetVertexColor(0.4, …)`; 0,7 ligger närmare spelets egna fönster.

### Samma storlek mellan flikar
Ett fönster som krymper och växer när man byter flik känns oroligt. Låt den kortare fliken ta
minst den andras höjd. Fyll gärna den tomma ytan med en kort hjälptext när listan är kort.

### Luft och storlek
- Lite mer luft mellan grupperna och under sökrutan än spelets egen: 8–10 enheter.
- Behåll rubrikernas typsnitt (`GameFontNormal`). Nästa mindre, `GameFontNormalSmall`, blir
  för litet på en tv med handkontroll.
- Texten och knapparna i fönstrets mitt, inte i hörnen, när det inte finns något annat.

## Det som oftast blir rörigt

- Egna linjer, ramar och antal vid varje rubrik. Använd spelets delar och låt luften
  skilja grupperna åt.
- Fler knappar. En kugghjulsknapp med en kort meny är bättre än tre små knappar.
- Egna färger och bilder där spelet redan har en mall.
- Spelets egna delar som fungerar redan: flikar, sökruta, pengar, de gula ramarna på quest-
  saker och knapptipsen längst ned med handkontroll. Rör dem inte.

## Lärdomar från Tidy Pack 1.0.1 (2026-11-10, 1.60.1)

### En knapp i fönsterhuvudet

En egen knapp bredvid stängknappen (`frame.CloseButton` i `PortraitFrameFlatTemplate`) syntes
inte, trots `SetFrameLevel(fönstret + 30)`: titelraden ritades över den. Menyn och tooltipen
fungerade, så knappen fanns där. Med `SetFrameStrata("HIGH")` syntes den. Syns inte en knapp
som ändå går att klicka på: byt lager (strata), inte bara nivå.

En grå bild blir gul med `texture:SetDesaturated(true)` och `texture:SetVertexColor(1, 0.82, 0)`,
och en ram görs av fyra tunna `SetColorTexture`-linjer på en mörk botten. (Byggt men inte
bekräftat i spelet.)

### Text på flera rader

En `FontString` med `SetWordWrap(false)` visar bara första raden av en text med radbrytningar
och kapar den med "...". Gör en `FontString` per rad.

### Små versioner av spelets egna rutor

En föremålsruta (`ContainerFrameItemButtonTemplate`) blir mindre med `button:SetScale(0.7)`.
Avstånden i `SetPoint` räknas då i rutans egna enheter, så dela dem med skalan. Nollställ
skalan när rutan används i en annan vy.

### Listor som kan bli långa

Användaren väntar sig en lista där man öppnar **en sak i taget**: avsnitt (rubrik med antal och
plus/minus) → en rad per sak → innehållet först när raden öppnas. Att öppna ett avsnitt ska
inte visa allt innehåll på en gång. Spara vad som är öppet i sparad data, börja hopfällt, och
öppna bara det som kräver handling (t.ex. klara quests). I en öppen rad: en rad per föremål
med en liten ruta följd av texten – inte en rad rutor och en lista texter bredvid.

### Tomma band

Ett band som är tomt i en flik men används i en annan (t.ex. sökrutans plats) fylls bäst med
en kort sammanfattning: "8 quests need items – 1 ready to turn in".

### Göra en funktion lätt att hitta

Att släppa en sak på en knapp är svårt att komma på. Fyra små led som tillsammans lär ut ett
modifierat klick, utan att ligga i vägen för den som redan kan det:

1. **Ett tips som går att stänga**, de första gångerna fönstret öppnas (en räknare och
   `dismissed` i sparad data; försvinner också när spelaren själv använder funktionen). Räknaren
   tar slut under testning – ge användaren en `/run`-rad som nollställer den.
2. **Ett märke medan tangenten hålls ner**: eventet `MODIFIER_STATE_CHANGED` (tangenten `LALT`
   eller `RALT`) visar ett litet "..." på varje ruta.
3. **En rad i tooltipen**: "Alt-click: ... options".
4. **Släppplatsen säger vad den gör** medan spelaren håller en sak ("Drop here for options").
   Det är också handkontrollens väg, eftersom den saknar Alt.

Välj Alt för klick på saker i väskan: Shift delar högar och länkar i chatten, Ctrl öppnar
förhandsvisningen (spelets standardbeteende, från minnet). Ett klick med `HookScript("OnClick")`
körs efter spelets eget, som kan ha plockat upp saken: anropa `ClearCursor()` innan menyn
öppnas. Använd bara vänsterklick – högerklick använder saken.

### Inställningssidan

- Ordna avsnitten efter hur spelaren möter addonet (fönstret, handlaren, quests, skräp), inte
  efter när funktionerna byggdes.
- Namnge en inställning efter var den gäller: "Lock items at merchants", inte "Lock quest and
  set items". Detaljerna står i tooltipen.
- Varje undersida får en knapp på huvudsidan (`CreateSettingsButtonInitializer`).
- Använd samma ord överallt (inte "star" på ett ställe och "favorite" på ett annat). Lista alla
  texter (`grep` på `L["`) och läs dem i ett svep före ett släpp.

## Lärdomar från Tidy Pack 1.2.0 (2026-11-15, 1.60.1)

### Text i samma rad som pengarna
Spelets pengar (`SmallMoneyFrameTemplate`) har större siffror än `GameFontHighlightSmall`. Med
båda centrerade i raden slutade pengarna 3 pixlar längre ned och såg lägre ut. Mät på en
skärmbild och flytta den mindre texten (Tidy Pack: 2 enheter ned).

### Tooltips som hör ihop ser likadana ut
Samma form för "N free" i väskorna och i banken: rubrik, totalen på en guldrad
(`NORMAL_FONT_COLOR`), en rad per väska, och specialväskor i grått (de räknas inte i totalen).

### Andra karaktärer i en tooltip
Namn i klassfärg (`C_ClassColor.GetClassColor(klass):WrapTextInColorCode(namn)`) med
`GameTooltip:AddDoubleLine`, den man spelar först, sedan flest överst, högst 8 rader, en rad
"+N more characters" och en total sist. Visa inget extra när bara den egna karaktären har saken.


## Lärdomar från Tidy Pack 1.3.0 (2026-11-28, 1.60.1.71139)

### En rad längst ned med text, ikoner och pengar
Ögat läser raden efter mitten på det som är störst. Ställ allt på samma höjd: räkna ut radens
mitt, och lägg varje del så att dess egen mitt hamnar där – en ikon med ett antal under räknas
som ikon och antal tillsammans. I Tidy Pack hamnade texten "N free", väskikonerna och pengarna
1 enhet över radens mitt; pengarna lyftes 3 enheter, och rutorna ovanför räknades 3 enheter
mindre från pengarna, så att de stod kvar och fönstret behöll sin höjd. Mät på en skärmbild
efter varje ändring (användarens skärmbilder 2026-11-28: först såg väskorna låga ut, sedan
pengarna).

### Flytta ett av spelets fönster
Spelet lägger väskfönstret på samma ställe varje gång det placerar det
(`UpdateContainerFrameAnchors`), så det räcker inte att flytta fönstret en gång. Så gjorde
Tidy Pack (byggt 2026-11-28; att det följer med efter `/reload` och hos bankiren är inte provat
i spelet):

- **Ett osynligt handtag över titelraden**: en egen ram med `EnableMouse(true)`,
  `RegisterForDrag("LeftButton")`, `SetFrameStrata("HIGH")`, och `StartMoving` /
  `StopMovingOrSizing` på fönstret. Handtaget slutar före stängknappen och andra knappar i
  huvudet (Tidy Pack: 52 enheter från högerkanten) – över hela raden tog det stängknappens
  klick [spelet 2026-11-28]. Sökrutan ligger högre i samma lager och fungerar. Inget
  `OnMouseUp` på handtaget, så att handkontrollens markör inte räknar det som en knapp.
- **Spara hörnet som fönstret växer från**: väskfönstret växer uppåt och åt vänster, så spara
  nedre högra hörnet mätt från skärmens nedre högra hörn, i `UIParent`s enheter
  (`frame:GetEffectiveScale() / UIParent:GetEffectiveScale()`). Då stämmer platsen även när
  fönstret byter storlek eller skala.
- **Sätt tillbaka platsen efter spelets**: `hooksecurefunc("UpdateContainerFrameAnchors", …)`
  och `SetPoint("BOTTOMRIGHT", UIParent, "BOTTOMRIGHT", …)`.
- `SetClampedToScreen(true)`, och `SetUserPlaced(false)` efter flytten så att spelet inte
  sparar platsen själv. Kontrollera `frame:IsProtected() and InCombatLockdown()` innan
  fönstret flyttas.
- **Återställ** med en knapp på inställningssidan ("Bag window position" → Reset), som tar
  bort den sparade platsen; spelet lägger fönstret på sin plats nästa gång.
- Med handkontroll går fönstret inte att dra, men det står kvar där musen lämnade det.
