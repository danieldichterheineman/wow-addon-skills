# En Discord-bot med WoW-data

Mallen i `assets/discord-bot/` är en bot i Node.js med biblioteket discord.js (version 14,
kräver Node 20.6 eller senare för mallens `--env-file`). Den har två slash-kommandon:
`/wowtoken` visar WoW Tokens pris och `/character` visar en karaktärs nivå, klass, item
level och Mythic+-betyg. Bygg vidare på den.

Uppgifterna om Discord är hämtade 2026-11-11 från Discords utvecklardokumentation
(docs.discord.com/developers). discord.js 14.28.1 och discord.py 2.7.1 var de senaste
versionerna. Python med discord.py går lika bra om användaren hellre vill det.

## Begrepp

| Ord | Betyder |
|---|---|
| App | Botens registrering hos Discord, i Developer Portal |
| Bot-token | Botens lösenord. Den som har den kan styra boten. |
| Application ID | Appens nummer, behövs för att registrera kommandon |
| Slash-kommando | Ett kommando som `/character` med ifyllbara fält. Kräver ingen åtkomst till vanliga meddelanden. |
| Install link | Länken som bjuder in boten till en server, med de behörigheter den får |
| Gateway | Den ständiga förbindelsen mellan boten och Discord. Boten måste vara igång för att svara. |

## 1. Skapa Discord-appen

Användaren gör de här stegen själv, på discord.com/developers/applications:

1. **New Application**, ge den ett namn. Inga Blizzard-varumärken som "WoW" i namnet –
   Blizzards villkor förbjuder det när boten visar data från deras API.
2. På **General Information**: kopiera **Application ID** till `DISCORD_APP_ID` i `.env`.
3. På **Bot**: **Reset Token**, kopiera den till `DISCORD_TOKEN` i `.env`. Token visas bara
   en gång. Privileged intents behövs inte för mallen.
4. På **Installation**: under Guild Install, lägg till scopes `applications.commands` och
   `bot`, och behörigheten **Send Messages**. Kopiera Install Link.
5. **Skapa en egen testserver** i Discord (gratis) och bjud in boten med länken. Kopiera
   serverns id till `DISCORD_GUILD_ID` (högerklick på servern → Copy Server ID, efter att
   Developer Mode slagits på under Advanced i Discords inställningar).

Blizzard-delen (`BLIZZARD_CLIENT_ID`, `BLIZZARD_CLIENT_SECRET`) skapas enligt "Tillgång" i
`blizzard-api.md`.

## 2. Bygg från mallen

1. Kopiera `assets/discord-bot/` till en ny projektmapp och byt namn på filerna:
   `package.json.template` → `package.json`, `env.example.template` → `.env.example`,
   `gitignore.template` → `.gitignore`. Ersätt `{{BOT_NAME}}`.
2. Användaren kopierar `.env.example` till `.env` och fyller i värdena själv.
3. `npm install` – fråga först, det hämtar discord.js från npm.
4. `npm run register` registrerar kommandona på testservern (syns direkt).
5. `npm start` startar boten. Prova kommandona i testservern.

Filer:

| Fil | Gör |
|---|---|
| `src/blizzard.js` | Blizzard API: nyckel, adresser, namnrymder, språk, gränser och en enkel cache |
| `src/commands.js` | Kommandonas namn, beskrivningar och fält |
| `src/register-commands.js` | Registrerar kommandona hos Discord (testservern, eller alla servrar) |
| `src/bot.js` | Själva boten: tar emot kommandon och svarar |

## Viktigt när boten svarar

- **Svara inom 3 sekunder**, annars visar Discord att kommandot misslyckades. Mallen gör
  `deferReply()` först ("boten tänker…") och svarar sedan med `editReply()`.
- **Ange källan**: mallens svar slutar med "Data: Blizzard Entertainment".
- **Felmeddelanden på riktigt språk**: säg "Hittade ingen karaktär som heter X på Y" i
  stället för en felkod.
- **Spara svar en stund** (mallen sparar 5–10 minuter) så att samma fråga inte går till
  Blizzard varje gång – och aldrig längre än 30 dagar.
- **Inga privata uppgifter i loggar**, och inga nycklar i felmeddelanden.

## Nya kommandon

1. Lägg till kommandot i `src/commands.js` (namn med gemener, utan mellanslag).
2. Lägg till svaret i `src/bot.js`.
3. Hämta datan med `blizzard.get(sökväg, namnrymd)` – kontrollera sökvägen och svaret i
   Blizzards dokumentation först.
4. `npm run register` och starta om boten.

## Driftsättning

En bot svarar bara medan programmet är igång. Under testet räcker användarens dator.
Dygnet runt behövs något som alltid är igång, t.ex. en liten server (VPS) eller en
tjänst som kör Node-program. Det kostar ofta pengar – låt användaren välja, och lägg aldrig
ut något utan ett ja. Nycklarna läggs då in som hemligheter i tjänsten, inte i koden.

När boten ska till alla servrar: kör `npm run register -- --global` (det kan ta en stund
innan kommandona syns). Discord kräver att appen verifieras när den närmar sig 100
servrar. Blizzards villkor kräver en integritetspolicy, och Discord kräver det också för
verifierade appar.
