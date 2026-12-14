import { randomUUID } from 'node:crypto';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { config } from '../../config.js';
import { savePoll } from '../../database/polls.js';

export const data = new SlashCommandBuilder()
  .setName('poll')
  .setDescription('Create a button-based poll with persistent voting.')
  .addStringOption((option) => option.setName('question').setDescription('The poll question.').setRequired(true).setMaxLength(240))
  .addStringOption((option) => option.setName('option1').setDescription('First option.').setRequired(true).setMaxLength(80))
  .addStringOption((option) => option.setName('option2').setDescription('Second option.').setRequired(true).setMaxLength(80))
  .addStringOption((option) => option.setName('option3').setDescription('Third option.').setMaxLength(80))
  .addStringOption((option) => option.setName('option4').setDescription('Fourth option.').setMaxLength(80))
  .addStringOption((option) => option.setName('option5').setDescription('Fifth option.').setMaxLength(80));

function renderPoll(poll) {
  const counts = poll.options.map((_, index) => Object.values(poll.votes).filter((vote) => vote === index).length);
  const total = counts.reduce((sum, count) => sum + count, 0);
  const fields = poll.options.map((option, index) => ({
    name: `${index + 1}. ${option}`,
    value: `**${counts[index]} vote(s)** · ${total ? Math.round(counts[index] / total * 100) : 0}%`,
    inline: false,
  }));

  return new EmbedBuilder()
    .setColor(poll.ended ? 0x747F8D : config.embedColor)
    .setTitle('AURORA | Community Poll')
    .setDescription(`**${poll.question}**\n\n${poll.ended ? 'Voting has ended.' : 'Select an option below to vote. Select your current choice again to remove your vote.'}`)
    .addFields(fields)
    .setFooter({ text: `${total} vote(s) · Poll ID: ${poll.id}` })
    .setTimestamp(new Date(poll.createdAt));
}

export async function execute(interaction) {
  if (!interaction.inGuild() || !interaction.channel?.isTextBased() || !interaction.channel.send) {
    await interaction.reply({ content: 'Create polls in a server text channel.', ephemeral: true });
    return;
  }

  const botMember = interaction.guild.members.me ?? await interaction.guild.members.fetchMe();
  const permissions = interaction.channel.permissionsFor(botMember);
  if (!permissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
    await interaction.reply({ content: 'I need View Channel, Send Messages, and Embed Links permissions here.', ephemeral: true });
    return;
  }

  const options = [1, 2, 3, 4, 5]
    .map((number) => interaction.options.getString(`option${number}`))
    .filter(Boolean);
  if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
    await interaction.reply({ content: 'Each poll option must be unique.', ephemeral: true });
    return;
  }

  const id = randomUUID().replaceAll('-', '').slice(0, 12);
  const poll = {
    id,
    guildId: interaction.guildId,
    channelId: interaction.channelId,
    messageId: null,
    creatorId: interaction.user.id,
    question: interaction.options.getString('question'),
    options,
    votes: {},
    ended: false,
    createdAt: new Date().toISOString(),
  };

  const rows = [];
  for (let start = 0; start < options.length; start += 5) {
    rows.push(new ActionRowBuilder().addComponents(
      options.slice(start, start + 5).map((option, offset) =>
        new ButtonBuilder()
          .setCustomId(`aurora_poll:${id}:${start + offset}`)
          .setLabel(option)
          .setStyle(ButtonStyle.Secondary),
      ),
    ));
  }

  await interaction.deferReply({ ephemeral: true });
  const message = await interaction.channel.send({
    embeds: [renderPoll(poll)],
    components: rows,
    allowedMentions: { parse: [] },
  });
  poll.messageId = message.id;
  await savePoll(poll);
  await interaction.editReply({ content: `Poll created: ${message.url}` });
}
