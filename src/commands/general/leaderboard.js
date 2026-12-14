import { SlashCommandBuilder } from 'discord.js';
import { getLevelLeaderboard } from '../../database/levels.js';
import { createEmbed, THEME } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('leaderboard')
  .setDescription('Show the server XP leaderboard.');

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Use this command inside a server.', ephemeral: true });
    return;
  }
  const entries = await getLevelLeaderboard(interaction.guildId, 10);
  const medals = ['🥇', '🥈', '🥉'];
  const description = entries.length
    ? entries.map((entry, index) => `${medals[index] ?? `**${String(index + 1).padStart(2, '0')}.**`} <@ ${entry.userId}> — **Level ${entry.level}** · ${entry.xp.toLocaleString()} XP`.replace('<@ ', '<@')).join('\n')
    : 'No XP has been earned yet. Start chatting to claim the first spot.';
  const embed = createEmbed({
    title: 'Server leaderboard',
    description,
    color: THEME.brand,
    footer: `AURORA PRIME • Top ${entries.length} members`,
  });
  await interaction.reply({ embeds: [embed] });
}
