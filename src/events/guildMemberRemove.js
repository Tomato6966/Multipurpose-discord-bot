import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed, THEME } from '../utils/embeds.js';
import { sendAuditLog } from '../utils/auditLog.js';

export const name = Events.GuildMemberRemove;

export async function execute(member) {
  try {
    const settings = await getGuildSettings(member.guild.id);

    if (settings.goodbyeChannelId) {
      const channel = await member.guild.channels.fetch(settings.goodbyeChannelId).catch(() => null);
      if (channel?.isTextBased() && channel.isSendable()) {
        const embed = createEmbed({
          title: 'Member Left',
          description: (settings.goodbyeMessage || '**{username}** has left **{server}**.')
            .replaceAll('{user}', `<@${member.id}>`)
            .replaceAll('{username}', member.user.username)
            .replaceAll('{server}', member.guild.name)
            .replaceAll('{memberCount}', String(member.guild.memberCount ?? 'Unknown'))
            .replaceAll('{userId}', member.id),
          color: THEME.danger,
          fields: [
            { name: 'Members remaining', value: String(member.guild.memberCount ?? 'Unknown'), inline: true },
            { name: 'Account created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
          ],
        }).setThumbnail(member.user.displayAvatarURL({ size: 256 }));
        await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
      }
    }

    await sendAuditLog(member.guild, settings, {
      title: 'Member Left',
      description: `**${member.user.tag}** left or was removed from the server.`,
      fields: [
        { name: 'User ID', value: `\`${member.id}\``, inline: true },
        { name: 'Account created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
      ],
      color: THEME.danger,
    });
  } catch (error) {
    console.error(`Leave event failed for guild ${member.guild.id}:`, error);
  }
}
