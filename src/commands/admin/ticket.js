import { ActionRowBuilder, ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { createEmbed, errorEmbed, successEmbed } from '../../utils/embeds.js';
import { findTicketByChannel, updateTicketParticipant, closeTicket } from '../../database/tickets.js';

export const data = new SlashCommandBuilder()
  .setName('ticket').setDescription('Configure and manage private support tickets.')
  .addSubcommand((s) => s.setName('panel').setDescription('Post a ticket creation panel.')
    .addChannelOption((o) => o.setName('channel').setDescription('Panel channel').addChannelTypes(ChannelType.GuildText).setRequired(true))
    .addChannelOption((o) => o.setName('category').setDescription('Optional category for new tickets').addChannelTypes(ChannelType.GuildCategory)))
  .addSubcommand((s) => s.setName('close').setDescription('Close this ticket.'))
  .addSubcommand((s) => s.setName('add').setDescription('Add a member to this ticket.')
    .addUserOption((o) => o.setName('user').setDescription('Member to add').setRequired(true)))
  .addSubcommand((s) => s.setName('remove').setDescription('Remove a member from this ticket.')
    .addUserOption((o) => o.setName('user').setDescription('Member to remove').setRequired(true)));

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  if (sub === 'panel') {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.reply({ embeds: [errorEmbed('You need Manage Server permission.')], flags: MessageFlags.Ephemeral }); return;
    }
    const channel = interaction.options.getChannel('channel', true);
    const category = interaction.options.getChannel('category');
    const row = new ActionRowBuilder().addComponents(new ButtonBuilder()
      .setCustomId(category ? `aurora_ticket:create:${category.id}` : 'aurora_ticket:create:none')
      .setLabel('Create Ticket').setStyle(ButtonStyle.Primary).setEmoji('🎫'));
    await channel.send({ embeds: [createEmbed({ title: 'AURORA PRIME | Support Center', description: 'Need help? Open a private support ticket using the button below. Please create one ticket per issue.', color: 0x5865F2 })], components: [row] });
    await interaction.reply({ embeds: [successEmbed(`Ticket panel posted in ${channel}.`)], flags: MessageFlags.Ephemeral }); return;
  }
  if (sub === 'close') {
    const ticket = await findTicketByChannel(interaction.channelId);
    if (!ticket || ticket.status !== 'open') {
      await interaction.reply({ embeds: [errorEmbed('This channel is not an open AURORA ticket.')], flags: MessageFlags.Ephemeral }); return;
    }
    if (ticket.userId !== interaction.user.id && !interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) {
      await interaction.reply({ embeds: [errorEmbed('Only the ticket creator or staff with Manage Channels can close this ticket.')], flags: MessageFlags.Ephemeral }); return;
    }
    await closeTicket(interaction.channelId, interaction.user.id);
    await interaction.channel.permissionOverwrites.edit(ticket.userId, { ViewChannel: false, SendMessages: false }).catch(console.error);
    for (const id of ticket.participants ?? []) await interaction.channel.permissionOverwrites.edit(id, { ViewChannel: false, SendMessages: false }).catch(console.error);
    await interaction.channel.send({ embeds: [createEmbed({ title: 'Ticket Closed', description: `Closed by <@${interaction.user.id}>. Staff can still access this channel.`, color: 0xED4245 })] });
    await interaction.reply({ content: 'Ticket closed.', flags: MessageFlags.Ephemeral }); return;
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) {
    await interaction.reply({ embeds: [errorEmbed('You need Manage Channels permission.')], flags: MessageFlags.Ephemeral }); return;
  }
  const ticket = await findTicketByChannel(interaction.channelId);
  if (!ticket || ticket.status !== 'open') {
    await interaction.reply({ embeds: [errorEmbed('Use this command inside an open ticket channel.')], flags: MessageFlags.Ephemeral }); return;
  }
  const user = interaction.options.getUser('user', true);
  if (user.bot || (sub === 'remove' && user.id === ticket.userId)) {
    await interaction.reply({ embeds: [errorEmbed('That member cannot be removed or added.')], flags: MessageFlags.Ephemeral }); return;
  }
  if (sub === 'add') {
    await interaction.channel.permissionOverwrites.edit(user.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true });
    await updateTicketParticipant(interaction.channelId, user.id, 'add');
    await interaction.reply({ embeds: [successEmbed(`Added ${user} to this ticket.`)] });
  } else {
    await interaction.channel.permissionOverwrites.delete(user.id).catch(() => null);
    await updateTicketParticipant(interaction.channelId, user.id, 'remove');
    await interaction.reply({ embeds: [successEmbed(`Removed ${user} from this ticket.`)] });
  }
}
