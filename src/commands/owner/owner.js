import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { config } from '../../config.js';
import { createEmbed } from '../../utils/embeds.js';
import { isOwner } from '../../utils/permissions.js';

export const data = new SlashCommandBuilder()
  .setName('owner')
  .setDescription('View owner-only AURORA diagnostics.')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addSubcommand((subcommand) =>
    subcommand.setName('stats').setDescription('View bot runtime and cache statistics.'),
  );

export async function execute(interaction, client) {
  if (!isOwner(interaction.user.id)) {
    await interaction.reply({
      content: 'This command is restricted to the configured bot owner.',
      ephemeral: true,
    });
    return;
  }

  const memory = process.memoryUsage();
  const embed = createEmbed({
    title: 'AURORA | Owner Diagnostics',
    fields: [
      { name: 'Guilds cached', value: String(client.guilds.cache.size), inline: true },
      { name: 'Commands loaded', value: String(client.commands.size), inline: true },
      { name: 'WebSocket ping', value: `${client.ws.ping} ms`, inline: true },
      { name: 'Process uptime', value: `${Math.floor(process.uptime())} seconds`, inline: true },
      { name: 'Heap used', value: `${(memory.heapUsed / 1024 / 1024).toFixed(1)} MB`, inline: true },
      { name: 'RSS', value: `${(memory.rss / 1024 / 1024).toFixed(1)} MB`, inline: true },
      { name: 'Owner ID configured', value: config.ownerId ? 'Yes' : 'No', inline: true },
    ],
  });

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
