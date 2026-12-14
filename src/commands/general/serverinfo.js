import { SlashCommandBuilder } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('serverinfo')
  .setDescription('View information and statistics about this server.');

export async function execute(interaction) {
  if (!interaction.inGuild()) return interaction.reply({ content: 'This command can only be used inside a server.', ephemeral: true });

  const guild = await interaction.guild.fetch();
  const owner = await guild.fetchOwner().catch(() => null);
  const channels = guild.channels.cache;
  const textChannels = channels.filter((channel) => channel.isTextBased() && !channel.isThread()).size;
  const voiceChannels = channels.filter((channel) => channel.isVoiceBased()).size;
  const roles = guild.roles.cache.size - 1;
  const emojis = guild.emojis.cache.size;
  const created = Math.floor(guild.createdTimestamp / 1000);

  const embed = createEmbed({
    title: `AURORA | ${guild.name}`,
    description: [
      owner ? `**Owner:** <@${owner.id}>` : null,
      `**Created:** <t:${created}:D> (<t:${created}:R>)`,
      `**Server ID:** ${guild.id}`,
    ].filter(Boolean).join('\n'),
    fields: [
      { name: 'Members', value: guild.memberCount.toLocaleString(), inline: true },
      { name: 'Roles', value: String(roles), inline: true },
      { name: 'Emojis', value: String(emojis), inline: true },
      { name: 'Text channels', value: String(textChannels), inline: true },
      { name: 'Voice channels', value: String(voiceChannels), inline: true },
      { name: 'Boosts', value: String(guild.premiumSubscriptionCount ?? 0), inline: true },
      { name: 'Verification', value: String(guild.verificationLevel), inline: true },
      { name: 'Boost level', value: String(guild.premiumTier), inline: true },
    ],
    color: 0x5865F2,
  });
  if (guild.iconURL()) embed.setThumbnail(guild.iconURL({ size: 256 }));
  if (guild.bannerURL()) embed.setImage(guild.bannerURL({ size: 1024 }));

  await interaction.reply({ embeds: [embed] });
}
