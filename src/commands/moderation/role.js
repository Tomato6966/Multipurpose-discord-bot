import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';
import { fetchTargetMember, requireBotPermission, requireModerationContext, sendModerationLog } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('role')
  .setDescription('Add or remove a role from a server member.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
  .addSubcommand((subcommand) => subcommand
    .setName('add')
    .setDescription('Give a role to a member.')
    .addUserOption((option) => option.setName('user').setDescription('Member who receives the role.').setRequired(true))
    .addRoleOption((option) => option.setName('role').setDescription('Role to give.').setRequired(true))
    .addStringOption((option) => option.setName('reason').setDescription('Reason for this role change.').setMaxLength(400)))
  .addSubcommand((subcommand) => subcommand
    .setName('remove')
    .setDescription('Remove a role from a member.')
    .addUserOption((option) => option.setName('user').setDescription('Member who loses the role.').setRequired(true))
    .addRoleOption((option) => option.setName('role').setDescription('Role to remove.').setRequired(true))
    .addStringOption((option) => option.setName('reason').setDescription('Reason for this role change.').setMaxLength(400)));

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.ManageRoles)) return;
  if (!await requireBotPermission(interaction, PermissionFlagsBits.ManageRoles)) return;

  const action = interaction.options.getSubcommand();
  const user = interaction.options.getUser('user', true);
  const role = interaction.options.getRole('role', true);
  const reason = interaction.options.getString('reason') || 'No reason provided';

  const member = await fetchTargetMember(interaction, user);
  if (!member) return;

  if (role.id === interaction.guild.id) {
    return interaction.reply({ content: 'The @everyone role cannot be assigned or removed.', ephemeral: true });
  }

  const botMember = interaction.guild.members.me ?? await interaction.guild.members.fetchMe();
  if (!role.editable || role.position >= botMember.roles.highest.position) {
    return interaction.reply({ content: 'I cannot manage that role. Move my highest role above it in Server Settings → Roles.', ephemeral: true });
  }

  if (!member.manageable) {
    return interaction.reply({ content: 'I cannot manage this member because their highest role is equal to or above my highest role.', ephemeral: true });
  }

  const alreadyHasRole = member.roles.cache.has(role.id);
  if (action === 'add' && alreadyHasRole) {
    return interaction.reply({ content: 'That member already has this role.', ephemeral: true });
  }
  if (action === 'remove' && !alreadyHasRole) {
    return interaction.reply({ content: 'That member does not have this role.', ephemeral: true });
  }

  try {
    if (action === 'add') {
      await member.roles.add(role, reason + ' | Moderator: ' + interaction.user.tag);
    } else {
      await member.roles.remove(role, reason + ' | Moderator: ' + interaction.user.tag);
    }

    const actionLabel = action === 'add' ? 'Role Added' : 'Role Removed';
    await sendModerationLog(interaction, {
      action: actionLabel,
      target: user,
      reason: reason + ' | Role: ' + role.name,
    });

    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | Role Updated',
        description: action === 'add'
          ? 'Added ' + role.toString() + ' to **' + user.tag + '**.'
          : 'Removed ' + role.toString() + ' from **' + user.tag + '**.',
        fields: [
          { name: 'Role', value: role.name, inline: true },
          { name: 'Member', value: user.tag, inline: true },
          { name: 'Moderator', value: interaction.user.tag, inline: true },
          { name: 'Reason', value: reason },
        ],
        color: 0x5865F2,
      })],
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    console.error('Role update failed:', error);
    await interaction.reply({ content: 'The role update failed. Check my Manage Roles permission and role hierarchy.', ephemeral: true });
  }
}
