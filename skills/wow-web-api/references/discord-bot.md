# A Discord bot with WoW data

The template in `assets/discord-bot/` is a bot in Node.js with the library discord.js
(version 14, needs Node 20.6 or later for the template's `--env-file`). It has two slash
commands: `/wowtoken` shows the WoW Token price and `/character` shows a character's
level, class, item level and Mythic+ rating. Build on it.

The facts about Discord were fetched 2026-11-11 from Discord's developer documentation
(docs.discord.com/developers). discord.js 14.28.1 and discord.py 2.7.1 were the latest
versions. Python with discord.py works just as well if the user prefers it.

## Terms

| Word | Means |
|---|---|
| App | The bot's registration with Discord, in the Developer Portal |
| Bot token | The bot's password. Whoever has it can control the bot. |
| Application ID | The app's number, needed to register commands |
| Slash command | A command such as `/character` with fields to fill in. Needs no access to ordinary messages. |
| Install link | The link that invites the bot to a server, with the permissions it gets |
| Gateway | The constant connection between the bot and Discord. The bot must be running to answer. |

## 1. Create the Discord app

The user does these steps themselves, on discord.com/developers/applications:

1. **New Application**, give it a name. No Blizzard trademarks such as "WoW" in the name –
   Blizzard's terms forbid it when the bot shows data from their API.
2. On **General Information**: copy the **Application ID** to `DISCORD_APP_ID` in `.env`.
3. On **Bot**: **Reset Token**, copy it to `DISCORD_TOKEN` in `.env`. The token is shown
   only once. Privileged intents are not needed for the template.
4. On **Installation**: under Guild Install, add the scopes `applications.commands` and
   `bot`, and the permission **Send Messages**. Copy the Install Link.
5. **Create an own test server** in Discord (free) and invite the bot with the link. Copy
   the server's id to `DISCORD_GUILD_ID` (right-click the server → Copy Server ID, after
   Developer Mode has been turned on under Advanced in Discord's settings).

The Blizzard part (`BLIZZARD_CLIENT_ID`, `BLIZZARD_CLIENT_SECRET`) is created as described
in "Access" in `blizzard-api.md`.

## 2. Build from the template

1. Copy `assets/discord-bot/` to a new project folder and rename the files:
   `package.json.template` → `package.json`, `env.example.template` → `.env.example`,
   `gitignore.template` → `.gitignore`. Replace `{{BOT_NAME}}`.
2. The user copies `.env.example` to `.env` and fills in the values themselves.
3. `npm install` – ask first, it fetches discord.js from npm.
4. `npm run register` registers the commands on the test server (shows at once).
5. `npm start` starts the bot. Try the commands in the test server.

Files:

| File | Does |
|---|---|
| `src/blizzard.js` | Blizzard API: key, addresses, namespaces, languages, limits and a simple cache |
| `src/commands.js` | The commands' names, descriptions and fields |
| `src/register-commands.js` | Registers the commands with Discord (the test server, or all servers) |
| `src/bot.js` | The bot itself: receives commands and answers |

## Important when the bot answers

- **Answer within 3 seconds**, or Discord shows that the command failed. The template does
  `deferReply()` first ("the bot is thinking…") and then answers with `editReply()`.
- **Name the source**: the template's answers end with "Data: Blizzard Entertainment".
- **Error messages in real language**: say "Found no character named X on Y" instead of
  an error code.
- **Keep answers for a while** (the template keeps them 5–10 minutes) so that the same
  question does not go to Blizzard every time – and never longer than 30 days.
- **No private data in logs**, and no keys in error messages.

## New commands

1. Add the command in `src/commands.js` (name in lower case, without spaces).
2. Add the answer in `src/bot.js`.
3. Fetch the data with `blizzard.get(path, namespace)` – check the path and the response
   in Blizzard's documentation first.
4. `npm run register` and restart the bot.

## Deployment

A bot answers only while the program is running. During testing the user's computer is
enough. Around the clock needs something that is always on, e.g. a small server (VPS) or a
service that runs Node programs. That often costs money – let the user choose, and never
put anything online without a yes. The keys are then put in as secrets in the service,
not in the code.

When the bot is to go to all servers: run `npm run register -- --global` (it can take a
while before the commands show). Discord requires the app to be verified when it
approaches 100 servers. Blizzard's terms require a privacy policy, and Discord requires one
too for verified apps.
