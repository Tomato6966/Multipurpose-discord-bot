import { EmbedBuilder } from 'discord.js';
import { config } from '../config.js';

export function createEmbed({ title, description, color = config.embedColor, fields = [] } = {}) {
  const embed = new EmbedBuilder().setColor(color).setTimestamp();
  if (title) embed.setTitle(title);
  if (description) embed.setDescription(description);
  if (fields.length) embed.addFields(fields);
  return embed;
}

export function successEmbed(description, title = 'AURORA | Success') {
  return createEmbed({ title, description, color: 0x57F287 });
}

export function errorEmbed(description, title = 'AURORA | Error') {
  return createEmbed({ title, description, color: 0xED4245 });
}
