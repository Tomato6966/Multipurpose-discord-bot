import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';

export const name = Events.GuildMemberRemove;

export async function execute(member) {
  try {
    const settings = await getGuildSettings(member.guild.id);
    if (!settings.logChannelId) return;

    const channel = await member.guild.channels.fetch(settings.logChannelId).catch(() => null);
    if (!channel?.isTextBased() || !channel.isSendable()) return;

    await channel.send({
      embeds: [createEmbed({
        title: 'Member Left',
        description: `**${member.user.tag}** (${member.id}) left or was removed from the server.`,
        color: 0xED4245,
      })],
    });
  } catch (error) {
    console.error(`Leave event failed for guild ${member.guild.id}:`, error);
  }
}
