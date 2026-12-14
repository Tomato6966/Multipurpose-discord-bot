import { MessageFlags, PermissionFlagsBits } from 'discord.js';

export async function requireModerationContext(interaction, permission) {
  if (!interaction.inGuild()) {
    await interaction.reply({
      content: 'This command can only be used inside a server.',
      flags: MessageFlags.Ephemeral,
    });
    return false;
  }

  if (!interaction.memberPermissions?.has(permission)) {
    await interaction.reply({
      content: 'You do not have permission to use this command.',
      flags: MessageFlags.Ephemeral,
    });
    return false;
  }

  return true;
}

export async function fetchTargetMember(interaction, user) {
  if (user.id === interaction.user.id) {
    await interaction.reply({
      content: 'You cannot apply this action to yourself.',
      flags: MessageFlags.Ephemeral,
    });
    return null;
  }

  if (user.id === interaction.client.user.id) {
    await interaction.reply({
      content: 'I cannot apply this action to myself.',
      flags: MessageFlags.Ephemeral,
    });
    return null;
  }

  try {
    return await interaction.guild.members.fetch(user.id);
  } catch {
    await interaction.reply({
      content: 'That user is not a member of this server.',
      flags: MessageFlags.Ephemeral,
    });
    return null;
  }
}

export async function requireBotPermission(interaction, permission) {
  if (interaction.appPermissions?.has(permission)) return true;

  await interaction.reply({
    content: 'I am missing the required server permission for this action.',
    flags: MessageFlags.Ephemeral,
  });
  return false;
}
