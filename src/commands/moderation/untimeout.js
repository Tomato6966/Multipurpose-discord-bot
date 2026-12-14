import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';
import { fetchTargetMember, requireBotPermission, requireModerationContext, sendModerationLog } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('untimeout')
  .setDescription('Remove an active timeout from a server member.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
  .addUserOption((option) => option.setName('user').setDescription('Member whose timeout should be removed.').setRequired(true))
  .addStringOption((option) => option.setName('reason').setDescription('Reason for removing the timeout.').setMaxLength(400).setRequired(false));

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.ModerateMembers)) return;
  if (!await requireBotPermission(interaction, PermissionFlagsBits.ModerateMembers)) return;

  const user = interaction.options.getUser('user', true);
  const reason = interaction.options.getString('reason') || 'No reason provided';
  const member = await fetchTargetMember(interaction, user);
  if (!member) return;

  if (!member.communicationDisabledUntilTimestamp || member.communicationDisabledUntilTimestamp <= Date.now()) {
    await interaction.reply({ content: 'That member does not have an active timeout.', flags: MessageFlags.Ephemeral });
    return;
  }

  try {
    await member.timeout(null, `${reason} | Moderator: ${interaction.user.tag}`);
    await sendModerationLog(interaction, { action: 'Timeout Removed', target: user, reason });
    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | Timeout Removed',
        description: `The timeout was removed from **${user.tag}**.`,
        fields: [{ name: 'Reason', value: reason }],
        color: 0x57F287,
      })],
    });
  } catch (error) {
    console.error('Timeout removal failed:', error);
    await interaction.reply({ content: 'Could not remove the timeout. Check my role position and Moderate Members permission.', flags: MessageFlags.Ephemeral });
  }
}
