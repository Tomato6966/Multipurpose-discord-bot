import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';

export const name = Events.GuildMemberRemove;

export async function execute(member) {
  try {
    const settings = await getGuildSettings(member.guild.id);

    if (settings.goodbyeChannelId) {
      const goodbyeChannel = await member.guild.channels.fetch(settings.goodbyeChannelId).catch(() => null);
      if (goodbyeChannel?.isTextBased() && goodbyeChannel.isSendable()) {
        const goodbyeEmbed = createEmbed({
          title: 'Member Left',
          description: (settings.goodbyeMessage || '**{username}** has left **{server}**.')
              .replaceAll('{user}', `<@${member.id}>`)
              .replaceAll('{username}', member.user.username)
              .replaceAll('{server}', member.guild.name)
              .replaceAll('{memberCount}', String(member.guild.memberCount ?? 'Unknown'))
              .replaceAll('{userId}', member.id),
          color: 0xED4245,
          fields: [
            { name: 'Members remaining', value: String(member.guild.memberCount ?? 'Unknown'), inline: true },
            { name: 'Account created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
          ],
        }).setThumbnail(member.user.displayAvatarURL({ size: 256 }));
        await goodbyeChannel.send({ embeds: [goodbyeEmbed] });
      }
    }

    if (settings.logChannelId) {
      const logChannel = await member.guild.channels.fetch(settings.logChannelId).catch(() => null);
      if (logChannel?.isTextBased() && logChannel.isSendable()) {
        await logChannel.send({
          embeds: [createEmbed({
            title: 'Member Left',
            description: `**${member.user.tag}** (${member.id}) left or was removed from the server.`,
            color: 0xED4245,
          })],
        });
      }
    }
  } catch (error) {
    console.error(`Leave event failed for guild ${member.guild.id}:`, error);
  }
}
