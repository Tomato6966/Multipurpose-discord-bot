import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { getPoll, listPolls } from '../../database/polls.js';
import { createEmbed, errorEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('polls')
  .setDescription('Inspect polls in this server.')
  .addSubcommand((s) => s.setName('list').setDescription('List recent polls.')
    .addStringOption((o) => o.setName('status').setDescription('Filter polls')
      .addChoices({ name: 'Active', value: 'active' }, { name: 'Ended', value: 'ended' }, { name: 'All', value: 'all' }))
    .addIntegerOption((o) => o.setName('limit').setDescription('Number of polls').setMinValue(1).setMaxValue(15)))
  .addSubcommand((s) => s.setName('info').setDescription('View poll details and results.')
    .addStringOption((o) => o.setName('poll_id').setDescription('12-character poll ID').setMinLength(12).setMaxLength(12).setRequired(true)));

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ embeds: [errorEmbed('Use this command inside a server.')], ephemeral: true });
    return;
  }
  const sub = interaction.options.getSubcommand();
  if (sub === 'list') {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) {
      await interaction.reply({ embeds: [errorEmbed('You need Manage Messages permission to list server polls.')], ephemeral: true });
      return;
    }
    const status = interaction.options.getString('status') ?? 'active';
    const limit = interaction.options.getInteger('limit') ?? 10;
    const polls = await listPolls(interaction.guildId, status, limit);
    if (!polls.length) {
      await interaction.reply({ embeds: [createEmbed({ title: 'AURORA | Polls', description: 'No polls match that filter.', color: 0x5865F2 })], ephemeral: true });
      return;
    }
    const fields = polls.map((poll) => {
      const votes = Object.keys(poll.votes ?? {}).length;
      const state = poll.ended ? 'Ended' : 'Active';
      return {
        name: `${poll.question.slice(0, 180)} · ${state}`,
        value: `ID: \`${poll.id}\` · ${votes} vote(s)\nCreated: <t:${Math.floor(new Date(poll.createdAt).getTime() / 1000)}:R>\n[Open poll](https://discord.com/channels/${poll.guildId}/${poll.channelId}/${poll.messageId})`,
        inline: false,
      };
    });
    await interaction.reply({ embeds: [createEmbed({ title: `AURORA | Polls · ${status}`, description: `Showing ${polls.length} recent poll(s).`, fields, color: 0x5865F2 })], ephemeral: true });
    return;
  }

  const id = interaction.options.getString('poll_id', true);
  const poll = await getPoll(id);
  if (!poll || poll.guildId !== interaction.guildId) {
    await interaction.reply({ embeds: [errorEmbed('That poll could not be found in this server.')], ephemeral: true });
    return;
  }
  const counts = poll.options.map((_, index) => Object.values(poll.votes ?? {}).filter((vote) => vote === index).length);
  const total = counts.reduce((sum, count) => sum + count, 0);
  const fields = poll.options.map((option, index) => ({
    name: `${index + 1}. ${option}`,
    value: `${counts[index]} vote(s) · ${total ? Math.round(counts[index] / total * 100) : 0}%`,
    inline: true,
  }));
  fields.push(
    { name: 'Status', value: poll.ended ? 'Ended' : 'Active', inline: true },
    { name: 'Total votes', value: String(total), inline: true },
    { name: 'Created by', value: `<@${poll.creatorId}>`, inline: true },
    { name: 'Created', value: `<t:${Math.floor(new Date(poll.createdAt).getTime() / 1000)}:F>`, inline: false },
  );
  await interaction.reply({
    embeds: [createEmbed({ title: 'AURORA | Poll Details', description: poll.question, fields, color: 0x5865F2 })],
    ephemeral: true,
  });
}
