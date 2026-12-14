import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { addWarning } from '../../database/warnings.js';
import { createEmbed, errorEmbed } from '../../utils/embeds.js';
import { fetchTargetMember, requireModerationContext, sendModerationLog } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('warn')
  .setDescription('Issue a persistent warning to a server member.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
  .addUserOption((option) => option.setName('user').setDescription('Member to warn.').setRequired(true))
  .addStringOption((option) => option.setName('reason').setDescription('Reason for the warning.').setMaxLength(400).setRequired(true));

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.ModerateMembers)) return;
  const user = interaction.options.getUser('user', true);
  const reason = interaction.options.getString('reason', true);
  const member = await fetchTargetMember(interaction, user);
  if (!member) return;

  const warning = await addWarning(interaction.guildId, user.id, { reason, moderatorId: interaction.user.id });
  await sendModerationLog(interaction, { action: 'Warn', target: user, reason });
  await interaction.reply({
    embeds: [createEmbed({
      title: 'Warning issued',
      description: `<@${user.id}> received warning **#${warning.id}**.`,
      fields: [{ name: 'Reason', value: reason }],
      color: 0xF0BD69,
    })],
  });
}
