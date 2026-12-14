import { SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('help')
  .setDescription('View AURORA commands and information.');

export const cooldown = 5;

export async function execute(interaction, client) {
  const names = [...client.commands.keys()].sort();
  const embed = createEmbed({
    title: 'AURORA | Command Center',
    description: names.length ? names.map((name) => '/' + name).join('  •  ') : 'No commands are currently loaded.',
    fields: [
      { name: 'Quick start', value: 'Use /ping to check latency or /about to view bot information.' },
    ],
  })
    .setThumbnail(client.user.displayAvatarURL())
    .setFooter({ text: `${names.length} command(s) available` });

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
