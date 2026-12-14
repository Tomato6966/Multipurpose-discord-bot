import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';

export const name = Events.MessageUpdate;

export async function execute(oldMessage, newMessage) {
  if (!newMessage.guild || newMessage.author?.bot) return;
  if (oldMessage.content === newMessage.content || !oldMessage.content) return;
  try {
    const settings = await getGuildSettings(newMessage.guild.id);
    if (!settings.logChannelId) return;
    const channel = await newMessage.guild.channels.fetch(settings.logChannelId).catch(() => null);
    if (!channel?.isTextBased() || !channel.isSendable()) return;
    await channel.send({
      embeds: [createEmbed({
        title: 'Message Edited',
        description: [
          `Author: <@${newMessage.author.id}>`,
          `Channel: <#${newMessage.channelId}>`,
          `[Jump to message](${newMessage.url})`,
          `Before:\n${oldMessage.content.slice(0, 900)}`,
          `After:\n${newMessage.content.slice(0, 900)}`,
        ].join('\n\n'),
        color: 0xFEE75C,
      })],
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    console.error(`Message edit log failed in guild ${newMessage.guild.id}:`, error);
  }
}
