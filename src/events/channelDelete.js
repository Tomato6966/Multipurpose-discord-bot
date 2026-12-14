import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { sendAuditLog } from '../utils/auditLog.js';
import { THEME } from '../utils/embeds.js';

export const name = Events.ChannelDelete;

export async function execute(channel) {
  if (!channel.guild) return;
  try {
    const settings = await getGuildSettings(channel.guild.id);
    await sendAuditLog(channel.guild, settings, {
      title: 'Channel Deleted',
      description: `**Name**
${channel.name}`,
      fields: [
        { name: 'Channel ID', value: `\`${channel.id}\``, inline: true },
        { name: 'Type', value: String(channel.type), inline: true },
      ],
      color: THEME.danger,
    });
  } catch (error) {
    console.error(`Channel delete log failed for guild ${channel.guild.id}:`, error);
  }
}
