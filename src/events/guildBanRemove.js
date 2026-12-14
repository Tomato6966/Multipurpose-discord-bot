import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';

export const name = Events.GuildBanRemove;

export async function execute(ban) {
  try {
    const settings = await getGuildSettings(ban.guild.id);
    if (!settings.logChannelId) return;
    const channel = await ban.guild.channels.fetch(settings.logChannelId).catch(() => null);
    if (!channel?.isTextBased() || !channel.isSendable()) return;
    await channel.send({
      embeds: [createEmbed({
        title: 'Member Unbanned',
        description: `User: **${ban.user.tag}**\nUser ID: \`${ban.user.id}\`\nThe ban was removed.`,
        color: 0x57F287,
      })],
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    console.error(`Unban log failed for guild ${ban.guild.id}:`, error);
  }
}
