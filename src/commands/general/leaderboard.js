import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { config } from '../../config.js';
import { getLevelLeaderboard } from '../../database/levels.js';

export const data = new SlashCommandBuilder()
  .setName('leaderboard')
  .setDescription('Show the server XP leaderboard.');

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Use this command inside a server.', ephemeral: true });
    return;
  }
  const entries = await getLevelLeaderboard(interaction.guildId, 10);
  const description = entries.length
    ? entries.map((entry, index) => `**#${index + 1}** <@${entry.userId}> — Level **${entry.level}** · ${entry.xp.toLocaleString()} XP`).join('\n')
    : 'No XP has been earned yet.';

  const embed = new EmbedBuilder()
    .setColor(config.embedColor)
    .setTitle('AURORA | XP Leaderboard')
    .setDescription(description)
    .setTimestamp();
  await interaction.reply({ embeds: [embed] });
}
