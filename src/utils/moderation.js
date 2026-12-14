import { MessageFlags } from 'discord.js';
import { getGuildSettings } from '../database/guildSettings.js';
import { createEmbed, errorEmbed, THEME } from './embeds.js';
import { createModerationCase } from '../database/moderationCases.js';

async function deny(interaction, message) {
  await interaction.reply({ embeds: [errorEmbed(message, 'Permission or target check failed')], flags: MessageFlags.Ephemeral });
}

export async function requireModerationContext(interaction, permission) {
  if (!interaction.inGuild()) {
    await deny(interaction, 'This command can only be used inside a server.');
    return false;
  }
  if (!interaction.memberPermissions?.has(permission)) {
    await deny(interaction, 'You do not have permission to use this command.');
    return false;
  }
  return true;
}

export async function fetchTargetMember(interaction, user) {
  if (user.id === interaction.user.id) {
    await deny(interaction, 'You cannot apply this action to yourself.');
    return null;
  }
  if (user.id === interaction.client.user.id) {
    await deny(interaction, 'AURORA cannot apply moderation actions to itself.');
    return null;
  }
  try {
    return await interaction.guild.members.fetch(user.id);
  } catch {
    await deny(interaction, 'That user is not a member of this server.');
    return null;
  }
}

export async function requireBotPermission(interaction, permission) {
  if (interaction.appPermissions?.has(permission)) return true;
  await deny(interaction, 'AURORA is missing the required server permission for this action.');
  return false;
}

export async function sendModerationLog(interaction, { action, target, reason, duration }) {
  try {
    const record = await createModerationCase(interaction.guildId, {
      action,
      targetId: target.id,
      targetTag: target.tag ?? target.username,
      moderatorId: interaction.user.id,
      reason,
      duration,
    });

    const settings = await getGuildSettings(interaction.guildId);
    if (!settings.modLogChannelId) return record;

    const channel = await interaction.guild.channels.fetch(settings.modLogChannelId).catch(() => null);
    if (!channel?.isTextBased() || !channel.isSendable()) return record;

    const fields = [
      { name: 'Case', value: '#' + record.id, inline: true },
      { name: 'Member', value: '<@' + target.id + '>', inline: true },
      { name: 'Moderator', value: '<@' + interaction.user.id + '>', inline: true },
      { name: 'Reason', value: reason || 'No reason provided' },
    ];
    if (duration) fields.push({ name: 'Duration', value: duration, inline: true });

    await channel.send({
      embeds: [createEmbed({
        title: 'Moderation • ' + action,
        description: 'A moderation action was recorded.',
        fields,
        color: THEME.danger,
        footer: 'AURORA PRIME  •  Audit log',
      })],
      allowedMentions: { parse: [] },
    });
    return record;
  } catch (error) {
    console.error('Moderation log delivery failed:', error);
    return null;
  }
}
