import { SlashCommandBuilder } from 'discord.js';
import { getLevelProfile, getLevelLeaderboard } from '../../database/levels.js';
import { createEmbed, THEME } from '../../utils/embeds.js';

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
  const progress = Math.min(100, Math.floor(profile.currentXp / profile.requiredXp * 100));
  const filled = Math.round(progress / 10);
  const bar = '▰'.repeat(filled) + '▱'.repeat(10 - filled);
  const embed = createEmbed({
    title: `${user.username} • Level profile`,
    description: `Your activity and progression in **${interaction.guild.name}**.`,
    thumbnail: user.displayAvatarURL({ size: 256 }),
    color: THEME.brand,
    fields: [
      { name: 'Level', value: `\`${profile.level}\``, inline: true },
      { name: 'Server position', value: `\`${position ? `#${position}` : '—'}\``, inline: true },
      { name: 'Messages', value: `\`${profile.messages.toLocaleString()}\``, inline: true },
      { name: `XP progress • ${progress}%`, value: `${bar}\n\`${profile.currentXp.toLocaleString()} / ${profile.requiredXp.toLocaleString()} XP\`` },
    ],
    footer: `AURORA PRIME • ${interaction.guild.name}`,
  });
  await interaction.reply({ embeds: [embed] });
}
