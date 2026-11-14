---
name: wow-midnight-restrictions
description: >-
  Vad World of Warcraft-addons får och inte får göra sedan Midnight (12.x): secret
  values, när restriktionerna gäller (strid, bossar, Mythic+, PvP, dungeons och raider,
  chatt), vad addons kan visa men inte räkna på, stridsloggen, addonmeddelanden och hur
  man testar restriktionerna. Använd den här skillen när du bedömer om en addonidé går
  att genomföra, när en funktion rör strid, hälsa, auror, cooldowns, besvärjelser,
  fiender, bossar, chatt eller kommunikation mellan spelare, när ett fel nämner "secret"
  eller blockerade handlingar, eller när någon frågar "är det här tillåtet".
---

# Midnight-restriktionerna

Sedan Midnight (12.0) begränsar Blizzard medvetet vad addons kan göra med
stridsinformation. Avsikten enligt Blizzard: addons ska inte ge en konkurrensfördel i
strid, och bossar ska inte behöva designas runt automatisering. Addons får **visa**
stridsinformation, men inte **veta** den – alltså inte räkna på den, jämföra den eller
fatta beslut utifrån den. Kosmetisk anpassning av gränssnittet är inte tänkt att stoppas.

Restriktionerna ändras i nästan varje patch. Allt nedan gäller 12.1.5 (november 2026).
Kontrollera varje enskilt API med `wow-api-lookup` – Blizzards genererade dokumentation
anger per API om det kan returnera secret values (`SecretArguments`, och villkor som
`SecretWhenInCombat`) – och läs sidan `Patch_<version>/API_changes` på warcraft.wiki.gg
för patchar efter 12.1.5.

## När restriktionerna gäller

`Enum.AddOnRestrictionType` beskriver lägena:

| Typ | När |
|---|---|
| `Combat` | Spelaren påverkar en strid |
| `Encounter` | Spelaren deltar i en bossstrid i en instans |
| `ChallengeMode` | En Mythic+-dungeon pågår och är inte klar |
| `PvPMatch` | En PvP-match pågår |
| `Map` | Spelaren är på en karta med addon-restriktioner, t.ex. dungeons och raider |
| `Chat` | Addonkommunikation i chatten är begränsad |

Läs läget med `C_RestrictedActions.IsAddOnRestrictionActive(type)` eller
`C_RestrictedActions.GetAddOnRestrictionState(type)`, och lyssna på eventet
`ADDON_RESTRICTION_STATE_CHANGED` (argument: `type`, `state`). För chatt finns också
`C_ChatInfo.InChatMessagingLockdown()`.

## Secret values

När en restriktion är aktiv returnerar vissa API:er och events ett *secret value* i
stället för det vanliga värdet. Addonkod kan:

- spara värdet i variabler och tabellfält och skicka det vidare till funktioner
- sätta ihop det med text (`..`, `string.format`, `string.join`)
- visa det med vissa widgetmetoder, bland annat `FontString:SetText`,
  `FontString:SetFormattedText`, `StatusBar:SetValue`, `StatusBar:SetMinMaxValues`,
  färg- och alfametoder och `Cooldown:SetCooldown`
- färglägga utifrån värdet med `C_CurveUtil.CreateCurve` och
  `C_CurveUtil.CreateColorCurve`, och visa tid med `C_DurationUtil.CreateDuration`

Addonkod kan **inte** – försöket ger ett Lua-fel direkt:

- räkna (`+`, `-`, `*`, `/`), jämföra (`<`, `==`) eller testa värdet i `if`
- mäta längden (`#`), använda värdet som tabellnyckel eller indexera det

`type(value)` fungerar. Kontrollera värden med `issecretvalue(value)` och
`canaccessvalue(value)`, och tabeller med `issecrettable(t)` och `canaccesstable(t)`.
En widget som har tagit emot ett secret value kan själv börja returnera secret values
från andra metoder.

