import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { getModerationStats } from '../../database/moderationCases.js';
import { createEmbed } from '../../utils/embeds.js';
import { requireModerationContext } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('modstats')
  .setDescription('View server-wide moderation statistics.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.ModerateMembers)) return;
  const stats = await getModerationStats(interaction.guildId);
  if (!stats.total) {
    await interaction.reply({ content: 'No moderation cases have been recorded in this server yet.', ephemeral: true });
    return;
  }
  const actionBreakdown = stats.actions.map(([action, count]) => `**${action}:** ${count}`).join('\n') || 'No actions recorded.';
  const moderatorBreakdown = stats.moderators.map(([id, count], index) => `**${index + 1}.** <@${id}> — ${count} case(s)`).join('\n') || 'No moderator data.';
  await interaction.reply({
    embeds: [createEmbed({
      title: 'AURORA | Moderation Analytics',
      description: 'Statistics across **all recorded moderation cases**.',
      fields: [
        { name: 'All-time cases', value: stats.total.toLocaleString(), inline: true },
        { name: 'Last 7 days', value: stats.last7Days.toLocaleString(), inline: true },
        { name: 'Last 30 days', value: stats.last30Days.toLocaleString(), inline: true },
        { name: 'Action breakdown', value: actionBreakdown.slice(0, 1024), inline: false },
        { name: 'Most active moderators', value: moderatorBreakdown.slice(0, 1024), inline: false },
      ],
      color: 0x5865F2,
    })],
    ephemeral: true,
  });
}
