import {
  ActionRowBuilder,
  ChannelSelectMenuBuilder,
  ChannelType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import { getGuildSettings } from '../../database/guildSettings.js';
import { createEmbed } from '../../utils/embeds.js';

const channelSettings = [
  { key: 'welcomeChannelId', label: 'Welcome channel', placeholder: 'Select the welcome channel' },
  { key: 'modLogChannelId', label: 'Moderation log channel', placeholder: 'Select the moderation log channel' },
  { key: 'logChannelId', label: 'Server log channel', placeholder: 'Select the server log channel' },
];

export const data = new SlashCommandBuilder()
  .setName('setup')
  .setDescription('Open the AURORA server setup dashboard.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Use this command inside a server.', flags: MessageFlags.Ephemeral });
    return;
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ content: 'You need Manage Server permission to configure AURORA.', flags: MessageFlags.Ephemeral });
    return;
  }

  const settings = await getGuildSettings(interaction.guildId);
  const value = (id) => id ? `<#${id}>` : 'Not configured';

  const rows = channelSettings.map(({ key, placeholder }) =>
    new ActionRowBuilder().addComponents(
      new ChannelSelectMenuBuilder()
        .setCustomId(`aurora_setup:${key}`)
        .setPlaceholder(placeholder)
        .setChannelTypes(ChannelType.GuildText)
        .setMinValues(1)
        .setMaxValues(1),
    ),
  );

  await interaction.reply({
    embeds: [createEmbed({
      title: 'AURORA PRIME | Server Setup',
      description: 'Use the selectors below to assign the channels used by AURORA. Changes are saved immediately.',
      fields: channelSettings.map(({ key, label }) => ({
        name: label,
        value: value(settings[key]),
        inline: true,
      })),
      color: 0x5865F2,
    })],
    components: rows,
    flags: MessageFlags.Ephemeral,
  });
}
