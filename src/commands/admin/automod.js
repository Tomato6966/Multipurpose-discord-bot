import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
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
  .addSubcommand((subcommand) => subcommand.setName('spam-disable').setDescription('Disable basic anti-spam protection.'))
  .addSubcommand((subcommand) => subcommand.setName('link-enable').setDescription('Block links except approved domains.'))
  .addSubcommand((subcommand) => subcommand.setName('link-disable').setDescription('Disable general link filtering.'))
  .addSubcommand((subcommand) => subcommand.setName('mention-enable').setDescription('Enable mass-mention protection.'))
  .addSubcommand((subcommand) => subcommand.setName('mention-disable').setDescription('Disable mass-mention protection.'))
  .addSubcommand((subcommand) => subcommand.setName('domain-add').setDescription('Allow a domain through the link filter.')
    .addStringOption((option) => option.setName('domain').setDescription('Domain, e.g. example.com').setRequired(true).setMaxLength(253)))
  .addSubcommand((subcommand) => subcommand.setName('domain-remove').setDescription('Remove an allowed domain.')
    .addStringOption((option) => option.setName('domain').setDescription('Domain to remove.').setRequired(true).setMaxLength(253)))
  .addSubcommand((subcommand) => subcommand.setName('domains').setDescription('List allowed link domains.'));
  .addSubcommand((subcommand) => subcommand.setName('spam-config').setDescription('Configure anti-spam sensitivity.')
    .addIntegerOption((option) => option.setName('messages').setDescription('Message count threshold (3–20).').setRequired(true).setMinValue(3).setMaxValue(20))
    .addIntegerOption((option) => option.setName('seconds').setDescription('Time window (2–30 seconds).').setRequired(true).setMinValue(2).setMaxValue(30)))
  .addSubcommand((subcommand) => subcommand.setName('mention-config').setDescription('Configure mass-mention threshold.')
    .addIntegerOption((option) => option.setName('limit').setDescription('Unique user mentions (2–20).').setRequired(true).setMinValue(2).setMaxValue(20)))
  .addSubcommand((subcommand) => subcommand.setName('exclude-channel-add').setDescription('Exclude a channel from all AutoMod filters.')
    .addChannelOption((option) => option.setName('channel').setDescription('Channel to exclude.').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement).setRequired(true)))
  .addSubcommand((subcommand) => subcommand.setName('exclude-channel-remove').setDescription('Remove a channel AutoMod exclusion.')
    .addChannelOption((option) => option.setName('channel').setDescription('Channel to include again.').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement).setRequired(true)))
  .addSubcommand((subcommand) => subcommand.setName('exclude-role-add').setDescription('Exclude a role from all AutoMod filters.')
    .addRoleOption((option) => option.setName('role').setDescription('Role to exclude.').setRequired(true)))
  .addSubcommand((subcommand) => subcommand.setName('exclude-role-remove').setDescription('Remove a role AutoMod exclusion.')
    .addRoleOption((option) => option.setName('role').setDescription('Role to include again.').setRequired(true)))
  .addSubcommand((subcommand) => subcommand.setName('exclusions').setDescription('List AutoMod channel and role exclusions.'))
  .addSubcommand((subcommand) => subcommand.setName('clear-exclusions').setDescription('Clear all AutoMod exclusions.'));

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
          { name: 'Link filter', value: settings.linkFilterEnabled ? 'Enabled' : 'Disabled', inline: true },
          { name: 'Mention protection', value: settings.mentionSpamEnabled ? 'Enabled' : 'Disabled', inline: true },
          { name: 'Allowed domains', value: String(settings.allowedLinkDomains.length) },
          { name: 'Spam threshold', value: `${settings.antiSpamThreshold} messages / ${settings.antiSpamWindowSeconds}s` },
          { name: 'Mention threshold', value: `${settings.mentionSpamLimit} unique users` },
          { name: 'Excluded channels', value: String(settings.autoModExcludedChannelIds.length), inline: true },
          { name: 'Excluded roles', value: String(settings.autoModExcludedRoleIds.length), inline: true },
        ],
      })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (action === 'spam-config') {
    const messages = interaction.options.getInteger('messages', true);
    const seconds = interaction.options.getInteger('seconds', true);
    await updateGuildSetting(interaction.guildId, 'antiSpamThreshold', messages);
    await updateGuildSetting(interaction.guildId, 'antiSpamWindowSeconds', seconds);
    await interaction.reply({ content: `Anti-spam threshold set to **${messages} messages within ${seconds} seconds**.`, flags: MessageFlags.Ephemeral });
    return;
  }
  if (action === 'mention-config') {
    const limit = interaction.options.getInteger('limit', true);
    await updateGuildSetting(interaction.guildId, 'mentionSpamLimit', limit);
    await interaction.reply({ content: `Mass-mention protection now triggers at **${limit} unique users** (or @everyone/@here).`, flags: MessageFlags.Ephemeral });
    return;
  }
  if (action.startsWith('exclude-channel-') || action.startsWith('exclude-role-')) {
    const isChannel = action.includes('channel');
    const key = isChannel ? 'autoModExcludedChannelIds' : 'autoModExcludedRoleIds';
    const selected = isChannel ? interaction.options.getChannel('channel', true) : interaction.options.getRole('role', true);
    const values = new Set(settings[key]);
    const adding = action.endsWith('-add');
    if (adding) values.add(selected.id); else values.delete(selected.id);
    await updateGuildSetting(interaction.guildId, key, [...values].slice(0, 100));
    await interaction.reply({ content: `${adding ? 'Added' : 'Removed'} ${isChannel ? `<#${selected.id}>` : `<@&${selected.id}>`} ${adding ? 'to' : 'from'} AutoMod exclusions.`, flags: MessageFlags.Ephemeral });
    return;
  }
  if (action === 'exclusions') {
    const channels = settings.autoModExcludedChannelIds.map((id) => `<#${id}>`).join(', ') || 'None';
    const roles = settings.autoModExcludedRoleIds.map((id) => `<@&${id}>`).join(', ') || 'None';
    await interaction.reply({ content: `**Excluded channels:** ${channels}\n**Excluded roles:** ${roles}`, flags: MessageFlags.Ephemeral });
    return;
  }
  if (action === 'clear-exclusions') {
    await updateGuildSetting(interaction.guildId, 'autoModExcludedChannelIds', []);
    await updateGuildSetting(interaction.guildId, 'autoModExcludedRoleIds', []);
    await interaction.reply({ content: 'All AutoMod channel and role exclusions have been cleared.', flags: MessageFlags.Ephemeral });
    return;
  }
  if (action === 'domains') {
    await interaction.reply({ content: settings.allowedLinkDomains.length ? settings.allowedLinkDomains.map((domain) => `• ${domain}`).join('\n') : 'No allowed domains configured.', flags: MessageFlags.Ephemeral });
    return;
  }
  if (action === 'domain-add' || action === 'domain-remove') {
    const raw = interaction.options.getString('domain', true).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
    const domain = raw.replace(/^www\./, '');
    if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) {
      await interaction.reply({ content: 'Enter a valid domain, such as **example.com**.', flags: MessageFlags.Ephemeral });
      return;
    }
    const domains = new Set(settings.allowedLinkDomains);
    if (action === 'domain-add') domains.add(domain);
    else domains.delete(domain);
    await updateGuildSetting(interaction.guildId, 'allowedLinkDomains', [...domains].slice(0, 100));
    await interaction.reply({ content: action === 'domain-add' ? `Allowed **${domain}**.` : `Removed **${domain}** from the allowlist.`, flags: MessageFlags.Ephemeral });
    return;
  }

  const mapping = {
    'spam-enable': ['antiSpamEnabled', true, 'Anti-spam'],
    'spam-disable': ['antiSpamEnabled', false, 'Anti-spam'],
    enable: ['inviteFilterEnabled', true, 'Discord invite filter'],
    disable: ['inviteFilterEnabled', false, 'Discord invite filter'],
    'link-enable': ['linkFilterEnabled', true, 'General link filter'],
    'link-disable': ['linkFilterEnabled', false, 'General link filter'],
    'mention-enable': ['mentionSpamEnabled', true, 'Mass-mention protection'],
    'mention-disable': ['mentionSpamEnabled', false, 'Mass-mention protection'],
  };
  const [key, enabled, feature] = mapping[action];
  await updateGuildSetting(interaction.guildId, key, enabled);
  await interaction.reply({
    embeds: [createEmbed({
      title: `AURORA | ${feature} ${enabled ? 'Enabled' : 'Disabled'}`,
      description: enabled
        ? (action.startsWith('spam-') ? 'Five messages within five seconds trigger removal of the latest message. Alerts are rate-limited.' : action === 'enable' ? 'Discord invite links from regular members will be automatically removed.' : action === 'link-enable' ? 'Messages containing URLs are removed unless their domains are allowlisted.' : action === 'mention-enable' ? 'Messages mentioning five or more unique members, or using @everyone/@here, are removed.' : `${feature} is now enabled.`)
        : `${feature} is now disabled.`,
      color: enabled ? 0x57F287 : 0xFEE75C,
    })],
    flags: MessageFlags.Ephemeral,
  });
}
