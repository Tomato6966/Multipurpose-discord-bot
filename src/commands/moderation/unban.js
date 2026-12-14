import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';
import { requireBotPermission, requireModerationContext, sendModerationLog } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('unban')
  .setDescription('Remove a user ban from this server.')
  .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
  .addUserOption((option) => option.setName('user').setDescription('Previously banned user.').setRequired(true))
  .addStringOption((option) => option.setName('reason').setDescription('Reason for removing the ban.').setMaxLength(400).setRequired(false));

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.BanMembers)) return;
  if (!await requireBotPermission(interaction, PermissionFlagsBits.BanMembers)) return;

  const user = interaction.options.getUser('user', true);
  const reason = interaction.options.getString('reason') || 'No reason provided';

  try {
    const ban = await interaction.guild.bans.fetch(user.id).catch(() => null);
    if (!ban) {
      await interaction.reply({ content: 'That user is not currently banned in this server.', flags: MessageFlags.Ephemeral });
      return;
    }

    await interaction.guild.members.unban(user.id, `${reason} | Moderator: ${interaction.user.tag}`);
    await sendModerationLog(interaction, { action: 'Unban', target: user, reason });
    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | User Unbanned',
        description: `**${user.tag}** can now rejoin the server.`,
        fields: [{ name: 'Reason', value: reason }],
        color: 0x57F287,
      })],
    });
  } catch (error) {
    console.error('Unban failed:', error);
    await interaction.reply({ content: 'The unban failed. Check my Ban Members permission.', flags: MessageFlags.Ephemeral });
  }
}
