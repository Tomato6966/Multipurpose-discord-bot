import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';
import { fetchTargetMember, requireBotPermission, requireModerationContext, sendModerationLog } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('nickname')
  .setDescription('Change or reset a member nickname.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames)
  .addSubcommand((subcommand) => subcommand
    .setName('set')
    .setDescription('Set a member nickname.')
    .addUserOption((option) => option.setName('user').setDescription('Member whose nickname will change.').setRequired(true))
    .addStringOption((option) => option.setName('name').setDescription('New nickname (max 32 characters).').setMinLength(1).setMaxLength(32).setRequired(true))
    .addStringOption((option) => option.setName('reason').setDescription('Reason for the change.').setMaxLength(400)))
  .addSubcommand((subcommand) => subcommand
    .setName('reset')
    .setDescription('Reset a member nickname to their username/server profile name.')
    .addUserOption((option) => option.setName('user').setDescription('Member whose nickname will be reset.').setRequired(true))
    .addStringOption((option) => option.setName('reason').setDescription('Reason for the reset.').setMaxLength(400)));

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.ManageNicknames)) return;
  if (!await requireBotPermission(interaction, PermissionFlagsBits.ManageNicknames)) return;

  const subcommand = interaction.options.getSubcommand();
  const user = interaction.options.getUser('user', true);
  const member = await fetchTargetMember(interaction, user);
  if (!member) return;

  const botMember = interaction.guild.members.me ?? await interaction.guild.members.fetchMe();
  if (!member.manageable || member.roles.highest.position >= botMember.roles.highest.position) {
    return interaction.reply({ content: 'I cannot change this member’s nickname because of role hierarchy.', ephemeral: true });
  }

  const nickname = subcommand === 'set' ? interaction.options.getString('name', true).trim() : null;
  if (subcommand === 'set' && !nickname.length) {
    return interaction.reply({ content: 'Nickname cannot be empty or contain only spaces.', ephemeral: true });
  }

  const reason = interaction.options.getString('reason') || 'No reason provided';
  const previousName = member.nickname ?? member.user.username;
  if (subcommand === 'reset' && !member.nickname) {
    return interaction.reply({ content: 'This member does not have a server nickname to reset.', ephemeral: true });
  }
  if (subcommand === 'set' && member.nickname === nickname) {
    return interaction.reply({ content: 'That is already this member’s nickname.', ephemeral: true });
  }

  try {
    await member.setNickname(nickname, reason + ' | Moderator: ' + interaction.user.tag);
    const action = subcommand === 'set' ? 'Nickname Set' : 'Nickname Reset';
    const newName = nickname ?? member.user.username;

    await sendModerationLog(interaction, {
      action,
      target: user,
      reason: reason + ' | Previous: ' + previousName + ' | New: ' + newName,
    });

    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | Nickname Updated',
        description: subcommand === 'set'
          ? 'Changed **' + user.tag + '**’s nickname to **' + nickname + '**.'
          : 'Reset **' + user.tag + '**’s server nickname.',
        fields: [
          { name: 'Previous nickname', value: previousName, inline: true },
          { name: 'New nickname', value: newName, inline: true },
          { name: 'Reason', value: reason },
        ],
        color: 0x5865F2,
      })],
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    console.error('Nickname update failed:', error);
    await interaction.reply({ content: 'Nickname update failed. Check my Manage Nicknames permission and role hierarchy.', ephemeral: true });
  }
}
