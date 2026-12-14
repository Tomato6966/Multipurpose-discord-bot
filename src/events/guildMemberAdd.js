import { Events, PermissionFlagsBits } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed, THEME } from '../utils/embeds.js';
import { sendAuditLog } from '../utils/auditLog.js';

export const name = Events.GuildMemberAdd;

export async function execute(member) {
  try {
    const settings = await getGuildSettings(member.guild.id);

    if (settings.autoRoleId) {
      try {
        const role = await member.guild.roles.fetch(settings.autoRoleId);
        const botMember = member.guild.members.me ?? await member.guild.members.fetchMe();
        if (
          role &&
          !role.managed &&
          role.position < botMember.roles.highest.position &&
          botMember.permissions.has(PermissionFlagsBits.ManageRoles)
        ) {
          await member.roles.add(role, 'AURORA automatic member role');
        } else {
          console.warn(`Auto-role skipped for guild ${member.guild.id}: role missing or bot lacks role hierarchy/Manage Roles permission.`);
        }
      } catch (error) {
        console.error(`Auto-role assignment failed for guild ${member.guild.id}:`, error);
      }
    }

    if (settings.welcomeChannelId) {
      const channel = await member.guild.channels.fetch(settings.welcomeChannelId).catch(() => null);
      if (channel?.isTextBased() && channel.isSendable()) {
        const embed = createEmbed({
          title: 'Welcome',
          description: (settings.welcomeMessage || 'Welcome {user} to **{server}**. You are member **#{memberCount}**.')
            .replaceAll('{user}', `<@${member.id}>`)
            .replaceAll('{server}', member.guild.name)
            .replaceAll('{memberCount}', String(member.guild.memberCount)),
          fields: [
            { name: 'Account created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
            { name: 'Member number', value: `#${member.guild.memberCount}`, inline: true },
          ],
          color: THEME.success,
        }).setThumbnail(member.user.displayAvatarURL({ size: 256 }));
        await channel.send({ embeds: [embed], allowedMentions: { users: [member.id] } });
      }
    }

    await sendAuditLog(member.guild, settings, {
      title: 'Member Joined',
      description: `**${member.user.tag}** joined the server.`,
      fields: [
        { name: 'User ID', value: `\`${member.id}\``, inline: true },
        { name: 'Account created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
      ],
      color: THEME.success,
    });
  } catch (error) {
    console.error(`Join event failed for guild ${member.guild.id}:`, error);
  }
}
