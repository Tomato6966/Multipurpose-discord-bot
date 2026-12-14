import { ChannelType, SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('channelinfo')
  .setDescription('View details about a server channel.')
  .addChannelOption((option) => option.setName('channel').setDescription('Channel to inspect.'));

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'This command can only be used inside a server.', ephemeral: true });
    return;
  }

  const channel = interaction.options.getChannel('channel') ?? interaction.channel;
  const typeNames = {
    [ChannelType.GuildText]: 'Text',
    [ChannelType.GuildVoice]: 'Voice',
    [ChannelType.GuildAnnouncement]: 'Announcement',
    [ChannelType.GuildCategory]: 'Category',
    [ChannelType.GuildForum]: 'Forum',
    [ChannelType.GuildStageVoice]: 'Stage',
    [ChannelType.PublicThread]: 'Public thread',
    [ChannelType.PrivateThread]: 'Private thread',
    [ChannelType.AnnouncementThread]: 'Announcement thread',
  };
  const fields = [
    { name: 'Channel ID', value: channel.id, inline: true },
    { name: 'Type', value: typeNames[channel.type] ?? 'Other', inline: true },
    { name: 'Created', value: `<t:${Math.floor(channel.createdTimestamp / 1000)}:D>`, inline: true },
    { name: 'Category', value: channel.parent ? channel.parent.name : 'None', inline: true },
  ];

  if ('topic' in channel && channel.topic) fields.push({ name: 'Topic', value: channel.topic.slice(0, 1024) });
  if ('nsfw' in channel) fields.push({ name: 'Age restricted', value: channel.nsfw ? 'Yes' : 'No', inline: true });
  if ('rateLimitPerUser' in channel) fields.push({ name: 'Slowmode', value: channel.rateLimitPerUser ? `${channel.rateLimitPerUser}s` : 'Off', inline: true });
  if ('bitrate' in channel) fields.push({ name: 'Bitrate', value: `${Math.round(channel.bitrate / 1000)} kbps`, inline: true });
  if ('userLimit' in channel) fields.push({ name: 'User limit', value: channel.userLimit ? String(channel.userLimit) : 'Unlimited', inline: true });

  const embed = createEmbed({
    title: `AURORA | #${channel.name ?? 'channel'}`,
    description: channel.toString(),
    fields,
  });
  await interaction.reply({ embeds: [embed] });
}
