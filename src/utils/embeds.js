import { EmbedBuilder } from 'discord.js';
import { config } from '../config.js';

export const THEME = Object.freeze({
  brand: 0x8797FF,
  success: 0x43C99A,
  warning: 0xE8B45B,
  danger: 0xEF7181,
  muted: 0x8993A4,
});

export function createEmbed({
  title,
  description,
  color = config.embedColor,
  fields = [],
  thumbnail,
  image,
  footer,
  timestamp = true,
  author = true,
} = {}) {
  const embed = new EmbedBuilder().setColor(color);
  if (author) embed.setAuthor({ name: 'AURORA PRIME' });
  if (title) {
    const cleanTitle = title.replace(/^AURORA(?:\s+PRIME)?\s*[|•—:]\s*/i, '');
    embed.setTitle(cleanTitle);
  }
  if (description) embed.setDescription(description);
  if (fields.length) embed.addFields(fields);
  if (thumbnail) embed.setThumbnail(thumbnail);
  if (image) embed.setImage(image);
  embed.setFooter({ text: footer || 'AURORA PRIME • Server experience' });
  if (timestamp) embed.setTimestamp(typeof timestamp === 'number' || timestamp instanceof Date ? timestamp : new Date());
  return embed;
}

export function successEmbed(description, title = 'Completed') {
  return createEmbed({ title, description, color: THEME.success });
}

export function errorEmbed(description, title = 'Unable to complete') {
  return createEmbed({ title, description, color: THEME.danger });
}

export function warningEmbed(description, title = 'Attention') {
  return createEmbed({ title, description, color: THEME.warning });
}

export function infoEmbed(description, title = 'AURORA PRIME') {
  return createEmbed({ title, description, color: THEME.brand });
}
