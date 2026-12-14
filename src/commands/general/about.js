import { SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('about')
  .setDescription('View AURORA bot information and runtime statistics.');

export const cooldown = 5;

export async function execute(interaction, client) {
  const guildCount = client.guilds.cache.size;
  const userCount = client.guilds.cache.reduce((total, guild) => total + (guild.memberCount ?? 0), 0);
  const uptimeSeconds = Math.floor(client.uptime / 1000);
  const days = Math.floor(uptimeSeconds / 86400);
  const hours = Math.floor((uptimeSeconds % 86400) / 3600);
  const minutes = Math.floor((uptimeSeconds % 3600) / 60);
  const seconds = uptimeSeconds % 60;
  const uptime = [days && `${days}d`, hours && `${hours}h`, minutes && `${minutes}m`, `${seconds}s`]
    .filter(Boolean).join(' ');

  const embed = createEmbed({
    title: 'AURORA | About',
    description: 'A modular multipurpose Discord bot, rebuilt for reliability and maintainability.',
    fields: [
      { name: 'Servers', value: guildCount.toLocaleString(), inline: true },
      { name: 'Users', value: userCount.toLocaleString(), inline: true },
      { name: 'Commands', value: String(client.commands.size), inline: true },
      { name: 'Uptime', value: uptime, inline: true },
      { name: 'Node.js', value: process.version, inline: true },
      { name: 'discord.js', value: 'v14', inline: true },
    ],
  }).setThumbnail(client.user.displayAvatarURL());

  await interaction.reply({ embeds: [embed] });
}
