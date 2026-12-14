import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';

export const name = Events.GuildRoleDelete;

export async function execute(role) {
  try {
    const settings = await getGuildSettings(role.guild.id);
    if (!settings.logChannelId) return;
    const log = await role.guild.channels.fetch(settings.logChannelId).catch(() => null);
    if (!log?.isTextBased() || !log.isSendable()) return;
    await log.send({ embeds: [createEmbed({
      title: 'Role Deleted',
      description: `Name: **${role.name}**\nRole ID: \`${role.id}\``,
      color: 0xED4245,
    })] });
  } catch (error) {
    console.error(`Role delete log failed for guild ${role.guild.id}:`, error);
  }
}
