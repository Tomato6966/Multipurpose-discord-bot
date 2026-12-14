import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { getGuildSettings, updateGuildSetting } from '../../database/guildSettings.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('automod')
  .setDescription('Configure AURORA automatic Discord invite filtering.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((subcommand) => subcommand.setName('status').setDescription('View the invite filter status.'))
  .addSubcommand((subcommand) => subcommand.setName('enable').setDescription('Enable automatic Discord invite filtering.'))
  .addSubcommand((subcommand) => subcommand.setName('disable').setDescription('Disable automatic Discord invite filtering.'));

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Use this command inside a server.', flags: MessageFlags.Ephemeral });
    return;
  }

  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ content: 'You need Manage Server permission to configure AutoMod.', flags: MessageFlags.Ephemeral });
    return;
  }

  const action = interaction.options.getSubcommand();

  if (action === 'status') {
    const settings = await getGuildSettings(interaction.guildId);
    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | AutoMod',
        description: `Discord invite filter: **${settings.inviteFilterEnabled ? 'Enabled' : 'Disabled'}**`,
        fields: [{ name: 'Detection', value: 'discord.gg and discord.com/invite links' }],
      })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const enabled = action === 'enable';
  await updateGuildSetting(interaction.guildId, 'inviteFilterEnabled', enabled);
  await interaction.reply({
    embeds: [createEmbed({
      title: `AURORA | AutoMod ${enabled ? 'Enabled' : 'Disabled'}`,
      description: enabled
        ? 'Discord invite links from regular members will be automatically removed.'
        : 'Discord invite filtering is now disabled.',
      color: enabled ? 0x57F287 : 0xFEE75C,
    })],
    flags: MessageFlags.Ephemeral,
  });
}
