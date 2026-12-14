import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';

export const name = Events.ChannelCreate;

export async function execute(channelCreated) {
  if (!channelCreated.guild) return;
  try {
    const settings = await getGuildSettings(channelCreated.guild.id);
    if (!settings.logChannelId) return;
    const log = await channelCreated.guild.channels.fetch(settings.logChannelId).catch(() => null);
    if (!log?.isTextBased() || !log.isSendable()) return;
    await log.send({ embeds: [createEmbed({
      title: 'Channel Created',
      description: `Channel: <#${channelCreated.id}>\nName: **${channelCreated.name}**\nType: ${channelCreated.type}`,
      color: 0x57F287,
    })] });
  } catch (error) {
    console.error(`Channel create log failed for guild ${channelCreated.guild.id}:`, error);
  }
}
