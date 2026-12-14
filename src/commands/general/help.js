import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { config } from '../../config.js';

export const data = new SlashCommandBuilder()
  .setName('help')
  .setDescription('View AURORA commands and information.');

export async function execute(interaction, client) {
  const names = [...client.commands.keys()].sort();
  const embed = new EmbedBuilder()
    .setColor(config.embedColor)
    .setTitle('AURORA | Command Center')
    .setDescription(
      names.length
        ? names.map((name) => `/${name}`).join('  •  ')
        : 'No commands are currently loaded.',
    )
    .setFooter({ text: `${names.length} command(s) available` })
    .setTimestamp();

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
