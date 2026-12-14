import { SlashCommandBuilder } from 'discord.js';
import { createEmbed, THEME } from '../../utils/embeds.js';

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
  })).catch(() => ({ total: guild.memberCount, bots: null }));
  const humans = counts.bots === null ? null : counts.total - counts.bots;
  const embed = createEmbed({
    title: 'Member overview',
    description: `Live member breakdown for **${guild.name}**.`,
    color: THEME.brand,
    fields: [
      { name: 'Total members', value: `\`${counts.total.toLocaleString()}\``, inline: true },
      { name: 'Human members', value: humans === null ? 'Unavailable' : `\`${humans.toLocaleString()}\``, inline: true },
      { name: 'Bot accounts', value: counts.bots === null ? 'Unavailable' : `\`${counts.bots.toLocaleString()}\``, inline: true },
    ],
    footer: `AURORA PRIME • ${guild.name}`,
  });
  await interaction.reply({ embeds: [embed] });
}
