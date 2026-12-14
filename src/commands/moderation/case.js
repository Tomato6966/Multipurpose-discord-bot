import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { getModerationCases } from '../../database/moderationCases.js';
import { createEmbed } from '../../utils/embeds.js';
import { requireModerationContext } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('case')
  .setDescription('Look up a moderation case or a member’s recent moderation history.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
  .addIntegerOption((option) => option
    .setName('case_id')
    .setDescription('Specific case number.')
    .setMinValue(1)
    .setRequired(false))
  .addUserOption((option) => option
    .setName('user')
    .setDescription('Show recent cases for this member.')
    .setRequired(false))
  .addIntegerOption((option) => option
    .setName('limit')
    .setDescription('Number of recent cases to show (1–25).')
    .setMinValue(1)
    .setMaxValue(25)
    .setRequired(false));

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.ModerateMembers)) return;

  const caseId = interaction.options.getInteger('case_id');
  const user = interaction.options.getUser('user');
  const limit = interaction.options.getInteger('limit') ?? 10;

  if (caseId === null && !user) {
    await interaction.reply({
      content: 'Provide either a case_id or a user to look up.',
      ephemeral: true,
    });
    return;
  }

  const cases = await getModerationCases(interaction.guildId, {
    ...(caseId !== null ? { caseId } : {}),
    ...(user ? { targetId: user.id } : {}),
    limit,
  });

  if (!cases.length) {
    await interaction.reply({
      content: caseId !== null ? `Case #${caseId} was not found.` : `No moderation cases were found for <@${user.id}>.`,
      ephemeral: true,
    });
    return;
  }

  const description = cases.map((entry) => {
    const timestamp = Math.floor(new Date(entry.createdAt).getTime() / 1000);
    return [
      `**Case #${entry.id} — ${entry.action}**`,
      `Target: <@${entry.targetId}> (${entry.targetTag})`,
      `Moderator: <@${entry.moderatorId}>`,
      `Reason: ${entry.reason}`,
      entry.duration ? `Duration: ${entry.duration}` : null,
      `Date: <t:${timestamp}:f>`,
    ].filter(Boolean).join('\n');
  }).join('\n\n');

  await interaction.reply({
    embeds: [createEmbed({
      title: caseId !== null ? `AURORA | Case #${caseId}` : `AURORA | Cases — ${user.tag}`,
      description: description.slice(0, 4000),
      color: 0x5865F2,
    })],
    ephemeral: true,
  });
}
