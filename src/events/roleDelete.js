import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { sendAuditLog } from '../utils/auditLog.js';
import { THEME } from '../utils/embeds.js';

export const name = Events.GuildRoleDelete;

export async function execute(role) {
  try {
    const settings = await getGuildSettings(role.guild.id);
    await sendAuditLog(role.guild, settings, {
      title: 'Role Deleted',
      description: `**Name**
${role.name}`,
      fields: [{ name: 'Role ID', value: `\`${role.id}\``, inline: true }],
      color: THEME.danger,
    });
  } catch (error) {
    console.error(`Role delete log failed for guild ${role.guild.id}:`, error);
  }
}