Exempel på data som kan bli secret: hälsa och kraft för andra enheter (`UnitHealth`),
auror, cooldowns, besvärjelser som kastas, hot, namn och klass på enheter i strid samt
chattmeddelanden under chattlåsning.

## Annat som är spärrat

- **Stridsloggen**: att registrera `COMBAT_LOG_EVENT` eller
  `COMBAT_LOG_EVENT_UNFILTERED` ger ett fel. Bygg inga funktioner på stridsloggen.
- **Chatt och addonmeddelanden**: under chattlåsning (i instanser, bossstrider,
  Mythic+ och PvP) kan addons inte läsa chatten som vanligt, och
  `C_ChatInfo.SendAddonMessage` tar inte emot secret values. Planera kommunikation
  mellan spelare till lägen utan låsning.
- **Skyddade funktioner i strid** gäller som förut: säkra ramar får inte visas, döljas,
  flyttas eller ändras medan `InCombatLockdown()` är sant. Det är en separat regel från
  secret values. Hur ett addon undviker att spelet blockerar det – taint, säkra knappar
  och spelets delade rutor – står i skillen `wow-combat-and-taint`.

## Blizzards egna ersättare

För en del av det som addons tidigare gjorde har Blizzard byggt egna system som addons
kan läsa eller visa på sitt sätt. Verifiera API:erna innan du använder dem:

- skademätare: `C_DamageMeter`
- tidslinje för bossförmågor: `C_EncounterTimeline`
- bossvarningar: `C_EncounterWarnings`
- Blizzards cooldownhanterare (Cooldown Manager) i standardgränssnittet

## Bedöma en idé

| Idétyp | Bedömning |
|---|---|
| Väskor, bank, samlingar, yrken, auktioner, kartor, quests, utseende, chattens utseende | ✅ Oftast utan hinder |
| Visa egen hälsa, kraft, auror eller cooldowns i ett eget utseende | ⚠️ Går som visning med widgetmetoderna ovan, men addonet kan inte räkna eller välja utifrån värdena i strid |
| Visa information om fiender eller bossar | ⚠️ Begränsat – kontrollera varje API, eller använd Blizzards egna system |
| Varningar som bygger på att addonet tolkar stridsdata | ⛔ Går normalt inte. Alternativ: Blizzards bossvarningar och tidslinje |
| Rotationshjälp, "tryck på den här knappen nu", automatiska val i strid | ⛔ Går inte, och strider mot syftet |
| Skademätare byggd på stridsloggen | ⛔ Stridsloggen är spärrad. Alternativ: visa `C_DamageMeter` |
| Synka data mellan spelare i dungeons och raider | ⚠️ Begränsat av chattlåsningen – synka före eller efter |

Är en idé ⛔: säg det rakt, förklara varför med en mening och föreslå det närmaste som
är tillåtet. Försök aldrig kringgå restriktionerna.

## Testa restriktionerna

Restriktionerna kan simuleras utan att gå in i strid, med konsolvariabler som inte sparas
mellan omstarter, t.ex. `/console addonCombatRestrictionsForced 1` (och `0` för att stänga
av). Motsvarande finns för `Map`, `Chat`, `PvPMatch`, `Encounter` och `ChallengeMode`:
`addonMapRestrictionsForced`, `addonChatRestrictionsForced`,
`addonPvPMatchRestrictionsForced`, `addonEncounterRestrictionsForced` och
`addonChallengeModeRestrictionsForced`. Testa ändå alltid i riktig strid också, t.ex.
mot en träningsdocka.

## Källor

- warcraft.wiki.gg: "Secret Values", "Patch 12.0.0/API changes" och senare
  `Patch_<version>/API_changes`
- Blizzards genererade API-dokumentation (`/api` i spelet, wow-MCP:n eller
  `Blizzard_APIDocumentationGenerated` i GitHub-repot `Gethe/wow-ui-source`)
