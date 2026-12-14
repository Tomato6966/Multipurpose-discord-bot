import { SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('avatar')
  .setDescription('View a user avatar in full size.')
  .addUserOption((option) => option.setName('user').setDescription('The user whose avatar you want to view.'));

export async function execute(interaction) {
  const user = interaction.options.getUser('user') ?? interaction.user;
  const avatarUrl = user.displayAvatarURL({ size: 4096 });
  const embed = createEmbed({
    title: `${user.username} • Avatar`,
    description: `[Open full-size image](<${avatarUrl}>)`,
    image: avatarUrl,
    footer: 'AURORA PRIME • Avatar viewer',
  });
  await interaction.reply({ embeds: [embed] });
}
