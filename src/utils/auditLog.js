import { createEmbed, THEME } from './embeds.js';

export async function sendAuditLog(guild, settings, {
  title,
  description,
  fields = [],
  color = THEME.brand,
} = {}) {
  if (!guild || !settings?.logChannelId) return false;
  const channel = await guild.channels.fetch(settings.logChannelId).catch(() => null);
  if (!channel?.isTextBased() || !channel.isSendable()) return false;
  await channel.send({
    embeds: [createEmbed({ title, description, fields, color })],
    allowedMentions: { parse: [] },
  });
  return true;
}
