import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { sendAuditLog } from '../utils/auditLog.js';
import { THEME } from '../utils/embeds.js';

export const name = Events.MessageDelete;

export async function execute(message) {
  if (!message.guild || message.author?.bot) return;
  try {
    const settings = await getGuildSettings(message.guild.id);
    await sendAuditLog(message.guild, settings, {
      title: 'Message Deleted',
      description: [
        `**Author**
${message.author ? `<@${message.author.id}> (${message.author.tag})` : 'Unknown'}`,
        `**Channel**
<#${message.channelId}>`,
        `**Content**
${message.content?.trim()?.slice(0, 1500) || 'Unavailable (uncached or empty).'}`,
      ].join('\\n\\n'),
      color: THEME.danger,
    });
  } catch (error) {
    console.error(`Message delete log failed in guild ${message.guild.id}:`, error);
  }
}
