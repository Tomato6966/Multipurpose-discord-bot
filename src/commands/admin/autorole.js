import {
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import { getGuildSettings, updateGuildSetting } from '../../database/guildSettings.js';

export const data = new SlashCommandBuilder()
  .setName('autorole')
  .setDescription('Configure the role automatically assigned to new members.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((subcommand) =>
    subcommand
      .setName('set')
      .setDescription('Set the automatic member role.')
      .addRoleOption((option) =>
        option.setName('role').setDescription('Role to assign to new members').setRequired(true),
      ),
  )
  .addSubcommand((subcommand) =>
    subcommand.setName('disable').setDescription('Disable automatic role assignment.'),
  )
  .addSubcommand((subcommand) =>
    subcommand.setName('status').setDescription('Show the current automatic role.'),
  );

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Use this command inside a server.', flags: MessageFlags.Ephemeral });
    return;
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ content: 'You need Manage Server permission to configure auto-role.', flags: MessageFlags.Ephemeral });
    return;
  }

  const settings = await getGuildSettings(interaction.guildId);
  const action = interaction.options.getSubcommand();

  if (action === 'set') {
    const role = interaction.options.getRole('role', true);
    const botMember = interaction.guild.members.me ?? await interaction.guild.members.fetchMe();
    if (role.managed || role.id === interaction.guild.id || role.position >= botMember.roles.highest.position) {
      await interaction.reply({
        content: 'I cannot assign that role. Move my highest role above it and choose a normal server role.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
      await interaction.reply({ content: 'I need the Manage Roles permission to assign this role.', flags: MessageFlags.Ephemeral });
      return;
    }
    await updateGuildSetting(interaction.guildId, 'autoRoleId', role.id);
    await interaction.reply({ content: `Auto-role enabled. New members will receive <@&${role.id}>.`, flags: MessageFlags.Ephemeral });
    return;
  }

  if (action === 'disable') {
    await updateGuildSetting(interaction.guildId, 'autoRoleId', null);
    await interaction.reply({ content: 'Automatic role assignment has been disabled.', flags: MessageFlags.Ephemeral });
    return;
  }

  await interaction.reply({
    content: settings.autoRoleId ? `Current auto-role: <@&${settings.autoRoleId}>.` : 'Auto-role is currently disabled.',
    flags: MessageFlags.Ephemeral,
  });
}
