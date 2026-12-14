import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { config } from '../../config.js';
import { getLevelProfile, getLevelLeaderboard } from '../../database/levels.js';

export const data = new SlashCommandBuilder()
  .setName('rank')
  .setDescription('View your or another member level card.')
  .addUserOption((option) => option.setName('user').setDescription('Member to check.'));

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Use this command inside a server.', ephemeral: true });
    return;
  }
  const user = interaction.options.getUser('user') ?? interaction.user;
  const profile = await getLevelProfile(interaction.guildId, user.id);
  const board = await getLevelLeaderboard(interaction.guildId, 1000);
  const position = board.findIndex((entry) => entry.userId === user.id) + 1;
  const progress = Math.floor(profile.currentXp / profile.requiredXp * 100);
  const filled = Math.round(progress / 10);
  const bar = '▰'.repeat(filled) + '▱'.repeat(10 - filled);

  const embed = new EmbedBuilder()
    .setColor(config.embedColor)
    .setTitle(`AURORA | ${user.username}'s Rank`)
    .setThumbnail(user.displayAvatarURL({ size: 256 }))
    .addFields(
      { name: 'Level', value: String(profile.level), inline: true },
      { name: 'Server rank', value: position ? `#${position}` : 'Unranked', inline: true },
      { name: 'Messages', value: profile.messages.toLocaleString(), inline: true },
      { name: 'XP progress', value: `${bar} ${progress}%\n${profile.currentXp} / ${profile.requiredXp} XP` },
    )
    .setTimestamp();
  await interaction.reply({ embeds: [embed] });
}
