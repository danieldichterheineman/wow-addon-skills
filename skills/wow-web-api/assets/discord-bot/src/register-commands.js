// Registers the commands with Discord. Without a flag: only on the test server (shows at once).
// With --global: on all servers where the bot is (can take a while to show).
import { REST, Routes } from "discord.js";
import { commands } from "./commands.js";

const { DISCORD_TOKEN, DISCORD_APP_ID, DISCORD_GUILD_ID } = process.env;
if (!DISCORD_TOKEN || !DISCORD_APP_ID) {
  console.error("DISCORD_TOKEN and DISCORD_APP_ID are missing in .env.");
  process.exit(1);
}

const everywhere = process.argv.includes("--global");
if (!everywhere && !DISCORD_GUILD_ID) {
  console.error("DISCORD_GUILD_ID is missing in .env (the test server's id), or run with --global.");
  process.exit(1);
}

const rest = new REST().setToken(DISCORD_TOKEN);
const route = everywhere
  ? Routes.applicationCommands(DISCORD_APP_ID)
  : Routes.applicationGuildCommands(DISCORD_APP_ID, DISCORD_GUILD_ID);

await rest.put(route, { body: commands.map((command) => command.toJSON()) });
console.log(`${commands.length} commands registered ${everywhere ? "on all servers" : "on the test server"}.`);
