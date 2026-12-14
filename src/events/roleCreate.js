import { Events } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';

export const name = Events.GuildRoleCreate;

export async function execute(role) {
  try {
    const settings = await getGuildSettings(role.guild.id);
    if (!settings.logChannelId) return;
    const log = await role.guild.channels.fetch(settings.logChannelId).catch(() => null);
    if (!log?.isTextBased() || !log.isSendable()) return;
    await log.send({ embeds: [createEmbed({
      title: 'Role Created',
      description: `Role: <@&${role.id}>\nName: **${role.name}**\nRole ID: \`${role.id}\``,
      color: 0x57F287,
    })] });
  } catch (error) {
    console.error(`Role create log failed for guild ${role.guild.id}:`, error);
  }
}
