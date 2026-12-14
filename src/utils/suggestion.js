import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { config } from '../config.js';

export function renderSuggestion(suggestion) {
  const up = Object.values(suggestion.votes).filter((vote) => vote === 'up').length;
  const down = Object.values(suggestion.votes).filter((vote) => vote === 'down').length;
  const embed = new EmbedBuilder()
    .setColor(suggestion.status === 'Approved' ? 0x57F287 : suggestion.status === 'Rejected' ? 0xED4245 : config.embedColor)
    .setTitle(`AURORA | Suggestion #${suggestion.id}`)
    .setDescription(suggestion.content)
    .addFields(
      { name: 'Submitted by', value: `<@${suggestion.userId}>`, inline: true },
      { name: 'Status', value: suggestion.status, inline: true },
      { name: 'Community votes', value: `👍 ${up}  ·  👎 ${down}`, inline: true },
    )
    .setTimestamp(new Date(suggestion.createdAt));
  if (suggestion.reviewerId) embed.addFields({ name: 'Reviewed by', value: `<@${suggestion.reviewerId}>`, inline: true });
  return embed;
}

export function suggestionComponents(id, status = 'Pending') {
  if (status !== 'Pending') return [];
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`aurora_suggestion:up:${id}`).setLabel('Support').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId(`aurora_suggestion:down:${id}`).setLabel('Oppose').setStyle(ButtonStyle.Secondary),
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`aurora_suggestion:approve:${id}`).setLabel('Approve').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId(`aurora_suggestion:reject:${id}`).setLabel('Reject').setStyle(ButtonStyle.Danger),
    ),
  ];
}
