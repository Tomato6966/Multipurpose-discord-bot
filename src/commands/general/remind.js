import { randomUUID } from 'node:crypto';
import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { createReminder, listReminders, cancelReminder } from '../../database/reminders.js';
import { cancelScheduledReminder, scheduleReminder } from '../../utils/reminders.js';

export const data = new SlashCommandBuilder()
  .setName('remind')
  .setDescription('Create and manage personal server reminders.')
  .addSubcommand((sub) => sub.setName('set').setDescription('Schedule a reminder.')
    .addStringOption((option) => option.setName('in').setDescription('When: 10m, 2h, 1d (max 7 days).').setRequired(true).setMaxLength(12))
    .addStringOption((option) => option.setName('message').setDescription('What should I remind you about?').setRequired(true).setMaxLength(500))
    .addChannelOption((option) => option.setName('channel').setDescription('Delivery channel (defaults to this channel).').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)))
  .addSubcommand((sub) => sub.setName('list').setDescription('View your active reminders.'))
  .addSubcommand((sub) => sub.setName('cancel').setDescription('Cancel one of your reminders.')
    .addStringOption((option) => option.setName('id').setDescription('Reminder ID.').setRequired(true).setMinLength(8).setMaxLength(8)));

function parseDuration(value) {
  const match = /^(\d+)(m|h|d)$/i.exec(value.trim());
  if (!match) return null;
  const amount = Number(match[1]);
  const multiplier = { m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2].toLowerCase()];
  const duration = amount * multiplier;
  return Number.isSafeInteger(duration) && duration >= 60_000 && duration <= 7 * 86_400_000 ? duration : null;
}

export async function execute(interaction, client) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Reminders can only be created inside a server.', ephemeral: true });
    return;
  }
  const action = interaction.options.getSubcommand();
  if (action === 'set') {
    const duration = parseDuration(interaction.options.getString('in', true));
    if (!duration) {
      await interaction.reply({ content: 'Use 1 minute to 7 days, for example **10m**, **2h**, or **1d**.', ephemeral: true });
      return;
    }
    const channel = interaction.options.getChannel('channel') ?? interaction.channel;
    const permissions = channel.permissionsFor(interaction.guild.members.me);
    if (!permissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages])) {
      await interaction.reply({ content: 'I need View Channel and Send Messages permissions in the delivery channel.', ephemeral: true });
      return;
    }
    const reminder = {
      id: randomUUID().replaceAll('-', '').slice(0, 8),
      guildId: interaction.guildId,
      channelId: channel.id,
      userId: interaction.user.id,
      message: interaction.options.getString('message', true).trim(),
      dueAt: new Date(Date.now() + duration).toISOString(),
      createdAt: new Date().toISOString(),
      status: 'active',
    };
    await createReminder(reminder);
    await scheduleReminder(client, reminder);
    await interaction.reply({
      content: `Reminder scheduled for <t:\${Math.floor(new Date(reminder.dueAt).getTime() / 1000)}:F> in <#\${channel.id}>. ID: \`\${reminder.id}\``,
      ephemeral: true,
    });
    return;
  }
  if (action === 'list') {
    const reminders = await listReminders(interaction.guildId, interaction.user.id);
    await interaction.reply({
      content: reminders.length
        ? reminders.slice(0, 15).map((item) => `• \`\${item.id}\` — <t:\${Math.floor(new Date(item.dueAt).getTime() / 1000)}:R> — \${item.message.replace(/\\s+/g, ' ').slice(0, 90)} — <#\${item.channelId}>`).join('\\n')
        : 'You have no active reminders in this server.',
      ephemeral: true,
    });
    return;
  }
  const id = interaction.options.getString('id', true);
  const reminder = await cancelReminder(id, interaction.guildId, interaction.user.id);
  if (!reminder) {
    await interaction.reply({ content: 'No active reminder with that ID belongs to you in this server.', ephemeral: true });
    return;
  }
  cancelScheduledReminder(id);
  await interaction.reply({ content: `Reminder \`\${id}\` cancelled.`, ephemeral: true });
}
