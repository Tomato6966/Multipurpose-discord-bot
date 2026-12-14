import { randomUUID } from 'node:crypto';
import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createScheduledAnnouncement, listScheduledAnnouncements, cancelScheduledAnnouncement } from '../../database/scheduledAnnouncements.js';
import { scheduleAnnouncement, cancelAnnouncementTimer } from '../../utils/scheduledAnnouncements.js';

export const data = new SlashCommandBuilder()
  .setName('scheduleannounce')
  .setDescription('Schedule and manage future server announcements.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((sub) => sub.setName('create').setDescription('Schedule an announcement.')
    .addChannelOption((option) => option.setName('channel').setDescription('Announcement channel.').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement).setRequired(true))
    .addStringOption((option) => option.setName('in').setDescription('When: 10m, 2h, 1d (max 30 days).').setRequired(true).setMaxLength(12))
    .addStringOption((option) => option.setName('message').setDescription('Announcement text.').setMinLength(1).setMaxLength(4000).setRequired(true))
    .addStringOption((option) => option.setName('title').setDescription('Optional title.').setMaxLength(256))
    .addBooleanOption((option) => option.setName('everyone').setDescription('Mention @everyone when published.')))
  .addSubcommand((sub) => sub.setName('list').setDescription('List scheduled announcements.'))
  .addSubcommand((sub) => sub.setName('cancel').setDescription('Cancel a scheduled announcement.')
    .addStringOption((option) => option.setName('id').setDescription('Announcement ID.').setMinLength(8).setMaxLength(8).setRequired(true)));

function parseDuration(value) {
  const match = /^(\d+)(m|h|d)$/i.exec(value.trim());
  if (!match) return null;
  const duration = Number(match[1]) * { m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2].toLowerCase()];
  return Number.isSafeInteger(duration) && duration >= 60_000 && duration <= 30 * 86_400_000 ? duration : null;
}

export async function execute(interaction, client) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Scheduled announcements can only be managed inside a server.', ephemeral: true });
    return;
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ content: 'You need Manage Server permission.', ephemeral: true });
    return;
  }
  const action = interaction.options.getSubcommand();
  if (action === 'create') {
    const duration = parseDuration(interaction.options.getString('in', true));
    if (!duration) {
      await interaction.reply({ content: 'Use a duration from 1 minute to 30 days, such as **10m**, **2h**, or **3d**.', ephemeral: true });
      return;
    }
    const channel = interaction.options.getChannel('channel', true);
    const everyone = interaction.options.getBoolean('everyone') ?? false;
    const permissions = channel.permissionsFor(interaction.guild.members.me);
    if (!permissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
      await interaction.reply({ content: 'I need View Channel, Send Messages, and Embed Links in that channel.', ephemeral: true });
      return;
    }
    if (everyone && (!interaction.memberPermissions.has(PermissionFlagsBits.MentionEveryone) || !permissions.has(PermissionFlagsBits.MentionEveryone))) {
      await interaction.reply({ content: 'Both you and I need Mention Everyone permission to schedule an @everyone announcement.', ephemeral: true });
      return;
    }
    const record = {
      id: randomUUID().replaceAll('-', '').slice(0, 8),
      guildId: interaction.guildId,
      channelId: channel.id,
      creatorId: interaction.user.id,
      title: interaction.options.getString('title')?.trim() || null,
      message: interaction.options.getString('message', true).trim(),
      everyone,
      scheduledAt: new Date(Date.now() + duration).toISOString(),
      createdAt: new Date().toISOString(),
      status: 'active',
    };
    await createScheduledAnnouncement(record);
    await scheduleAnnouncement(client, record);
    await interaction.reply({
      content: `Announcement scheduled for <t:\${Math.floor(new Date(record.scheduledAt).getTime() / 1000)}:F> in <#\${channel.id}>. ID: \`\${record.id}\`.`,
      ephemeral: true,
    });
    return;
  }
  if (action === 'list') {
    const records = await listScheduledAnnouncements(interaction.guildId);
    await interaction.reply({
      content: records.length
        ? records.slice(0, 15).map((item) => `• \`\${item.id}\` — <t:\${Math.floor(new Date(item.scheduledAt).getTime() / 1000)}:R> — <#\${item.channelId}> — \${item.title || item.message.slice(0, 70)}`).join('\\n')
        : 'There are no scheduled announcements.',
      ephemeral: true,
    });
    return;
  }
  const id = interaction.options.getString('id', true);
  const record = await cancelScheduledAnnouncement(id, interaction.guildId);
  if (!record) {
    await interaction.reply({ content: 'No active scheduled announcement with that ID was found in this server.', ephemeral: true });
    return;
  }
  cancelAnnouncementTimer(id);
  await interaction.reply({ content: `Scheduled announcement \`\${id}\` cancelled.`, ephemeral: true });
}
