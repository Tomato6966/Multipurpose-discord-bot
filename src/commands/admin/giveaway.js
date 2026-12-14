import { randomUUID } from 'node:crypto';
import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createGiveaway, getGiveaway, listGiveaways } from '../../database/giveaways.js';
import { renderGiveaway, endGiveaway, rerollGiveaway, scheduleGiveaway } from '../../utils/giveaway.js';

export const data = new SlashCommandBuilder()
  .setName('giveaway')
  .setDescription('Create and manage timed giveaways.')
  .addSubcommand((sub) => sub.setName('create').setDescription('Start a new giveaway.')
    .addStringOption((option) => option.setName('duration').setDescription('Duration, e.g. 30m, 2h, 3d.').setRequired(true).setMaxLength(12))
    .addStringOption((option) => option.setName('prize').setDescription('What participants can win.').setRequired(true).setMaxLength(200))
    .addIntegerOption((option) => option.setName('winners').setDescription('Number of winners.').setMinValue(1).setMaxValue(10))
    .addChannelOption((option) => option.setName('channel').setDescription('Giveaway channel (defaults to this channel).').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement))
    .addStringOption((option) => option.setName('description').setDescription('Additional details.').setMaxLength(800)))
  .addSubcommand((sub) => sub.setName('end').setDescription('End a giveaway early.')
    .addStringOption((option) => option.setName('id').setDescription('Giveaway ID.').setRequired(true).setMinLength(12).setMaxLength(12)))
  .addSubcommand((sub) => sub.setName('reroll').setDescription('Select a new winner from remaining entrants.')
    .addStringOption((option) => option.setName('id').setDescription('Giveaway ID.').setRequired(true).setMinLength(12).setMaxLength(12)))
  .addSubcommand((sub) => sub.setName('list').setDescription('List recent giveaways.')
    .addStringOption((option) => option.setName('status').setDescription('Which giveaways to show.').addChoices(
      { name: 'Active', value: 'active' }, { name: 'Ended', value: 'ended' }, { name: 'All', value: 'all' },
    )));

function parseDuration(value) {
  const match = /^(\d+)(m|h|d)$/.exec(value.trim().toLowerCase());
  if (!match) return null;
  const amount = Number(match[1]);
  const multiplier = { m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2]];
  const duration = amount * multiplier;
  return Number.isSafeInteger(duration) && duration >= 60_000 && duration <= 30 * 86_400_000 ? duration : null;
}
function isStaff(interaction) {
  return interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild);
}

export async function execute(interaction, client) {
  if (!interaction.inGuild()) return interaction.reply({ content: 'Giveaways can only be managed in a server.', ephemeral: true });
  const action = interaction.options.getSubcommand();

  if (action === 'create') {
    if (!isStaff(interaction)) return interaction.reply({ content: 'You need Manage Server permission to create giveaways.', ephemeral: true });
    const duration = parseDuration(interaction.options.getString('duration', true));
    if (!duration) return interaction.reply({ content: 'Use a duration from 1 minute to 30 days, such as 30m, 2h, or 3d.', ephemeral: true });
    const channel = interaction.options.getChannel('channel') ?? interaction.channel;
    const permissions = channel.permissionsFor(interaction.guild.members.me);
    if (!permissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
      return interaction.reply({ content: 'I need View Channel, Send Messages, and Embed Links in the giveaway channel.', ephemeral: true });
    }
    const giveaway = {
      id: randomUUID().replaceAll('-', '').slice(0, 12),
      guildId: interaction.guildId,
      channelId: channel.id,
      messageId: null,
      hostId: interaction.user.id,
      prize: interaction.options.getString('prize', true).trim(),
      description: interaction.options.getString('description')?.trim() || null,
      winnerCount: interaction.options.getInteger('winners') ?? 1,
      entries: [],
      winnerIds: [],
      status: 'active',
      createdAt: new Date().toISOString(),
      endsAt: new Date(Date.now() + duration).toISOString(),
    };
    await interaction.deferReply({ ephemeral: true });
    const message = await channel.send({
      embeds: [renderGiveaway(giveaway)],
      components: [{ type: 1, components: [{ type: 2, style: 3, label: 'Enter Giveaway', custom_id: `aurora_giveaway:${giveaway.id}` }] }],
      allowedMentions: { parse: [] },
    });
    giveaway.messageId = message.id;
    await createGiveaway(giveaway);
    await scheduleGiveaway(client, giveaway);
    await interaction.editReply({ content: `Giveaway created in <#${channel.id}>. ID: \`${giveaway.id}\`` });
    return;
  }

  const id = interaction.options.getString('id');
  const giveaway = action === 'list' ? null : await getGiveaway(id);
  if (action !== 'list' && (!giveaway || giveaway.guildId !== interaction.guildId)) {
    return interaction.reply({ content: 'That giveaway was not found in this server.', ephemeral: true });
  }
  if (action === 'list') {
    const status = interaction.options.getString('status') ?? 'all';
    const items = await listGiveaways(interaction.guildId, status, 10);
    return interaction.reply({
      content: items.length ? items.map((item) => `• **${item.prize}** — \`${item.id}\` — ${item.status} — <#${item.channelId}>`).join('\n') : 'No giveaways found.',
      ephemeral: true,
    });
  }
  if (!isStaff(interaction)) return interaction.reply({ content: 'You need Manage Server permission to manage giveaways.', ephemeral: true });
  if (action === 'end') {
    if (giveaway.status !== 'active') return interaction.reply({ content: 'That giveaway has already ended.', ephemeral: true });
    const ended = await endGiveaway(client, id);
    return interaction.reply({ content: ended ? 'Giveaway ended and winners were selected.' : 'The giveaway could not be ended.', ephemeral: true });
  }
  if (action === 'reroll') {
    if (giveaway.status !== 'ended') return interaction.reply({ content: 'Only ended giveaways can be rerolled.', ephemeral: true });
    if (!giveaway.entries?.length) return interaction.reply({ content: 'This giveaway has no entrants to reroll.', ephemeral: true });
    const updated = await rerollGiveaway(client, giveaway);
    return interaction.reply({ content: updated?.winnerIds?.length ? 'A new winner has been selected.' : 'No eligible entrants remain.', ephemeral: true });
  }
}
