import {
  ChannelType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import { getGuildSettings, resetGuildSetting, updateGuildSetting } from '../../database/guildSettings.js';
import { createEmbed } from '../../utils/embeds.js';

const settingChoices = [
  { name: 'Welcome channel', value: 'welcomeChannelId' },
  { name: 'Moderation log channel', value: 'modLogChannelId' },
  { name: 'Server log channel', value: 'logChannelId' },
];

export const data = new SlashCommandBuilder()
  .setName('config')
  .setDescription('View and configure AURORA settings for this server.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((subcommand) =>
    subcommand.setName('view').setDescription('View the current server configuration.'),
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName('set')
      .setDescription('Set a channel for a server feature.')
      .addStringOption((option) =>
        option.setName('setting').setDescription('Which setting to update.').setRequired(true).addChoices(...settingChoices),
      )
      .addChannelOption((option) =>
        option.setName('channel').setDescription('The text channel to assign.').addChannelTypes(ChannelType.GuildText).setRequired(true),
      ),
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName('reset')
      .setDescription('Clear one configured channel.')
      .addStringOption((option) =>
        option.setName('setting').setDescription('Which setting to clear.').setRequired(true).addChoices(...settingChoices),
      ),
  );

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Use this command inside a server.', flags: MessageFlags.Ephemeral });
    return;
  }

  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ content: 'You need the Manage Server permission to change AURORA settings.', flags: MessageFlags.Ephemeral });
    return;
  }

  const action = interaction.options.getSubcommand();
  const setting = interaction.options.getString('setting');
  const labels = Object.fromEntries(settingChoices.map(({ name, value }) => [value, name]));

  if (action === 'view') {
    const settings = await getGuildSettings(interaction.guildId);
    const channelValue = (id) => id ? `<#${id}>` : 'Not configured';
    const embed = createEmbed({
      title: 'AURORA | Server Configuration',
      description: `Settings for **${interaction.guild.name}**.`,
      fields: [
        { name: 'Welcome channel', value: channelValue(settings.welcomeChannelId), inline: true },
        { name: 'Moderation log', value: channelValue(settings.modLogChannelId), inline: true },
        { name: 'Server log', value: channelValue(settings.logChannelId), inline: true },
      ],
    });
    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    return;
  }

  if (action === 'set') {
    const channel = interaction.options.getChannel('channel', true);
    await updateGuildSetting(interaction.guildId, setting, channel.id);
    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | Configuration Updated',
        description: `**${labels[setting]}** is now set to <#${channel.id}>.`,
      })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (action === 'reset') {
    await resetGuildSetting(interaction.guildId, setting);
    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | Configuration Reset',
        description: `**${labels[setting]}** has been cleared.`,
      })],
      flags: MessageFlags.Ephemeral,
    });
  }
}
