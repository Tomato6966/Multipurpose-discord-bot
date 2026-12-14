import { SlashCommandBuilder } from 'discord.js';
import { setAfk } from '../../database/afk.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('afk')
  .setDescription('Set your AFK status in this server.')
  .addStringOption((option) => option.setName('reason').setDescription('Why you are away.').setMaxLength(180));

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'AFK status is available inside a server.', ephemeral: true });
    return;
  }
  const reason = interaction.options.getString('reason')?.trim() || 'Away';
  await setAfk(interaction.guildId, interaction.user.id, reason);
  await interaction.reply({
    embeds: [createEmbed({
      title: 'AURORA | AFK Enabled',
      description: `Your AFK status is now active.\n**Reason:** ${reason}\nIt will be cleared automatically when you send a message.`,
      color: 0xFEE75C,
    })],
    ephemeral: true,
  });
}
