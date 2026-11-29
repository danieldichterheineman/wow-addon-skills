// The bot's slash commands: name (lower case, no spaces), description and fields.
import { SlashCommandBuilder } from "discord.js";

export const commands = [
  new SlashCommandBuilder()
    .setName("wowtoken")
    .setDescription("Shows the current WoW Token price."),
  new SlashCommandBuilder()
    .setName("character")
    .setDescription("Shows a character's level, class, item level and Mythic+ rating.")
    .addStringOption((option) =>
      option.setName("realm").setDescription("Realm, e.g. Argent Dawn").setRequired(true))
    .addStringOption((option) =>
      option.setName("name").setDescription("Character name").setRequired(true)),
];
