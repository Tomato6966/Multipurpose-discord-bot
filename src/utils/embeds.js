import { EmbedBuilder } from 'discord.js';
import { config } from '../config.js';

// AURORA PRIME visual system: restrained indigo, electric violet and cool cyan.
export const THEME = Object.freeze({
  brand: 0x8B8FFF,
  accent: 0x67DDF2,
  success: 0x43C99A,
  warning: 0xF0BD69,
  danger: 0xF0788C,
  muted: 0x929BB0,
  surface: 0x171A27,
});

const BRAND_NAME = 'AURORA PRIME';
const DEFAULT_FOOTER = 'AURORA PRIME  •  Built for your community';

function cleanTitle(title) {
  return String(title).replace(/^AURORA(?:\s+PRIME)?\s*[|•—:]\s*/i, '').trim();
}

export function createEmbed({
  title,
  description,
  color = THEME.brand,
  fields = [],
  thumbnail,
  image,
  footer,
  timestamp = true,
  author = true,
} = {}) {
  const embed = new EmbedBuilder().setColor(color);
  if (author) embed.setAuthor({ name: BRAND_NAME });
  if (title) embed.setTitle(cleanTitle(title));
  if (description) embed.setDescription(description);
  if (fields.length) {
    embed.addFields(fields.map((field) => ({
      ...field,
      name: String(field.name ?? '\u200b').slice(0, 256),
      value: String(field.value ?? '\u200b').slice(0, 1024),
    })));
  }
  if (thumbnail) embed.setThumbnail(thumbnail);
  if (image) embed.setImage(image);
  embed.setFooter({ text: footer || DEFAULT_FOOTER });
  if (timestamp) embed.setTimestamp(typeof timestamp === 'number' || timestamp instanceof Date ? timestamp : new Date());
  return embed;
}

export function successEmbed(description, title = 'Action completed') {
  return createEmbed({ title, description, color: THEME.success });
}

export function errorEmbed(description, title = 'Action could not be completed') {
  return createEmbed({ title, description, color: THEME.danger });
}

export function warningEmbed(description, title = 'Action requires attention') {
  return createEmbed({ title, description, color: THEME.warning });
}

export function infoEmbed(description, title = BRAND_NAME) {
  return createEmbed({ title, description, color: THEME.brand });
}

export function moderationEmbed({ action, target, moderator, reason, duration, caseId, color = THEME.success }) {
  const fields = [];
  if (target) fields.push({ name: 'Member', value: typeof target === 'string' ? target : '<@' + target.id + '>', inline: true });
  if (moderator) fields.push({ name: 'Moderator', value: typeof moderator === 'string' ? moderator : '<@' + moderator.id + '>', inline: true });
  if (duration) fields.push({ name: 'Duration', value: duration, inline: true });
  if (caseId !== undefined && caseId !== null) fields.push({ name: 'Case', value: '#' + caseId, inline: true });
  if (reason) fields.push({ name: 'Reason', value: reason });
  return createEmbed({
    title: action || 'Moderation action',
    description: target ? 'Successfully applied to ' + (typeof target === 'string' ? target : '<@' + target.id + '>') + '.' : undefined,
    fields,
    color,
    footer: 'AURORA PRIME  •  Moderation',
  });
}
