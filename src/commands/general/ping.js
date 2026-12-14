import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { config } from '../../config.js';

export const data = new SlashCommandBuilder()
  .setName('ping')
  .setDescription('Check AURORA response time and gateway latency.');

export async function execute(interaction) {
  const sent = await interaction.deferReply();
  const roundTrip = sent.createdTimestamp - interaction.createdTimestamp;
  const gateway = interaction.client.ws.ping;

  const embed = new EmbedBuilder()
    .setColor(config.embedColor)
    .setTitle('AURORA | Latency')
    .addFields(
      { name: 'Round trip', value: `${roundTrip} ms`, inline: true },
      { name: 'Gateway', value: `${gateway} ms`, inline: true },
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}
