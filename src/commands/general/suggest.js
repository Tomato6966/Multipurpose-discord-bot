import { randomUUID } from 'node:crypto';
import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { getGuildSettings } from '../../database/guildSettings.js';
import { createSuggestion } from '../../database/suggestions.js';
import { renderSuggestion, suggestionComponents } from '../../utils/suggestion.js';

export const data = new SlashCommandBuilder()
  .setName('suggest')
  .setDescription('Submit a suggestion to the server team.')
  .addStringOption((option) => option.setName('idea').setDescription('Describe your suggestion.').setRequired(true).setMinLength(10).setMaxLength(1500));

export async function execute(interaction) {
  if (!interaction.inGuild()) {
    await interaction.reply({ content: 'Submit suggestions inside a server.', ephemeral: true });
    return;
  }
  const settings = await getGuildSettings(interaction.guildId);
  if (!settings.suggestionChannelId) {
    await interaction.reply({ content: 'Suggestions are not configured. Ask an administrator to select a suggestion channel in /setup.', ephemeral: true });
    return;
  }
  const channel = await interaction.guild.channels.fetch(settings.suggestionChannelId).catch(() => null);
  const botMember = interaction.guild.members.me ?? await interaction.guild.members.fetchMe();
  const permissions = channel?.permissionsFor(botMember);
  if (!channel?.isTextBased() || !permissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
    await interaction.reply({ content: 'The configured suggestion channel is unavailable or I lack permission to post there.', ephemeral: true });
    return;
  }

  await interaction.deferReply({ ephemeral: true });
  const suggestion = {
    id: randomUUID().replaceAll('-', '').slice(0, 10),
    guildId: interaction.guildId,
    channelId: channel.id,
    messageId: null,
    userId: interaction.user.id,
    content: interaction.options.getString('idea'),
    status: 'Pending',
    votes: {},
    createdAt: new Date().toISOString(),
  };
  const message = await channel.send({
    embeds: [renderSuggestion(suggestion)],
    components: suggestionComponents(suggestion.id),
    allowedMentions: { parse: [] },
  });
  suggestion.messageId = message.id;
  await createSuggestion(suggestion);
  await interaction.editReply({ content: `Your suggestion was submitted: ${message.url}` });
}
