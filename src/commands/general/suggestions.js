import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { listSuggestions, getSuggestionStats } from '../../database/suggestions.js';
import { createEmbed, errorEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('suggestions')
  .setDescription('Manage and review server suggestions.')
  .addSubcommand((s) => s.setName('list').setDescription('View recent suggestions.')
    .addStringOption((o) => o.setName('status').setDescription('Filter by review status')
      .addChoices({ name: 'Pending', value: 'pending' }, { name: 'Approved', value: 'approved' }, { name: 'Rejected', value: 'rejected' }, { name: 'All', value: 'all' }))
    .addIntegerOption((o) => o.setName('limit').setDescription('Number of suggestions to show').setMinValue(1).setMaxValue(15)))
  .addSubcommand((s) => s.setName('stats').setDescription('View suggestion statistics.'));

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ embeds: [errorEmbed('Use this command inside a server.')], ephemeral: true });
    return;
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) {
    await interaction.reply({ embeds: [errorEmbed('You need Manage Messages permission to view suggestion management data.')], ephemeral: true });
    return;
  }

  const sub = interaction.options.getSubcommand();
  if (sub === 'stats') {
    const stats = await getSuggestionStats(interaction.guildId);
    const embed = createEmbed({
      title: 'AURORA | Suggestion Statistics',
      color: 0x5865F2,
      fields: [
        { name: 'Total', value: String(stats.total), inline: true },
        { name: 'Pending', value: String(stats.pending), inline: true },
        { name: 'Approved', value: String(stats.approved), inline: true },
        { name: 'Rejected', value: String(stats.rejected), inline: true },
        { name: 'Votes', value: String(stats.votes), inline: true },
      ],
    });
    await interaction.reply({ embeds: [embed], ephemeral: true });
    return;
  }

  const status = interaction.options.getString('status') ?? 'pending';
  const limit = interaction.options.getInteger('limit') ?? 10;
  const items = await listSuggestions(interaction.guildId, status, limit);
  if (!items.length) {
    await interaction.reply({ embeds: [createEmbed({ title: 'AURORA | Suggestions', description: 'No suggestions match that filter.', color: 0x5865F2 })], ephemeral: true });
    return;
  }
  const fields = items.map((item) => {
    const up = Object.values(item.votes ?? {}).filter((vote) => vote === 'up').length;
    const down = Object.values(item.votes ?? {}).filter((vote) => vote === 'down').length;
    const content = item.content.length > 700 ? `${item.content.slice(0, 697)}...` : item.content;
    return {
      name: `#${item.id} · ${item.status}`,
      value: `By <@${item.userId}> · 👍 ${up} / 👎 ${down}\n${content}\n[Open suggestion](https://discord.com/channels/${item.guildId}/${item.channelId}/${item.messageId})`,
      inline: false,
    };
  });
  await interaction.reply({
    embeds: [createEmbed({ title: `AURORA | Suggestions · ${status}`, description: `Showing ${items.length} recent suggestion(s).`, fields, color: 0x5865F2 })],
    ephemeral: true,
  });
}
