import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { config } from '../../config.js';

export const data = new SlashCommandBuilder()
  .setName('membercount')
  .setDescription('Show this server member count.');

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
    return;
  }

  const guild = await interaction.guild.fetch();
  const counts = await guild.members.fetch({ withPresences: false }).then((members) => ({
    total: members.size,
    bots: members.filter((member) => member.user.bot).size,
  })).catch(() => ({
    total: guild.memberCount,
    bots: null,
  }));

  const embed = new EmbedBuilder()
    .setColor(config.embedColor)
    .setTitle('AURORA | Member Statistics')
    .addFields(
      { name: 'Total members', value: counts.total.toLocaleString(), inline: true },
      { name: 'Humans', value: (counts.total - (counts.bots ?? 0)).toLocaleString(), inline: true },
      { name: 'Bots', value: counts.bots === null ? 'Unavailable' : counts.bots.toLocaleString(), inline: true },
    )
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
