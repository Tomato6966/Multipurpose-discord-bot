import { Events, MessageFlags, PermissionFlagsBits } from 'discord.js';
import { getGuildSettings, updateGuildSetting } from '../database/guildSettings.js';
import { createEmbed, successEmbed, errorEmbed, THEME } from '../utils/embeds.js';
import { votePoll } from '../database/polls.js';
import { renderPollMessage } from '../utils/poll.js';
import { voteSuggestion, updateSuggestionStatus } from '../database/suggestions.js';
import { renderSuggestion } from '../utils/suggestion.js';
import { toggleGiveawayEntry } from '../database/giveaways.js';
import { renderGiveaway } from '../utils/giveaway.js';

const setupKeys = new Set(['welcomeChannelId', 'modLogChannelId', 'logChannelId', 'verificationChannelId', 'suggestionChannelId']);
const setupLabels = {
  welcomeChannelId: 'Welcome channel',
  modLogChannelId: 'Moderation log channel',
  logChannelId: 'Server log channel',
  verificationChannelId: 'Verification channel',
  suggestionChannelId: 'Suggestion channel',
  verifiedRoleId: 'Verified member role',
};

export const name = Events.InteractionCreate;

export async function execute(interaction, client) {
  if ((interaction.isChannelSelectMenu() || interaction.isRoleSelectMenu()) && interaction.customId.startsWith('aurora_setup:')) {
    if (!interaction.inGuild() || !interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.reply({ embeds: [errorEmbed('Manage Server permission is required to use this setup dashboard.')], flags: MessageFlags.Ephemeral });
      return;
    }

    const key = interaction.customId.slice('aurora_setup:'.length);
    const valid = setupKeys.has(key) ? interaction.isChannelSelectMenu() : key === 'verifiedRoleId' && interaction.isRoleSelectMenu();
    if (!valid) {
      await interaction.reply({ embeds: [errorEmbed('This setup option is not valid.')], flags: MessageFlags.Ephemeral });
      return;
    }

    const selectedId = interaction.values[0];
    await updateGuildSetting(interaction.guildId, key, selectedId);

    const currentEmbed = interaction.message.embeds[0];
    const fields = (currentEmbed?.fields ?? []).map((field) => {
      const matchingKey = Object.keys(setupLabels).find((item) => setupLabels[item] === field.name);
      return matchingKey === key
        ? { name: field.name, value: key === 'verifiedRoleId' ? `<@&${selectedId}>` : `<#${selectedId}>`, inline: field.inline }
        : { name: field.name, value: field.value, inline: field.inline };
    });

    const embed = createEmbed({
      title: currentEmbed?.title ?? 'AURORA PRIME | Server Setup',
      description: currentEmbed?.description,
      fields,
      color: THEME.brand,
    });
    await interaction.update({ embeds: [embed], components: interaction.message.components });
    await interaction.followUp({
      embeds: [successEmbed(`**${setupLabels[key]}** saved.`, 'Configuration saved')],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (interaction.isButton() && interaction.customId.startsWith('aurora_suggestion:')) {
    const [, action, suggestionId] = interaction.customId.split(':');

    if (action === 'up' || action === 'down') {
      const result = await voteSuggestion(suggestionId, interaction.guildId, interaction.user.id, action);
      if (!result.suggestion || result.suggestion.guildId !== interaction.guildId) {
        await interaction.reply({ content: 'This suggestion is no longer available.', flags: MessageFlags.Ephemeral });
        return;
      }
      if (result.status === 'closed') {
        await interaction.reply({ content: 'This suggestion is closed for voting.', flags: MessageFlags.Ephemeral });
        return;
      }
      await interaction.update({ embeds: [renderSuggestion(result.suggestion)], components: interaction.message.components });
      return;
    }

    if (action === 'approve' || action === 'reject') {
      if (!interaction.inGuild() || !interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) {
        await interaction.reply({ content: 'You need Manage Messages permission to review suggestions.', flags: MessageFlags.Ephemeral });
        return;
      }
      const suggestion = await updateSuggestionStatus(suggestionId, interaction.guildId, action === 'approve' ? 'Approved' : 'Rejected', interaction.user.id);
      if (!suggestion || suggestion.guildId !== interaction.guildId) {
        await interaction.reply({ content: 'Suggestion not found.', flags: MessageFlags.Ephemeral });
        return;
      }
      await interaction.update({ embeds: [renderSuggestion(suggestion)], components: [] });
      return;
    }
  }

  if (interaction.isButton() && interaction.customId.startsWith('aurora_poll:')) {
    const [, pollId, rawIndex] = interaction.customId.split(':');
    const optionIndex = Number(rawIndex);
    const result = await votePoll(pollId, interaction.guildId, interaction.user.id, optionIndex);

    if (!result.poll || result.poll.guildId !== interaction.guildId) {
      await interaction.reply({ content: 'This poll is no longer available.', flags: MessageFlags.Ephemeral });
      return;
    }
    if (result.status === 'unavailable') {
      await interaction.reply({ content: 'Voting for this poll has ended.', flags: MessageFlags.Ephemeral });
      return;
    }

    await interaction.update({
      embeds: [renderPollMessage(result.poll)],
      components: result.poll.ended ? [] : interaction.message.components,
    });
    return;
  }

  if (interaction.isButton() && interaction.customId.startsWith('aurora_giveaway:')) {
    if (!interaction.inGuild()) {
      await interaction.reply({ content: 'Giveaways can only be entered inside a server.', flags: MessageFlags.Ephemeral });
      return;
    }
    const giveawayId = interaction.customId.slice('aurora_giveaway:'.length);
    const result = await toggleGiveawayEntry(giveawayId, interaction.user.id);
    if (!result.giveaway || result.giveaway.guildId !== interaction.guildId) {
      await interaction.reply({ content: 'This giveaway is no longer available.', flags: MessageFlags.Ephemeral });
      return;
    }
    if (result.status === 'ended') {
      await interaction.reply({ content: 'This giveaway has ended.', flags: MessageFlags.Ephemeral });
      return;
    }
    await interaction.update({
      embeds: [renderGiveaway(result.giveaway)],
      components: interaction.message.components,
    });
    await interaction.followUp({
      content: result.status === 'joined' ? 'You have entered the giveaway.' : 'Your giveaway entry has been removed.',
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (interaction.isButton() && interaction.customId.startsWith('aurora_ticket:create:')) {
    if (!interaction.inGuild()) {
      await interaction.reply({ content: 'Tickets can only be created inside a server.', flags: MessageFlags.Ephemeral });
      return;
    }
    const { findOpenTicket, createTicket, closeTicket } = await import('../database/tickets.js');
    const existing = await findOpenTicket(interaction.guildId, interaction.user.id);
    if (existing) {
      const oldChannel = await interaction.guild.channels.fetch(existing.channelId).catch(() => null);
      if (oldChannel) {
        await interaction.reply({ content: `You already have an open ticket: ${oldChannel}`, flags: MessageFlags.Ephemeral });
        return;
      }
      await closeTicket(existing.channelId, client.user.id);
    }
    const categoryId = interaction.customId.slice('aurora_ticket:create:'.length);
    const parent = categoryId === 'none' ? null : await interaction.guild.channels.fetch(categoryId).catch(() => null);
    if (categoryId !== 'none' && (!parent || parent.type !== 4)) {
      await interaction.reply({ content: 'The ticket category no longer exists. Ask an administrator to post a new panel.', flags: MessageFlags.Ephemeral });
      return;
    }
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const permissionOverwrites = [
      { id: interaction.guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles] },
    ];
    for (const role of interaction.guild.roles.cache.filter((role) => !role.managed && role.permissions.has(PermissionFlagsBits.ManageChannels)).values()) {
      permissionOverwrites.push({ id: role.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] });
    }
    let channel;
    try {
      const safeName = interaction.user.username.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 18) || 'member';
      channel = await interaction.guild.channels.create({ name: `ticket-${safeName}`, type: 0, ...(parent ? { parent: parent.id } : {}), permissionOverwrites, reason: `Support ticket opened by ${interaction.user.tag}` });
      const result = await createTicket({ guildId: interaction.guildId, channelId: channel.id, userId: interaction.user.id, participants: [] });
      if (!result.created) {
        await channel.delete('Duplicate ticket prevented').catch(() => {});
        const previous = await interaction.guild.channels.fetch(result.ticket.channelId).catch(() => null);
        await interaction.editReply({ content: previous ? `You already have an open ticket: ${previous}` : 'An open ticket already exists for your account. Contact staff if it is missing.' });
        return;
      }
      const embed = createEmbed({ title: 'AURORA PRIME | Support Ticket', description: `Hello <@${interaction.user.id}>. Describe your issue below and a staff member will assist you.\n\nUse /ticket close when your issue is resolved.`, color: 0x5865F2, fields: [{ name: 'Ticket Owner', value: `<@${interaction.user.id}>`, inline: true }] });
      await channel.send({ content: `<@${interaction.user.id}>`, embeds: [embed], allowedMentions: { users: [interaction.user.id] } });
      await interaction.editReply({ content: `Your ticket has been created: ${channel}` });
    } catch (error) {
      console.error('Ticket creation failed:', error);
      if (channel) await channel.delete('Ticket setup failed').catch(() => {});
      await interaction.editReply({ content: 'I could not create your ticket. Check the bot role hierarchy and Manage Channels permission.' }).catch(() => {});
    }
    return;
  }

  if (interaction.isButton() && interaction.customId === 'aurora_verify') {
    if (!interaction.inGuild()) {
      await interaction.reply({ content: 'Verification is only available inside a server.', flags: MessageFlags.Ephemeral });
      return;
    }

    const settings = await getGuildSettings(interaction.guildId);
    if (!settings.verifiedRoleId) {
      await interaction.reply({ content: 'Verification is not configured yet. Ask a server administrator.', flags: MessageFlags.Ephemeral });
      return;
    }

    const member = await interaction.guild.members.fetch(interaction.user.id);
    if (member.roles.cache.has(settings.verifiedRoleId)) {
      await interaction.reply({ embeds: [successEmbed('Your member role is already assigned.', 'Already verified')], flags: MessageFlags.Ephemeral });
      return;
    }

    const role = await interaction.guild.roles.fetch(settings.verifiedRoleId);
    const botMember = interaction.guild.members.me ?? await interaction.guild.members.fetchMe();
    if (!role || role.managed || role.position >= botMember.roles.highest.position || !botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
      await interaction.reply({
        content: 'The configured verification role cannot be assigned. Ask an administrator to check the bot role hierarchy and Manage Roles permission.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await member.roles.add(role, 'AURORA member verification');
    await interaction.reply({ embeds: [successEmbed('Your member role has been assigned. You now have access to the server.', 'Verification complete')], flags: MessageFlags.Ephemeral });

    if (settings.modLogChannelId) {
      const logChannel = await interaction.guild.channels.fetch(settings.modLogChannelId).catch(() => null);
      if (logChannel?.isTextBased()) {
        await logChannel.send({
          embeds: [createEmbed({
            title: 'Member Verified',
            description: '<@' + member.id + '> (' + member.user.tag + ') completed button verification.',
            color: THEME.success,
          })],
          allowedMentions: { users: [] },
        }).catch(console.error);
      }
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) {
    await interaction.reply({ content: 'This command is not available.', flags: MessageFlags.Ephemeral });
    return;
  }

  try {
    await command.execute(interaction, client);
  } catch (error) {
    console.error(`Command error [/${interaction.commandName}]:`, error);
    const payload = {
      content: 'An unexpected error occurred while running this command.',
      flags: MessageFlags.Ephemeral,
    };
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(payload).catch(console.error);
    } else {
      await interaction.reply(payload).catch(console.error);
    }
  }
}
