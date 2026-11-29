// The bot itself: logs in to Discord, receives slash commands and answers with data from
// Blizzard's Web API. Start with npm start.
import { Client, EmbedBuilder, Events, GatewayIntentBits } from "discord.js";
import { createBlizzardClient } from "./blizzard.js";

const blizzard = createBlizzardClient({
  clientId: process.env.BLIZZARD_CLIENT_ID,
  clientSecret: process.env.BLIZZARD_CLIENT_SECRET,
  region: process.env.BLIZZARD_REGION || "eu",
  locale: process.env.BLIZZARD_LOCALE || "en_GB",
});

// Blizzard's terms require the source to be named where the data is shown.
const SOURCE = "Data: Blizzard Entertainment";

function formatGold(copper) {
  return `${Math.round(copper / 10000).toLocaleString("en-US")} gold`;
}

// The answers to each command. Add new ones here, and in commands.js.
const handlers = {
  async wowtoken() {
    const data = await blizzard.getWowToken();
    if (!data) return "The WoW Token price is not available right now.";
    return new EmbedBuilder()
      .setTitle("WoW Token")
      .setDescription(formatGold(data.price))
      .setFooter({ text: SOURCE })
      .setTimestamp(new Date(data.last_updated_timestamp));
  },

  async character(interaction) {
    const realm = interaction.options.getString("realm", true);
    const name = interaction.options.getString("name", true);
    const character = await blizzard.getCharacter(realm, name);
    if (!character) {
      return `Couldn't find ${name} on ${realm}. Check the spelling, and that the character has logged in recently.`;
    }
    const keystone = await blizzard.getMythicKeystoneProfile(realm, name);
    const rating = keystone?.current_mythic_rating?.rating;
    return new EmbedBuilder()
      .setTitle(`${character.name} – ${character.realm?.name ?? realm}`)
      .setDescription([
        `Level ${character.level} ${character.race?.name ?? ""} ${character.active_spec?.name ?? ""} ${character.character_class?.name ?? ""}`.replace(/\s+/g, " "),
        `Item level: ${character.equipped_item_level ?? "?"}`,
        `Mythic+ rating: ${rating !== undefined ? Math.round(rating) : "–"}`,
        character.guild ? `Guild: ${character.guild.name}` : null,
      ].filter(Boolean).join("\n"))
      .setFooter({ text: SOURCE });
  },
};

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Logged in as ${readyClient.user.tag}.`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const handler = handlers[interaction.commandName];
  if (!handler) return;
  // Discord requires an answer within 3 seconds: show "thinking" first, then answer.
  await interaction.deferReply();
  try {
    const reply = await handler(interaction);
    await interaction.editReply(typeof reply === "string" ? { content: reply } : { embeds: [reply] });
  } catch (error) {
    console.error(`/${interaction.commandName}:`, error.message);
    await interaction.editReply({ content: "Something went wrong while fetching data from Blizzard. Try again later." });
  }
});

client.login(process.env.DISCORD_TOKEN);
