import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { getModerationCases } from '../../database/moderationCases.js';
import { createEmbed } from '../../utils/embeds.js';
import { requireModerationContext } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('modstats')
  .setDescription('View recent moderation activity in this server.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.ModerateMembers)) return;

  const cases = await getModerationCases(interaction.guildId, { limit: 25 });
  if (!cases.length) {
    return interaction.reply({ content: 'No moderation cases have been recorded in this server yet.', ephemeral: true });
  }

  const counts = new Map();
  for (const entry of cases) counts.set(entry.action, (counts.get(entry.action) ?? 0) + 1);
  const breakdown = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([action, count]) => `**${action}:** ${count}`)
    .join('\n');

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recent = cases.filter((entry) => new Date(entry.createdAt).getTime() >= sevenDaysAgo).length;

  await interaction.reply({
    embeds: [createEmbed({
      title: 'AURORA | Moderation Statistics',
      description: 'Activity summary based on the latest **25** recorded cases.',
      fields: [
        { name: 'Cases in sample', value: String(cases.length), inline: true },
        { name: 'Last 7 days', value: String(recent), inline: true },
        { name: 'Action breakdown', value: breakdown.slice(0, 1024) || 'No actions recorded.' },
      ],
      color: 0x5865F2,
    })],
    ephemeral: true,
  });
}
