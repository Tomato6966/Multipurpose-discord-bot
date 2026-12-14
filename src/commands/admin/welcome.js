import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { getGuildSettings, updateGuildSetting } from '../../database/guildSettings.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('welcome')
  .setDescription('Configure the server welcome message.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((subcommand) => subcommand.setName('set').setDescription('Set a custom welcome message.')
    .addStringOption((option) => option.setName('message').setDescription('Use {user}, {server}, and {memberCount} as placeholders.').setRequired(true).setMinLength(5).setMaxLength(1000)))
  .addSubcommand((subcommand) => subcommand.setName('reset').setDescription('Restore the default welcome message.'))
  .addSubcommand((subcommand) => subcommand.setName('status').setDescription('View the current welcome configuration.'));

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
  if (action === 'set') {
    const message = interaction.options.getString('message', true);
    await updateGuildSetting(interaction.guildId, 'welcomeMessage', message);
    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | Welcome Message Updated',
        description: message
          .replaceAll('{user}', interaction.user.toString())
          .replaceAll('{server}', interaction.guild.name)
          .replaceAll('{memberCount}', String(interaction.guild.memberCount)),
      })],
      ephemeral: true,
    });
    return;
  }

  if (action === 'reset') {
    await updateGuildSetting(interaction.guildId, 'welcomeMessage', null);
    await interaction.reply({ content: 'The default welcome message has been restored.', ephemeral: true });
    return;
  }

  const settings = await getGuildSettings(interaction.guildId);
  await interaction.reply({
    embeds: [createEmbed({
      title: 'AURORA | Welcome Configuration',
      description: `**Channel:** ${settings.welcomeChannelId ? `<#${settings.welcomeChannelId}>` : 'Not configured'}\n**Message:**\n${settings.welcomeMessage || 'Default welcome message'}`,
    })],
    ephemeral: true,
  });
}
