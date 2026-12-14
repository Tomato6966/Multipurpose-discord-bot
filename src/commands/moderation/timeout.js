import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';
import { fetchTargetMember, requireBotPermission, requireModerationContext, sendModerationLog } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('timeout')
  .setDescription('Timeout a member for a specified number of minutes.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
  .addUserOption((option) => option.setName('user').setDescription('Member to timeout.').setRequired(true))
  .addIntegerOption((option) => option.setName('minutes').setDescription('Duration in minutes (1–40320).').setMinValue(1).setMaxValue(40320).setRequired(true))
  .addStringOption((option) => option.setName('reason').setDescription('Reason for the timeout.').setMaxLength(400).setRequired(false));

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.ModerateMembers)) return;
  if (!await requireBotPermission(interaction, PermissionFlagsBits.ModerateMembers)) return;

  const user = interaction.options.getUser('user', true);
  const minutes = interaction.options.getInteger('minutes', true);
  const reason = interaction.options.getString('reason') || 'No reason provided';
  const member = await fetchTargetMember(interaction, user);
  if (!member) return;

  try {
    await member.timeout(minutes * 60 * 1000, `${reason} | Moderator: ${interaction.user.tag}`);
    await sendModerationLog(interaction, { action: 'Timeout', target: user, reason, duration: `${minutes} minute(s)` });
    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | Member Timed Out',
        description: `**${user.tag}** was timed out for **${minutes} minute(s)**.`,
        fields: [{ name: 'Reason', value: reason }],
        color: 0xED4245,
      })],
    });
  } catch (error) {
    console.error('Timeout failed:', error);
    await interaction.reply({ content: 'The timeout failed. Check my role position and permissions.', ephemeral: true });
  }
}
