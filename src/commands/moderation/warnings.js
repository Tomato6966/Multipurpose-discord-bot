import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { getWarnings } from '../../database/warnings.js';
import { createEmbed } from '../../utils/embeds.js';
import { requireModerationContext } from '../../utils/moderation.js';

export const data = new SlashCommandBuilder()
  .setName('warnings')
  .setDescription('View a member’s warning history.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
  .addUserOption((option) => option.setName('user').setDescription('Member whose warnings to view.').setRequired(true));

export async function execute(interaction) {
  if (!await requireModerationContext(interaction, PermissionFlagsBits.ModerateMembers)) return;
  const user = interaction.options.getUser('user', true);
  const warnings = await getWarnings(interaction.guildId, user.id);
  const description = warnings.length
    ? warnings.slice(-10).reverse().map((warning) =>
      `**#${warning.id}** — ${warning.reason}\nModerator: <@${warning.moderatorId}> • <t:${Math.floor(new Date(warning.createdAt).getTime() / 1000)}:R>`,
    ).join('\n\n')
    : 'This member has no recorded warnings.';

  await interaction.reply({
    embeds: [createEmbed({
      title: `AURORA | Warnings — ${user.tag}`,
      description,
      fields: [{ name: 'Total warnings', value: String(warnings.length), inline: true }],
      color: 0xFEE75C,
    })],
    ephemeral: true,
  });
}
