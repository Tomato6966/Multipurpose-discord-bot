import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { sendAuditLog } from '../utils/auditLog.js';
import { THEME } from '../utils/embeds.js';

export const name = Events.GuildRoleCreate;

export async function execute(role) {
  try {
    const settings = await getGuildSettings(role.guild.id);
    await sendAuditLog(role.guild, settings, {
      title: 'Role Created',
      description: `**Role**
<@&${role.id}> (${role.name})`,
      fields: [{ name: 'Role ID', value: `\`${role.id}\``, inline: true }],
      color: THEME.success,
    });
  } catch (error) {
    console.error(`Role create log failed for guild ${role.guild.id}:`, error);
  }
}
