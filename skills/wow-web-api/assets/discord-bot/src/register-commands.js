// Registrerar kommandona hos Discord. Utan flagga: bara på testservern (syns direkt).
// Med --global: på alla servrar där boten finns (kan ta en stund att synas).
import { REST, Routes } from "discord.js";
import { commands } from "./commands.js";

const { DISCORD_TOKEN, DISCORD_APP_ID, DISCORD_GUILD_ID } = process.env;
if (!DISCORD_TOKEN || !DISCORD_APP_ID) {
  console.error("DISCORD_TOKEN och DISCORD_APP_ID saknas i .env.");
  process.exit(1);
}

const everywhere = process.argv.includes("--global");
if (!everywhere && !DISCORD_GUILD_ID) {
  console.error("DISCORD_GUILD_ID saknas i .env (testserverns id), eller kör med --global.");
  process.exit(1);
}

const rest = new REST().setToken(DISCORD_TOKEN);
const route = everywhere
  ? Routes.applicationCommands(DISCORD_APP_ID)
  : Routes.applicationGuildCommands(DISCORD_APP_ID, DISCORD_GUILD_ID);

await rest.put(route, { body: commands.map((command) => command.toJSON()) });
console.log(`${commands.length} kommandon registrerade ${everywhere ? "på alla servrar" : "på testservern"}.`);
