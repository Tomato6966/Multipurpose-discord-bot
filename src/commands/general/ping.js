import { SlashCommandBuilder } from 'discord.js';
import { createEmbed, THEME } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('ping')
  .setDescription('Check AURORA response time and gateway latency.');

export async function execute(interaction) {
  const sent = await interaction.deferReply();
  const roundTrip = sent.createdTimestamp - interaction.createdTimestamp;
  const gateway = interaction.client.ws.ping;
  const quality = Math.max(roundTrip, gateway) < 150 ? 'Excellent' : Math.max(roundTrip, gateway) < 300 ? 'Normal' : 'Elevated';
  const embed = createEmbed({
    title: 'Connection diagnostics',
    description: `**${quality} connection**\nLive latency measurements for the bot.`,
    color: quality === 'Excellent' ? THEME.success : quality === 'Normal' ? THEME.brand : THEME.warning,
    fields: [
      { name: 'Interaction latency', value: `\`${roundTrip} ms\``, inline: true },
      { name: 'Gateway latency', value: `\`${gateway} ms\``, inline: true },
    ],
    footer: 'AURORA PRIME • Live diagnostics',
  });
  await interaction.editReply({ embeds: [embed] });
}
