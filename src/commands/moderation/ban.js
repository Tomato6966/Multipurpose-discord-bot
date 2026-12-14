import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed, errorEmbed } from '../../utils/embeds.js';
import { fetchTargetMember, requireBotPermission, requireModerationContext, sendModerationLog } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('ban')
  .setDescription('Ban a member from this server.')
  .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
  .addUserOption((option) => option.setName('user').setDescription('Member to ban.').setRequired(true))
  .addStringOption((option) => option.setName('reason').setDescription('Reason for the ban.').setMaxLength(400).setRequired(false));

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.BanMembers)) return;
  if (!await requireBotPermission(interaction, PermissionFlagsBits.BanMembers)) return;

  const user = interaction.options.getUser('user', true);
  const reason = interaction.options.getString('reason') || 'No reason provided';
  const member = await fetchTargetMember(interaction, user);
  if (!member) return;

  try {
    await member.ban({ reason: `${reason} | Moderator: ${interaction.user.tag}` });
    await sendModerationLog(interaction, { action: 'Ban', target: user, reason });
    await interaction.reply({
      embeds: [createEmbed({
        title: 'Member banned',
        description: `**${user.tag}** was banned.`,
        fields: [{ name: 'Reason', value: reason }],
        color: 0xF0788C,
      })],
    });
  } catch (error) {
    console.error('Ban failed:', error);
    await interaction.reply({ embeds: [errorEmbed('The ban failed. Check AURORA’s role position and permissions.')], ephemeral: true });
  }
}
