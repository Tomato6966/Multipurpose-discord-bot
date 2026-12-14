import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { sendAuditLog } from '../utils/auditLog.js';
import { THEME } from '../utils/embeds.js';

export const name = Events.GuildMemberUpdate;

export async function execute(oldMember, newMember) {
  const changes = [];
  if (oldMember.nickname !== newMember.nickname) {
    changes.push({
      name: 'Nickname',
      value: `Before: **${oldMember.nickname ?? oldMember.user.username}**
After: **${newMember.nickname ?? newMember.user.username}**`,
    });
  }

  const added = newMember.roles.cache.filter((role) => !oldMember.roles.cache.has(role.id));
  const removed = oldMember.roles.cache.filter((role) => !newMember.roles.cache.has(role.id));
  if (added.size) changes.push({ name: 'Roles Added', value: added.map((role) => `<@&${role.id}>`).join(', ').slice(0, 1000) });
  if (removed.size) changes.push({ name: 'Roles Removed', value: removed.map((role) => `<@&${role.id}>`).join(', ').slice(0, 1000) });
  if (!changes.length) return;

  try {
    const settings = await getGuildSettings(newMember.guild.id);
    await sendAuditLog(newMember.guild, settings, {
      title: 'Member Updated',
      description: `**Member**
<@${newMember.id}> (${newMember.user.tag})`,
      fields: changes,
      color: THEME.warning,
    });
  } catch (error) {
    console.error(`Member update log failed for guild ${newMember.guild.id}:`, error);
  }
}
