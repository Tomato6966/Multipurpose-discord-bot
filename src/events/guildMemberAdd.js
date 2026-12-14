import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';

export const name = Events.GuildMemberAdd;

export async function execute(member) {
  try {
    const settings = await getGuildSettings(member.guild.id);

    if (settings.welcomeChannelId) {
      const channel = await member.guild.channels.fetch(settings.welcomeChannelId).catch(() => null);
      if (channel?.isTextBased() && channel.isSendable()) {
        const embed = createEmbed({
          title: 'Welcome to the server',
          description: `Welcome <@${member.id}> to **${member.guild.name}**. You are member **#${member.guild.memberCount}**.`,
          fields: [
            { name: 'Account created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
          ],
        }).setThumbnail(member.user.displayAvatarURL({ size: 256 }));
        await channel.send({ embeds: [embed], allowedMentions: { users: [member.id] } });
      }
    }

    if (settings.logChannelId) {
      const channel = await member.guild.channels.fetch(settings.logChannelId).catch(() => null);
      if (channel?.isTextBased() && channel.isSendable()) {
        await channel.send({
          embeds: [createEmbed({
            title: 'Member Joined',
            description: `**${member.user.tag}** (${member.id}) joined the server.`,
            color: 0x57F287,
          })],
        });
      }
    }
  } catch (error) {
    console.error(`Join event failed for guild ${member.guild.id}:`, error);
  }
}
