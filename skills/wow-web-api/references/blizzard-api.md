# Blizzards Web API

Uppgifterna är hämtade 2026-11-11 från Blizzards utvecklarportal
(community.developer.battle.net, som ersätter den gamla adressen develop.battle.net) och
från "Blizzard Developer API Terms of Use" (senast ändrade 2019-10-01). Kontrollera
portalen om något verkar ha ändrats.

## Tillgång

Användaren gör de här stegen själv:

1. **Battle.net-konto** med **Battle.net Authenticator** (tvåstegsverifiering). Det krävs
   för all användning av API:t.
2. **Logga in** på community.developer.battle.net och **godkänn Blizzard Developer API Terms
   of Use**.
3. **API Access → Create New Client**:
   - **Client Name**: ett namn som är unikt bland alla utvecklare och kan synas för
     användarna. Inga Blizzard-varumärken (se villkoren nedan).
   - **Redirect URIs**: behövs bara om spelare ska logga in med sitt Battle.net-konto (se
     OAuth nedan). Måste vara en https-adress.
   - **Service URL**: adressen till tjänsten, eller kryssrutan för att det inte finns någon.
   - **Intended Use**: en mening om vad klienten ska göra, t.ex. "A Discord bot that shows
     World of Warcraft character information to our guild."
   - Högst 50 klienter per utvecklare.
4. **Generate New Secret** på sidan Manage Client. Kopiera **Client ID** och **Client
   Secret** och skriv in dem i projektets `.env`-fil (aldrig i chatten, aldrig i git). En ny
   hemlighet kan skapas senare; den gamla gäller då så länge användaren väljer.

## Nyckel (OAuth)

API:t kräver en åtkomstnyckel (access token). Det finns två sätt att få en:

| Sätt | Används för | Hur |
|---|---|---|
| **Client credentials** | Nästan allt: spelets data, karaktärer, guilder, realms, auktioner | Programmet frågar med sitt Client ID och Client Secret |
| **Authorization code** | Spelarens eget konto: alla hans karaktärer och samlingar (`/profile/user/wow` och dess undersidor, `/userinfo`) | Spelaren loggar in hos Blizzard och godkänner, scope `wow.profile` (och `openid` för `/userinfo`) |

- **Token-adress**: `https://oauth.battle.net/token` (US, EU och Asien), Kina
  `https://oauth.battlenet.com.cn/token`. Inloggningssidan för authorization code är
  `https://oauth.battle.net/authorize`.
- **Client credentials** med curl:
  `curl -u {client_id}:{client_secret} -d grant_type=client_credentials https://oauth.battle.net/token`
- **Nyckeln gäller i 24 timmar.** Spara den och återanvänd den, och hämta en ny när ett anrop
  svarar 401.
- **Skicka nyckeln i headern** `Authorization: Bearer {access_token}`.
- **Authorization code**: använd ett färdigt OAuth-bibliotek, som Blizzard rekommenderar,
  och skriv inte flödet själv. Kontrollera en nyckel med `/check_token?token={token}`.

## Adresser, regioner och språk

| Region | Adress | Språk (`locale`) |
|---|---|---|
| Nordamerika | `https://us.api.blizzard.com` | `en_US`, `es_MX`, `pt_BR` |
| Europa | `https://eu.api.blizzard.com` | `en_GB`, `es_ES`, `fr_FR`, `ru_RU`, `de_DE`, `pt_PT`, `it_IT` |
| Korea | `https://kr.api.blizzard.com` | `ko_KR` |
| Taiwan | `https://tw.api.blizzard.com` | `zh_TW` |
| Kina | `https://gateway.battlenet.com.cn` | `zh_CN` |

Svenska spelare spelar på europeiska realms: region `eu`, språk `en_GB`. Data finns bara i
sin region – en karaktär på en EU-realm finns inte i `us`. Utan `locale` innehåller
textfälten alla språk; med `locale` bara ett.

## Namnrymder

Varje anrop till WoW:s API:er kräver en namnrymd, som parametern `?namespace=` eller
headern `Battlenet-Namespace:`. Varje endpoint i dokumentationen anger vilken.

| Spelversion | Speldata | Händelser (priser, rankingar) | Profiler (karaktärer, guilder) |
|---|---|---|---|
| Retail | `static-{region}` | `dynamic-{region}` | `profile-{region}` |
| Classic Era | `static-classic1x-{region}` | `dynamic-classic1x-{region}` | `profile-classic1x-{region}` |
| Mists of Pandaria Classic | `static-classic-{region}` | `dynamic-classic-{region}` | `profile-classic-{region}` |
| Burning Crusade Classic (Anniversary) | `static-classicann-{region}` | `dynamic-classicann-{region}` | `profile-classicann-{region}` |

`{region}` är `us`, `eu`, `kr`, `tw` eller `cn`, t.ex. `profile-eu`. Dokumentationen har inga
namnrymder för WoW Forever (2026-11-11).

## Gränser

