import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';

export const name = Events.MessageDelete;

export async function execute(message) {
  if (!message.guild || message.author?.bot) return;
  try {
    const settings = await getGuildSettings(message.guild.id);
    if (!settings.logChannelId) return;
    const channel = await message.guild.channels.fetch(settings.logChannelId).catch(() => null);
    if (!channel?.isTextBased() || !channel.isSendable()) return;
    const content = message.content?.trim();
    await channel.send({
      embeds: [createEmbed({
        title: 'Message Deleted',
        description: [
          `Author: ${message.author ? `<@${message.author.id}>` : 'Unknown'}`,
          `Channel: <#${message.channelId}>`,
          content ? `Content:\n${content.slice(0, 1500)}` : 'Content unavailable (uncached or empty).',
        ].join('\n\n'),
        color: 0xED4245,
      })],
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    console.error(`Message delete log failed in guild ${message.guild.id}:`, error);
  }
}
