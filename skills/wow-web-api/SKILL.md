---
name: wow-web-api
description: >-
  Bygger saker utanför spelet med Blizzards Web API (Battle.net API): Discord-botar,
  webbsidor, skript och kalkylark som hämtar World of Warcraft-data från Blizzards servrar
  – karaktärer, utrustning, Mythic+, guildmedlemmar, realms, auktionshuset, WoW Token,
  föremål och bilder. Täcker hur man får tillgång (utvecklarportalen, klient, nyckel),
  OAuth, regioner och namnrymder, gränser, Blizzards villkor och en färdig mall för en
  Discord-bot. Använd den här skillen när användaren vill bygga något som inte är ett
  addon, nämner Blizzard API, Battle.net API, Discord-bot, guildsida, att hämta
  karaktärsdata, priser eller rankingar utanför spelet – även om det bara beskrivs som
  "en bot som visar ..." eller "en sida som listar ...".
---

# Bygga med Blizzards Web API

Ett addon körs inne i spelet. Blizzards Web API är något annat: Blizzards servrar svarar på
frågor över internet, så att program utanför spelet – en Discord-bot, en webbsida, ett
skript – kan visa WoW-data. API:t kan bara **läsa** data. Det kan inte styra spelet eller
skicka något till det, och karaktärsdata uppdateras först när spelaren loggar ut.

Användaren programmerar inte. Led dem som i `wow-new-addon`: förstå idén, kontrollera att
den är tillåten, visa ett förslag, bygg, och testa tillsammans.

Filer i den här skillen:

| Fil | När du läser den |
|---|---|
| `references/blizzard-api.md` | Alltid – tillgång, OAuth, adresser, namnrymder, gränser, villkor och vilka API:er som finns |
| `references/discord-bot.md` | När det ska bli en Discord-bot |
| `assets/discord-bot/` | Mallen för en Discord-bot i Node.js |

## Säkerhet – gäller hela tiden

- **Användaren gör själv**: skapar konton, slår på Battle.net Authenticator, godkänner
  villkor, skapar klienter och nycklar, och skriver in dem i `.env`-filen. Be aldrig om
  en nyckel, ett lösenord eller en bot-token i chatten. Klistrar användaren ändå in en:
  använd den inte, och be dem skapa en ny och ta bort den gamla.
- **`.env` hamnar aldrig i git.** Mallens `.gitignore` utesluter den. Kontrollera det
  innan varje commit.
- **Fråga först** innan något blir offentligt eller lämnar datorn: bjuda in en bot till en
  server, starta den på en server på internet, publicera kod eller en webbsida.

## 1. Förstå idén och kontrollera den

1. Fråga vad användaren vill se, var (Discord, webbsida, kalkylark) och för vilka (sig
   själv, en guild, alla).
2. Kontrollera i `references/blizzard-api.md` att datan finns i API:t. Det finns inte allt
   som syns i spelet – t.ex. inga stridsloggar, ingen chatt och inget som händer just nu i
   spelet.
3. Kontrollera Blizzards villkor (tabellen i `references/blizzard-api.md`): inga
   betalfunktioner, Blizzard anges som källa, inga Blizzard-varumärken som "WoW" eller
   "Warcraft" i namnet, data sparas högst 30 dagar, och en integritetspolicy.
4. Klassa varje önskad funktion ✅/⚠️/⛔ och visa ett kort förslag med vardagliga ord. Vänta
   på ett ja.

## 2. Ge användaren tillgång

Gå igenom stegen i "Tillgång" i `references/blizzard-api.md` med användaren, ett i taget.
För en Discord-bot behövs dessutom en Discord-app, enligt `references/discord-bot.md`.

## 3. Bygg

- **Discord-bot**: utgå från `assets/discord-bot/` och följ `references/discord-bot.md`.
- **Annat** (webbsida, skript, kalkylark): återanvänd `assets/discord-bot/src/blizzard.js`.
  Den hämtar nyckeln, sparar den i 24 timmar, sätter rätt namnrymd och språk och
  hanterar gränserna.
- Verifiera varje endpoint och dess svar i Blizzards dokumentation
  (community.developer.battle.net) innan koden bygger på den. Gissa aldrig fältnamn – hämta
  ett riktigt svar och titta på det.
- Visa alltid "Data: Blizzard Entertainment" eller liknande där datan visas.

## 4. Testa och lämna över

1. Kör på användarens dator först, mot en testserver i Discord eller en lokal sida.
2. Prova med riktiga namn, ett namn som inte finns, och en realm med mellanslag eller
   apostrof i namnet.
3. Skriv en `AGENTS.md` i projektet: syfte, vilka API:er som används, var nycklarna ligger
   (aldrig nycklarna själva), hur man startar och testar.
4. Ska det köras dygnet runt behövs en dator eller server som alltid är igång – se
   "Driftsättning" i `references/discord-bot.md`. Fråga innan något läggs ut.
