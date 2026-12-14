import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { sendAuditLog } from '../utils/auditLog.js';
import { THEME } from '../utils/embeds.js';

export const name = Events.MessageUpdate;

export async function execute(oldMessage, newMessage) {
  if (!newMessage.guild || newMessage.author?.bot) return;
  if (oldMessage.content === newMessage.content || !oldMessage.content) return;
  try {
    const settings = await getGuildSettings(newMessage.guild.id);
    await sendAuditLog(newMessage.guild, settings, {
      title: 'Message Edited',
      description: `**Author**
<@${newMessage.author.id}> (${newMessage.author.tag})

**Channel**
<#${newMessage.channelId}>

[Jump to message](${newMessage.url})`,
      fields: [
        { name: 'Before', value: oldMessage.content.slice(0, 1000) },
        { name: 'After', value: newMessage.content?.slice(0, 1000) || 'Message content unavailable.' },
      ],
      color: THEME.warning,
    });
  } catch (error) {
    console.error(`Message edit log failed in guild ${newMessage.guild.id}:`, error);
  }
}
