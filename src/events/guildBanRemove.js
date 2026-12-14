import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { sendAuditLog } from '../utils/auditLog.js';
import { THEME } from '../utils/embeds.js';

export const name = Events.GuildBanRemove;

export async function execute(ban) {
  try {
    const settings = await getGuildSettings(ban.guild.id);
    await sendAuditLog(ban.guild, settings, {
      title: 'Member Unbanned',
      description: `**User**
${ban.user.tag}`,
      fields: [{ name: 'User ID', value: `\`${ban.user.id}\``, inline: true }],
      color: THEME.success,
    });
  } catch (error) {
    console.error(`Unban log failed for guild ${ban.guild.id}:`, error);
  }
}
