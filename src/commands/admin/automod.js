import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { getGuildSettings, updateGuildSetting } from '../../database/guildSettings.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('automod')
  .setDescription('Configure AURORA automatic moderation filters.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((subcommand) => subcommand.setName('status').setDescription('View automatic moderation status.'))
  .addSubcommand((subcommand) => subcommand.setName('enable').setDescription('Enable Discord invite filtering.'))
  .addSubcommand((subcommand) => subcommand.setName('disable').setDescription('Disable Discord invite filtering.'))
  .addSubcommand((subcommand) => subcommand.setName('spam-enable').setDescription('Enable basic anti-spam protection.'))
  .addSubcommand((subcommand) => subcommand.setName('spam-disable').setDescription('Disable basic anti-spam protection.'));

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
  const settings = await getGuildSettings(interaction.guildId);
  if (action === 'status') {
    await interaction.reply({
      embeds: [createEmbed({
        title: 'AURORA | AutoMod Status',
        fields: [
          { name: 'Invite filter', value: settings.inviteFilterEnabled ? 'Enabled' : 'Disabled', inline: true },
          { name: 'Anti-spam', value: settings.antiSpamEnabled ? 'Enabled' : 'Disabled', inline: true },
          { name: 'Spam threshold', value: '5 messages within 5 seconds' },
        ],
      })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const spam = action.startsWith('spam-');
  const key = spam ? 'antiSpamEnabled' : 'inviteFilterEnabled';
  const enabled = action.endsWith('enable');
  await updateGuildSetting(interaction.guildId, key, enabled);
  const feature = spam ? 'Anti-spam' : 'Discord invite filter';
  await interaction.reply({
    embeds: [createEmbed({
      title: `AURORA | ${feature} ${enabled ? 'Enabled' : 'Disabled'}`,
      description: enabled
        ? (spam ? 'Five messages within five seconds trigger removal of the latest message. Alerts are rate-limited.' : 'Discord invite links from regular members will be automatically removed.')
        : `${feature} is now disabled.`,
      color: enabled ? 0x57F287 : 0xFEE75C,
    })],
    flags: MessageFlags.Ephemeral,
  });
}
