# Intervjun

Målet är att få allt som behövs för designförslaget med högst tre rundor frågor.
Användaren programmerar inte, så frågorna handlar om vad de vill se och göra i spelet,
aldrig om kod.

## Grundregler

- **Hoppa över det som redan är sagt.** Läs vad användaren har skrivit och vad som står
  i en befintlig `AGENTS.md` innan du frågar. Fråga aldrig om samma sak två gånger.
- **Rekommendera alltid.** Lägg det svar du rekommenderar först och märk det
  "(Rekommenderas)". Användaren ska kunna svara "ja" på allt.
- **Högst fyra frågor per runda.** Varje fråga har två till fyra svarsalternativ. Det
  passar verktyg för flervalsfrågor (i Claude Code `AskUserQuestion`), och användaren
  kan alltid svara med egen text.
- **Inga fackord.** Säg "inställningssida i spelets meny", inte "Settings API". Behöver
  du ett fackord, förklara det med en halv mening.
- **Ingen fråga om sådant du kan ta reda på själv.** Hämta Interface-nummer, författarnamn
  (t.ex. från `git config user.name`) och liknande på egen hand och fråga bara om det
  inte går.

## Runda 1 – idén (fritext)

Hoppa över rundan om användaren redan har beskrivit idén tydligt.

> Berätta med egna ord vad addonet ska göra. Vad vill du se eller kunna göra i spelet,
> och i vilka lägen – till exempel i städer, när du questar, i dungeons eller i strid?
> Har du sett något liknande i ett annat addon får du gärna nämna det.

Gör sedan, utan att fråga:
1. Dela upp idén i konkreta funktioner.
2. Klassa varje funktion med ✅/⚠️/⛔ enligt steg 3 i `SKILL.md`.
3. Finns det ⛔ eller viktiga ⚠️: förklara dem kort nu och föreslå alternativ, så att
   rundorna 2 och 3 bygger på något som går att göra.

Är idén vag, ställ högst två följdfrågor i fritext, t.ex. "Ska siffran synas hela tiden
eller bara när du öppnar väskan?".

## Runda 2 – utseende, styrning och minne

Ställ bara de frågor som idén inte redan besvarar.

**Fråga 1 – Hur ska addonet synas?** (flera val)
- Ett eget fönster som du kan flytta (Rekommenderas när addonet visar en lista eller flera värden)
- Text eller en ikon på skärmen som alltid syns
- Extra rader i spelets tooltips (rutan som visas när du håller musen över något)
- Bara meddelanden i chatten

Visar addonet något på skärmen gör du en skiss i designförslaget (`sketches.md`), så att
användaren ser hur det blir innan något byggs.

**Fråga 2 – Hur vill du styra addonet?** (flera val)
- En inställningssida i spelets meny, under Esc → Options → AddOns (Rekommenderas)
- Ett kommando i chatten, t.ex. `/bagcounter`
- En rad i addonfacket, knappen med addonikoner vid minikartan
- En tangent som du väljer under tangentbindningarna

**Fråga 3 – Ska addonet komma ihåg något mellan inloggningar?**
- Ja, samma för alla dina karaktärer (Rekommenderas för inställningar)
- Ja, separat för varje karaktär
- Både och – vissa saker per konto, andra per karaktär
- Nej, inget behöver sparas

**Fråga 4 – Ska addonet bete sig annorlunda i strid?** Ställ den bara när en funktion
fick ⚠️ på grund av strid. Formulera alternativen efter funktionen, t.ex.:
- Dölj fönstret i strid (Rekommenderas)
- Visa det men utan siffror som inte får räknas på i strid
- Gör ingen skillnad (bara om funktionen inte påverkas)

## Runda 3 – namn, språk och spelversion

**Fråga 1 – Namn.** Föreslå ett namn utifrån idén.
- `<Förslag>` (Rekommenderas) – blir mappnamn och filnamn, så inga mellanslag eller å, ä, ö
- `<Alternativ>`

Föreslå namn som klarar CurseForges regler, ifall addonet publiceras senare: unika, på
engelska, utan "WoW", "Warcraft", "Addon" eller versionsnummer. `BagCounter` går bra,
men inte `WoWBagAddon2`.

