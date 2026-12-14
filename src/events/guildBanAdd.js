import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { sendAuditLog } from '../utils/auditLog.js';
import { THEME } from '../utils/embeds.js';

export const name = Events.GuildBanAdd;

export async function execute(ban) {
  try {
    const settings = await getGuildSettings(ban.guild.id);
    await sendAuditLog(ban.guild, settings, {
      title: 'Member Banned',
      description: `**User**
${ban.user.tag}`,
      fields: [
        { name: 'User ID', value: `\`${ban.user.id}\``, inline: true },
        { name: 'Reason', value: (ban.reason || 'No reason provided').slice(0, 1024) },
      ],
      color: THEME.danger,
    });
  } catch (error) {
    console.error(`Ban log failed for guild ${ban.guild.id}:`, error);
  }
}
