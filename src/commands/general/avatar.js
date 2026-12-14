import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { config } from '../../config.js';

export const data = new SlashCommandBuilder()
  .setName('avatar')
  .setDescription('View a user avatar in full size.')
  .addUserOption((option) => option.setName('user').setDescription('The user whose avatar you want to view.'));

export async function execute(interaction) {
  const user = interaction.options.getUser('user') ?? interaction.user;
  const avatar = user.displayAvatarURL({ size: 4096 });

  const embed = new EmbedBuilder()
    .setColor(config.embedColor)
    .setTitle(`AURORA | ${user.username}'s Avatar`)
    .setImage(avatar)
    .setDescription(`[Open full-size avatar](<${avatar}>)`)
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
