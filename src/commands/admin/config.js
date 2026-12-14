import {
  ChannelType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import { getGuildSettings, resetGuildSetting, updateGuildSetting } from '../../database/guildSettings.js';
import { createEmbed, errorEmbed, successEmbed, THEME } from '../../utils/embeds.js';

const settingChoices = [
  { name: 'Welcome channel', value: 'welcomeChannelId' },
  { name: 'Moderation log channel', value: 'modLogChannelId' },
  { name: 'Server log channel', value: 'logChannelId' },
];

export const data = new SlashCommandBuilder()
  .setName('config')
  .setDescription('View and configure AURORA settings for this server.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((subcommand) => subcommand.setName('view').setDescription('View the current server configuration.'))
  .addSubcommand((subcommand) => subcommand
    .setName('set')
    .setDescription('Set a channel for a server feature.')
    .addStringOption((option) => option.setName('setting').setDescription('Which setting to update.').setRequired(true).addChoices(...settingChoices))
    .addChannelOption((option) => option.setName('channel').setDescription('The text channel to assign.').addChannelTypes(ChannelType.GuildText).setRequired(true)))
  .addSubcommand((subcommand) => subcommand
    .setName('reset')
    .setDescription('Clear one configured channel.')
    .addStringOption((option) => option.setName('setting').setDescription('Which setting to clear.').setRequired(true).addChoices(...settingChoices)));

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ embeds: [errorEmbed('Run this command inside a server.')], flags: MessageFlags.Ephemeral });
    return;
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ embeds: [errorEmbed('Manage Server permission is required to change AURORA settings.')], flags: MessageFlags.Ephemeral });
    return;
  }

  const action = interaction.options.getSubcommand();
  const setting = interaction.options.getString('setting');
  const labels = Object.fromEntries(settingChoices.map(({ name, value }) => [value, name]));

  if (action === 'view') {
    const settings = await getGuildSettings(interaction.guildId);
    const channelValue = (id) => id ? `<#${id}>` : 'Not configured';
    await interaction.reply({
      embeds: [createEmbed({
        title: 'Server Configuration',
        description: `Current channel assignments for **${interaction.guild.name}**.`,
        fields: [
          ...settingChoices.map(({ name, value }) => ({ name, value: channelValue(settings[value]), inline: true })),
        ],
        color: THEME.brand,
      })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (action === 'set') {
    const channel = interaction.options.getChannel('channel', true);
    await updateGuildSetting(interaction.guildId, setting, channel.id);
    await interaction.reply({
      embeds: [successEmbed(`**${labels[setting]}** is now assigned to <#${channel.id}>.`, 'Configuration saved')],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await resetGuildSetting(interaction.guildId, setting);
  await interaction.reply({
    embeds: [successEmbed(`**${labels[setting]}** has been cleared.`, 'Configuration reset')],
    flags: MessageFlags.Ephemeral,
  });
}
