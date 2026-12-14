import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';

export const name = Events.ChannelDelete;

export async function execute(channelDeleted) {
  if (!channelDeleted.guild) return;
  try {
    const settings = await getGuildSettings(channelDeleted.guild.id);
    if (!settings.logChannelId) return;
    const log = await channelDeleted.guild.channels.fetch(settings.logChannelId).catch(() => null);
    if (!log?.isTextBased() || !log.isSendable()) return;
    await log.send({ embeds: [createEmbed({
      title: 'Channel Deleted',
      description: `Name: **${channelDeleted.name}**\nChannel ID: \`${channelDeleted.id}\`\nType: ${channelDeleted.type}`,
      color: 0xED4245,
    })] });
  } catch (error) {
    console.error(`Channel delete log failed for guild ${channelDeleted.guild.id}:`, error);
  }
}