- **36 000 anrop i timmen och 100 i sekunden** per klient. Över timgränsen blir svaren
  långsammare; över sekundgränsen svarar API:t 429 resten av sekunden.
- Spara svar och fråga inte om samma sak i onödan. Använd inte flera klienter eller andra
  tjänster för att komma runt gränsen – det förbjuder villkoren.
- Karaktärsdata uppdateras när spelaren loggar ut, och guilddata med jämna mellanrum.
- Svaret 404 betyder oftast att karaktären inte finns, inte har loggat in på länge eller
  har fel realm eller stavning.

## Vad som finns

**Speldata** (`/data/wow/...`): Achievement, Auction House (auktioner per connected realm
och commodities för hela regionen), Azerite Essence, Connected Realm, Covenant, Creature,
Guild Crest, Heirloom, Housing Decor, Item, Item Appearance, Journal (expansioner,
instanser, bossar), Media Search, Modified Crafting, Mount, Mythic Keystone Affix, Mythic
Keystone Dungeon, Mythic Keystone Leaderboard, Mythic Raid Leaderboard, Neighborhood, Pet,
Playable Class, Playable Race, Playable Specialization, Power Type, Profession, PvP Season,
PvP Tier, Quest, Realm, Region, Reputations, Spell, Talent, Tech Talent, Title, Toy och WoW
Token.

**Profiler** (`/profile/wow/character/{realmSlug}/{characterName}/...`): profil,
achievements och statistik, utseende, samlingar (mounts, husdjur, leksaker, transmog,
heirlooms, dekor), dungeons och raider, utrustning, hus, jägarens husdjur, bilder
(`character-media`), Mythic+-profil per säsong, yrken, PvP, quests, rykte, talanger,
statistik, titlar och `status`. Guilder: `/data/wow/guild/{realmSlug}/{nameSlug}` med
`roster`, `achievements` och `activity`.

Några användbara exempel:

| Vill visa | Endpoint | Namnrymd |
|---|---|---|
| WoW Tokens pris | `/data/wow/token/index` (priset i koppar – dela med 10 000 för guld) | `dynamic` |
| En karaktär | `/profile/wow/character/{realmSlug}/{namn}` | `profile` |
| Utrustning och item level | `.../{namn}/equipment` | `profile` |
| Mythic+-betyg | `.../{namn}/mythic-keystone-profile` | `profile` |
| Porträtt och bilder | `.../{namn}/character-media` | `profile` |
| Guildens medlemmar | `/data/wow/guild/{realmSlug}/{guildSlug}/roster` | `profile` |
| Realms | `/data/wow/realm/index` | `dynamic` |
| Ett föremål och dess ikon | `/data/wow/item/{id}` och `/data/wow/media/item/{id}` | `static` |

- **Realm slug**: realmens namn med gemener, mellanslag som bindestreck och utan apostrofer,
  t.ex. "Argent Dawn" → `argent-dawn`, "Kel'Thuzad" → `kelthuzad`. Säkrast är att slå upp
  slugen i realm-listan.
- **Karaktärsnamn** med gemener, och kodat för adresser om det har å, ä, ö eller andra
  tecken.
- Varje svar har länkar (`href`) till närliggande data. Följ dem i stället för att bygga
  adresser själv när det går.

## Blizzards villkor i korthet

Sammanfattning med egna ord av "Blizzard Developer API Terms of Use". Användaren godkänner
dem själv; ge ingen juridisk rådgivning.

| Regel | Betyder i praktiken |
|---|---|
| Inga betalfunktioner | Inget som kostar pengar, ingen premiumversion, inga donationskrav innan något fungerar, ingen reklamfilm före en funktion |
| Ingen marknadsföring med datan | Datan får inte användas i reklam, säljas eller lämnas till annonsnätverk eller datamäklare |
| Blizzard är källan | Ange tydligt att datan kommer från Blizzard, utan att det ser ut som att Blizzard står bakom |
| Inga Blizzard-varumärken i namnet | Inte "WoW", "Warcraft", "Blizzard" eller liknande i appens namn eller adress |
| Högst 30 dagar | Data får sparas högst 30 dagar. För WoW kan man i stället kontrollera att karaktären finns kvar (`status`), och ta bort den om inte. |
| Integritetspolicy | Appen måste ha en integritetspolicy om hur datan används |
| Skydda datan och nyckeln | Nyckeln är hemlig och delas med ingen. Läcker data: meddela Blizzard inom 24 timmar. |
| Lämpligt innehåll | Inget stötande innehåll, inom ESRB "T". Inte riktat till barn under 13 år. |
| Gynna spelarna | Inget som skadar Blizzards spel, tjänster eller spelare, eller ger orättvisa fördelar |
| Ingen skrapning | Hämta bara data via API:t, inte från Blizzards webbsidor |
| Spelare kan dra sig ur | Ber någon att deras data tas bort: sluta använda den och radera den direkt |
| Blizzard kan stänga av | API:t kan ändras eller stängas när som helst |
