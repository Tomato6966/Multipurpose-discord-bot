import { MessageFlags, PermissionFlagsBits } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed } from './embeds.js';
import { createModerationCase } from '../database/moderationCases.js';

export async function requireModerationContext(interaction, permission) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'This command can only be used inside a server.', flags: MessageFlags.Ephemeral });
    return false;
  }

  if (!interaction.memberPermissions?.has(permission)) {
    await interaction.reply({ content: 'You do not have permission to use this command.', flags: MessageFlags.Ephemeral });
    return false;
  }

  return true;
}

export async function fetchTargetMember(interaction, user) {
  if (user.id === interaction.user.id) {
    await interaction.reply({ content: 'You cannot apply this action to yourself.', flags: MessageFlags.Ephemeral });
    return null;
  }

  if (user.id === interaction.client.user.id) {
    await interaction.reply({ content: 'I cannot apply this action to myself.', flags: MessageFlags.Ephemeral });
    return null;
  }

  try {
    return await interaction.guild.members.fetch(user.id);
  } catch {
    await interaction.reply({ content: 'That user is not a member of this server.', flags: MessageFlags.Ephemeral });
    return null;
  }
}

export async function requireBotPermission(interaction, permission) {
  if (interaction.appPermissions?.has(permission)) return true;
  await interaction.reply({ content: 'I am missing the required server permission for this action.', flags: MessageFlags.Ephemeral });
  return false;
}

export async function sendModerationLog(interaction, { action, target, reason, duration }) {
  try {
    // Case storage is independent of optional moderation-log channel configuration.
    const record = await createModerationCase(interaction.guildId, {
      action,
      targetId: target.id,
      targetTag: target.tag ?? target.username,
      moderatorId: interaction.user.id,
      reason,
      duration,
    });

    const settings = await getGuildSettings(interaction.guildId);
    if (!settings.modLogChannelId) return;

    const channel = await interaction.guild.channels.fetch(settings.modLogChannelId).catch(() => null);
    if (!channel?.isTextBased() || !channel.isSendable()) return;

    const fields = [
      { name: 'Case ID', value: `#${record.id}`, inline: true },
      { name: 'Target', value: `<@${target.id}> (${target.tag ?? target.username})`, inline: true },
      { name: 'Moderator', value: `<@${interaction.user.id}>`, inline: true },
      { name: 'Reason', value: reason || 'No reason provided' },
    ];
    if (duration) fields.push({ name: 'Duration', value: duration, inline: true });

    await channel.send({
      embeds: [createEmbed({
        title: `Moderation | ${action}`,
        fields,
        color: 0xED4245,
      })],
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    console.error('Moderation log delivery failed:', error);
  }
}
