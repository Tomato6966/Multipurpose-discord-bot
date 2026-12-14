import { ActionRowBuilder, AttachmentBuilder, ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { createEmbed, errorEmbed, successEmbed } from '../../utils/embeds.js';
import { findTicketByChannel, updateTicketParticipant, closeTicket, claimTicket, reopenTicket, unclaimTicket, deleteTicketRecord, listTicketsForGuild, getTicketStats } from '../../database/tickets.js';

export const data = new SlashCommandBuilder()
  .setName('ticket').setDescription('Configure and manage private support tickets.')
  .addSubcommand((s) => s.setName('panel').setDescription('Post a ticket creation panel.')
    .addChannelOption((o) => o.setName('channel').setDescription('Panel channel').addChannelTypes(ChannelType.GuildText).setRequired(true))
    .addChannelOption((o) => o.setName('category').setDescription('Optional category for new tickets').addChannelTypes(ChannelType.GuildCategory)))
  .addSubcommand((s) => s.setName('list').setDescription('View recent tickets in this server.')
    .addStringOption((o) => o.setName('status').setDescription('Filter tickets').addChoices({ name: 'Open', value: 'open' }, { name: 'Closed', value: 'closed' }, { name: 'All', value: 'all' }))
    .addIntegerOption((o) => o.setName('limit').setDescription('Number of tickets to show').setMinValue(1).setMaxValue(20)))
  .addSubcommand((s) => s.setName('stats').setDescription('View ticket statistics for this server.'))
  .addSubcommand((s) => s.setName('info').setDescription('View details for this ticket channel.'))
  .addSubcommand((s) => s.setName('close').setDescription('Close this ticket.')
    .addStringOption((o) => o.setName('reason').setDescription('Reason for closing').setMaxLength(500)))
  .addSubcommand((s) => s.setName('reopen').setDescription('Reopen a closed ticket.'))
  .addSubcommand((s) => s.setName('delete').setDescription('Permanently delete this ticket channel and record.'))
  .addSubcommand((s) => s.setName('add').setDescription('Add a member to this ticket.').addUserOption((o) => o.setName('user').setDescription('Member to add').setRequired(true)))
  .addSubcommand((s) => s.setName('remove').setDescription('Remove a member from this ticket.').addUserOption((o) => o.setName('user').setDescription('Member to remove').setRequired(true)))
  .addSubcommand((s) => s.setName('claim').setDescription('Assign this ticket to yourself.'))
  .addSubcommand((s) => s.setName('unclaim').setDescription('Release your ticket assignment.'))
  .addSubcommand((s) => s.setName('rename').setDescription('Rename this ticket channel.').addStringOption((o) => o.setName('name').setDescription('New channel name').setMinLength(2).setMaxLength(90).setRequired(true)))
  .addSubcommand((s) => s.setName('transcript').setDescription('Export the ticket conversation as a text file.'));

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

  if (sub === 'list' || sub === 'stats') {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) {
      await interaction.reply({ embeds: [errorEmbed('You need Manage Channels permission for this action.')], flags: MessageFlags.Ephemeral }); return;
    }
    if (sub === 'stats') {
      const stats = await getTicketStats(interaction.guildId);
      await interaction.reply({ embeds: [createEmbed({ title: 'AURORA | Ticket Statistics', color: 0x5865F2, fields: [
        { name: 'Total', value: String(stats.total), inline: true },
        { name: 'Open', value: String(stats.open), inline: true },
        { name: 'Closed', value: String(stats.closed), inline: true },
        { name: 'Claimed', value: String(stats.claimed), inline: true },
        { name: 'Unclaimed', value: String(stats.unclaimed), inline: true },
      ] })], flags: MessageFlags.Ephemeral }); return;
    }
    const status = interaction.options.getString('status') ?? 'open';
    const limit = interaction.options.getInteger('limit') ?? 10;
    const tickets = await listTicketsForGuild(interaction.guildId, status, limit);
    if (!tickets.length) {
      await interaction.reply({ embeds: [createEmbed({ title: 'AURORA | Ticket List', description: 'No tickets match that filter.', color: 0x5865F2 })], flags: MessageFlags.Ephemeral }); return;
    }
    const fields = tickets.map((ticket) => ({
      name: `#${ticket.channelId} · ${ticket.status.toUpperCase()}`,
      value: `Owner: <@${ticket.userId}>\nAssigned: ${ticket.assignedTo ? `<@${ticket.assignedTo}>` : 'Unassigned'}\nCreated: <t:${Math.floor(new Date(ticket.createdAt).getTime() / 1000)}:R>`,
      inline: false,
    }));
    await interaction.reply({ embeds: [createEmbed({ title: `AURORA | Tickets (${status})`, description: `Showing ${tickets.length} most recent ticket(s).`, fields, color: 0x5865F2 })], flags: MessageFlags.Ephemeral }); return;
  }

  const ticket = await findTicketByChannel(interaction.channelId);
  if (!ticket) {
    await interaction.reply({ embeds: [errorEmbed('This command must be used inside an AURORA ticket channel.')], flags: MessageFlags.Ephemeral }); return;
  }

  if (sub === 'info') {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels) && ticket.userId !== interaction.user.id && !(ticket.participants ?? []).includes(interaction.user.id)) {
      await interaction.reply({ content: 'You do not have access to this ticket information.', flags: MessageFlags.Ephemeral }); return;
    }
    const fields = [
      { name: 'Status', value: ticket.status, inline: true },
      { name: 'Owner', value: `<@${ticket.userId}>`, inline: true },
      { name: 'Assigned Staff', value: ticket.assignedTo ? `<@${ticket.assignedTo}>` : 'Unassigned', inline: true },
      { name: 'Created', value: `<t:${Math.floor(new Date(ticket.createdAt).getTime() / 1000)}:F>`, inline: false },
      { name: 'Participants', value: ticket.participants?.length ? ticket.participants.map((id) => `<@${id}>`).join(', ') : 'None', inline: false },
    ];
    if (ticket.closedAt) fields.push({ name: 'Closed', value: `<t:${Math.floor(new Date(ticket.closedAt).getTime() / 1000)}:F>`, inline: false });
    if (ticket.closeReason) fields.push({ name: 'Close Reason', value: ticket.closeReason.slice(0, 1024), inline: false });
    await interaction.reply({ embeds: [createEmbed({ title: 'AURORA | Ticket Details', fields, color: 0x5865F2 })], flags: MessageFlags.Ephemeral }); return;
  }

  if (sub === 'close') {
    if (ticket.status !== 'open') {
      await interaction.reply({ embeds: [errorEmbed('This ticket is already closed.')], flags: MessageFlags.Ephemeral }); return;
    }
    if (ticket.userId !== interaction.user.id && !interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) {
      await interaction.reply({ embeds: [errorEmbed('Only the ticket creator or staff with Manage Channels can close this ticket.')], flags: MessageFlags.Ephemeral }); return;
    }
    const reason = interaction.options.getString('reason')?.trim() || null;
    await closeTicket(interaction.channelId, interaction.user.id, reason);
    await interaction.channel.permissionOverwrites.edit(ticket.userId, { ViewChannel: false, SendMessages: false }).catch(console.error);
    for (const id of ticket.participants ?? []) await interaction.channel.permissionOverwrites.edit(id, { ViewChannel: false, SendMessages: false }).catch(console.error);
    await interaction.channel.send({ embeds: [createEmbed({ title: 'Ticket Closed', description: `Closed by <@${interaction.user.id}>.${reason ? `\nReason: ${reason}` : ''}`, color: 0xED4245 })] });
    await interaction.reply({ content: 'Ticket closed.', flags: MessageFlags.Ephemeral }); return;
  }

  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) {
    await interaction.reply({ embeds: [errorEmbed('You need Manage Channels permission for this action.')], flags: MessageFlags.Ephemeral }); return;
  }

  if (sub === 'reopen') {
    if (ticket.status !== 'closed') {
      await interaction.reply({ embeds: [errorEmbed('This ticket is not closed.')], flags: MessageFlags.Ephemeral }); return;
    }
    const reopened = await reopenTicket(interaction.channelId, interaction.user.id);
    if (!reopened) {
      await interaction.reply({ embeds: [errorEmbed('Could not reopen this ticket.')], flags: MessageFlags.Ephemeral }); return;
    }
    await interaction.channel.permissionOverwrites.edit(ticket.userId, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true });
    for (const id of ticket.participants ?? []) await interaction.channel.permissionOverwrites.edit(id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true });
    await interaction.channel.send({ embeds: [createEmbed({ title: 'Ticket Reopened', description: `Reopened by <@${interaction.user.id}>.`, color: 0x57F287 })] });
    await interaction.reply({ embeds: [successEmbed('Ticket reopened.')] }); return;
  }

  if (sub === 'delete') {
    if (ticket.status !== 'closed') {
      await interaction.reply({ embeds: [errorEmbed('Close the ticket before deleting it.')], flags: MessageFlags.Ephemeral }); return;
    }
    await interaction.reply({ content: 'Deleting this ticket channel and its stored record.', flags: MessageFlags.Ephemeral });
    await deleteTicketRecord(interaction.channelId);
    await interaction.channel.delete(`Ticket permanently deleted by ${interaction.user.tag}`);
    return;
  }

  if (ticket.status !== 'open' && sub !== 'transcript') {
    await interaction.reply({ embeds: [errorEmbed('This ticket is closed. Only transcript export, reopen, or delete is available.')], flags: MessageFlags.Ephemeral }); return;
  }

  if (sub === 'claim') {
    const result = await claimTicket(interaction.channelId, interaction.user.id);
    if (!result) {
      await interaction.reply({ embeds: [errorEmbed('This ticket is no longer open.')], flags: MessageFlags.Ephemeral }); return;
    }
    if (result.conflict) {
      await interaction.reply({ embeds: [errorEmbed(`This ticket is already claimed by <@${result.ticket.assignedTo}>.`)], flags: MessageFlags.Ephemeral }); return;
    }
    await interaction.reply({ embeds: [successEmbed(`You are now assigned to ${interaction.channel}.`)] });
    await interaction.channel.send({ content: `<@${interaction.user.id}> claimed this ticket.` }); return;
  }

  if (sub === 'unclaim') {
    const result = await unclaimTicket(interaction.channelId, interaction.user.id);
    if (!result) {
      await interaction.reply({ embeds: [errorEmbed('This ticket is no longer open.')], flags: MessageFlags.Ephemeral }); return;
    }
    if (result.conflict) {
      await interaction.reply({ embeds: [errorEmbed(`Only the assigned staff member (<@${result.ticket.assignedTo}>) can unclaim this ticket.`)], flags: MessageFlags.Ephemeral }); return;
    }
    if (!result.unclaimed) {
      await interaction.reply({ embeds: [errorEmbed('This ticket is not currently claimed.')], flags: MessageFlags.Ephemeral }); return;
    }
    await interaction.reply({ embeds: [successEmbed('Ticket assignment released.')] });
    await interaction.channel.send({ content: `<@${interaction.user.id}> released this ticket assignment.` }); return;
  }

  if (sub === 'rename') {
    const rawName = interaction.options.getString('name', true);
    const name = rawName.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 90);
    if (!name) {
      await interaction.reply({ embeds: [errorEmbed('Use at least one letter or number in the channel name.')], flags: MessageFlags.Ephemeral }); return;
    }
    await interaction.channel.setName(name, `Ticket renamed by ${interaction.user.tag}`);
    await interaction.reply({ embeds: [successEmbed(`Ticket renamed to **${name}**.`)] }); return;
  }

  if (sub === 'transcript') {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const messages = [];
    let before;
    for (let page = 0; page < 10; page++) {
      const batch = await interaction.channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
      if (!batch.size) break;
      messages.push(...batch.values());
      before = batch.last().id;
      if (batch.size < 100) break;
    }
    messages.sort((a, b) => a.createdTimestamp - b.createdTimestamp);
    const lines = messages.map((message) => {
      const stamp = new Date(message.createdTimestamp).toISOString();
      const body = message.content?.replace(/\r/g, '') || '[No text content]';
      const attachments = [...message.attachments.values()].map((file) => file.url).join(' ');
      return `[${stamp}] ${message.author.tag}: ${body}${attachments ? `\nAttachments: ${attachments}` : ''}`;
    });
    const transcript = `AURORA PRIME TICKET TRANSCRIPT\nChannel: #${interaction.channel.name} (${interaction.channelId})\nOwner: ${ticket.userId}\nCreated: ${ticket.createdAt}\nStatus: ${ticket.status}\nClose reason: ${ticket.closeReason || 'Not provided'}\nAssigned staff: ${ticket.assignedTo || 'Unassigned'}\n\n${lines.join('\n\n')}`;
    const attachment = new AttachmentBuilder(Buffer.from(transcript, 'utf8'), { name: `ticket-${interaction.channelId}-transcript.txt` });
    await interaction.editReply({ content: `Transcript exported (${messages.length} messages).`, files: [attachment] }); return;
  }

  const user = interaction.options.getUser('user', true);
  if (user.bot || (sub === 'remove' && user.id === ticket.userId)) {
    await interaction.reply({ embeds: [errorEmbed('That member cannot be removed or added.')], flags: MessageFlags.Ephemeral }); return;
  }
  if (sub === 'add') {
    await interaction.channel.permissionOverwrites.edit(user.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true });
    await updateTicketParticipant(interaction.channelId, user.id, 'add');
    await interaction.reply({ embeds: [successEmbed(`Added ${user} to this ticket.`)] });
  } else if (sub === 'remove') {
    await interaction.channel.permissionOverwrites.delete(user.id).catch(() => null);
    await updateTicketParticipant(interaction.channelId, user.id, 'remove');
    await interaction.reply({ embeds: [successEmbed(`Removed ${user} from this ticket.`)] });
  }
}
