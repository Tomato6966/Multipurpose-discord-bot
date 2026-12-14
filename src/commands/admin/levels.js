import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { getGuildSettings, updateGuildSetting } from '../../database/guildSettings.js';

export const data = new SlashCommandBuilder()
  .setName('levels')
  .setDescription('Configure the server leveling system.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((command) => command.setName('enable').setDescription('Enable XP and level-up announcements.'))
  .addSubcommand((command) => command.setName('disable').setDescription('Disable XP earning and announcements.'))
  .addSubcommand((command) => command.setName('status').setDescription('View the current leveling configuration.'));

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Use this command inside a server.', ephemeral: true });
    return;
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ content: 'You need Manage Server permission.', ephemeral: true });
    return;
  }

  const action = interaction.options.getSubcommand();
  if (action === 'status') {
    const settings = await getGuildSettings(interaction.guildId);
    await interaction.reply({ content: `Leveling is currently **${settings.levelsEnabled ? 'enabled' : 'disabled'}**.`, ephemeral: true });
    return;
  }

  const enabled = action === 'enable';
  await updateGuildSetting(interaction.guildId, 'levelsEnabled', enabled);
  await interaction.reply({ content: `The leveling system has been **${enabled ? 'enabled' : 'disabled'}**.`, ephemeral: true });
}
