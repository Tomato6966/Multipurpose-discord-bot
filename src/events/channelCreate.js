import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { sendAuditLog } from '../utils/auditLog.js';
import { THEME } from '../utils/embeds.js';

export const name = Events.ChannelCreate;

export async function execute(channel) {
  if (!channel.guild) return;
  try {
    const settings = await getGuildSettings(channel.guild.id);
    await sendAuditLog(channel.guild, settings, {
      title: 'Channel Created',
      description: `**Channel**
<#${channel.id}>`,
      fields: [
        { name: 'Name', value: channel.name, inline: true },
        { name: 'Type', value: String(channel.type), inline: true },
        { name: 'Channel ID', value: `\`${channel.id}\``, inline: false },
      ],
      color: THEME.success,
    });
  } catch (error) {
    console.error(`Channel create log failed for guild ${channel.guild.id}:`, error);
  }
}