Titeln i spelet får ha mellanslag (`Bag Counter`). Slash-kommandot blir namnet med gemener
(`/bagcounter`), om det inte krockar med ett känt kommando. Fråga om kommandot bara om
användaren valde det i runda 2 och namnet blir långt; föreslå då en förkortning.

**Fråga 2 – Språk i spelet.** Förklara först att WoW inte finns på svenska, så svenska
spelare har spelet på engelska.
- Engelska (Rekommenderas)
- Engelska och översatt till spelets elva språk – addonet följer spelets språk, och spelaren
  kan välja ett annat (maskinöversatt, rättelser välkomna)
- Svenska – bara du förstår texten

Mallen `Locales.lua` gör att all text går att översätta senare, oavsett svar. Hur:
`../../wow-maintain/references/translations.md`.

**Fråga 3 – Spelversion.** Kontrollera först vilka spelversioner som är installerade:
raderna i `.build.info` (se Interface-numret nedan) eller mapparna i spelmappen (fråga 4).
Finns bara en, lägg den först och rekommendera den. Annars rekommenderas retail.
- Retail, den vanliga versionen av WoW (Rekommenderas)
- WoW Forever, Blizzards version av det ursprungliga WoW (släppt 4 november 2026)
- En Classic-version (fråga i så fall vilken)
- Både retail och Classic

WoW Forever (Blizzards kodnamn Camelot) körs på retail-klienten. Nästan alla retail-API:er
finns där, och samma addonrestriktioner gäller som i Midnight (secret values, spärrad
stridslogg). Forever har också egna ändringar och funktioner, t.ex. ett eget läge för
handkontroll. Skriv i `AGENTS.md` att målklienten är WoW Forever och vilken version
(t.ex. 1.60.1), och verifiera API:er mot grenen `forever` (skillen `wow-api-lookup`).

**Fråga 4 – Var spelar du?**
- På den här datorn – jag länkar in addonet i spelet åt dig (Rekommenderas)
- På en annan dator – du får en zip-fil att kopiera
- Vet inte än

Kontrollera själv först: på macOS finns spelet normalt i `/Applications/World of Warcraft/`,
med en mapp per spelversion: `_retail_` för retail och `_forever_` för WoW Forever
(1.60.1, november 2026). Classic-versionerna har egna mappar. Addons ligger i
`<mappen för spelversionen>/Interface/AddOns/`, och finns den mappen inte än kan du skapa
den. Finns spelversionens mapp kan du fråga "Spelar du på den här datorn?" i stället.

## Interface-numret

Numret talar om för spelet vilken version addonet är byggt för. Är det fel markeras
addonet som inaktuellt. Hämta det i den här ordningen och skriv i `AGENTS.md` var det
kom ifrån:

1. **Från spelet**: be användaren skriva `/dump select(4, GetBuildInfo())` i chatten och
   berätta siffran.
2. **Från installationen**: filen `.build.info` i spelmappen (`World of Warcraft/`) har en
   rad per installerad spelversion, med versionen, t.ex. `12.1.5.70783`. Interface-numret
   bildas som `12 * 10000 + 1 * 100 + 5 = 120105`. Kontrollera produkten i radens sista
   kolumn: `wow` är retail och `wowf` är WoW Forever (t.ex. `1.60.1.70862`, som ger
   `1 * 10000 + 60 * 100 + 1 = 16001`).
3. **Från webben**: sidan "TOC format" på warcraft.wiki.gg listar aktuella värden för
   alla spelversioner, även WoW Forever. Versionen i Blizzards egen källkod syns också i
   commit-meddelandena i GitHub-repot `Gethe/wow-ui-source` och räknas om på samma sätt:
   grenen `live` för retail (t.ex. `12.1.5 (70783)` → 120105) och grenen `forever` för
   WoW Forever (t.ex. `1.60.1 (70862)` → 16001).

Ta aldrig numret från ditt minne.

## Publicering

Fråga bara om användaren själv tar upp att dela addonet med andra. Bygg addonet färdigt
först, och följ sedan skillen `wow-release`. Annars bygger du addonet för användarens
eget bruk.

## Efter intervjun

Gå vidare till designförslaget (steg 4 i `SKILL.md`). Svaren och besluten skrivs in i
avsnittet Beslut i addonets `AGENTS.md`.
