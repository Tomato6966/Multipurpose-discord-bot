import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { removeWarning } from '../../database/warnings.js';
import { createEmbed, errorEmbed } from '../../utils/embeds.js';
import { requireModerationContext, sendModerationLog } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('unwarn')
  .setDescription('Remove a warning from a member.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
  .addUserOption((option) => option.setName('user').setDescription('Member whose warning to remove.').setRequired(true))
  .addIntegerOption((option) => option.setName('warning_id').setDescription('Warning number shown by /warnings.').setMinValue(1).setRequired(true));

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.ModerateMembers)) return;
  const user = interaction.options.getUser('user', true);
  const warningId = interaction.options.getInteger('warning_id', true);
  const removed = await removeWarning(interaction.guildId, user.id, warningId);
  if (!removed) {
    await interaction.reply({ embeds: [errorEmbed(`Warning #${warningId} was not found for that user.`)], ephemeral: true });
    return;
  }

  await sendModerationLog(interaction, { action: 'Unwarn', target: user, reason: `Removed warning #${warningId}: ${removed.reason}` });
  await interaction.reply({
    embeds: [createEmbed({
      title: 'Warning removed',
      description: `Removed warning **#${warningId}** from <@${user.id}>.`,
      color: 0x43C99A,
    })],
  });
}
