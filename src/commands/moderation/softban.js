import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';
import { fetchTargetMember, requireBotPermission, requireModerationContext, sendModerationLog } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('softban')
  .setDescription('Ban and immediately unban a member to clear recent messages.')
  .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
  .addUserOption((option) => option.setName('user').setDescription('Member to softban.').setRequired(true))
  .addStringOption((option) => option.setName('reason').setDescription('Reason for the softban.').setMaxLength(400));

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.BanMembers)) return;
  if (!await requireBotPermission(interaction, PermissionFlagsBits.BanMembers)) return;

  const user = interaction.options.getUser('user', true);
  const member = await fetchTargetMember(interaction, user);
  if (!member) return;

  const botMember = interaction.guild.members.me ?? await interaction.guild.members.fetchMe();
  if (!member.bannable || member.roles.highest.position >= botMember.roles.highest.position) {
    return interaction.reply({ content: 'I cannot softban this member because of role hierarchy or missing permissions.', ephemeral: true });
  }

  const reason = interaction.options.getString('reason') || 'No reason provided';
  const auditReason = `${reason} | Moderator: ${interaction.user.tag}`;

  try {
    await interaction.guild.members.ban(user.id, { deleteMessageSeconds: 604800, reason: auditReason });
    await interaction.guild.members.unban(user.id, `Softban completed | ${auditReason}`);

    await sendModerationLog(interaction, {
      action: 'Softban',
      target: user,
      reason: `${reason} | Recent messages (up to 7 days) deleted`,
    });

    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | Softban Complete',
        description: `**${user.tag}** was banned and immediately unbanned. Their messages from the previous 7 days were deleted.`,
        fields: [{ name: 'Reason', value: reason }],
        color: 0xED4245,
      })],
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    console.error('Softban failed:', error);
    await interaction.reply({ content: 'Softban failed. Check my Ban Members permission and role hierarchy.', ephemeral: true });
  }
}
