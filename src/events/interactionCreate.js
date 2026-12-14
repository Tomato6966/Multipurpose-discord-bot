import { Events, MessageFlags, PermissionFlagsBits } from 'discord.js';
import { updateGuildSetting } from '../database/guildSettings.js';
import { createEmbed } from '../utils/embeds.js';

const setupKeys = new Set(['welcomeChannelId', 'modLogChannelId', 'logChannelId']);
const setupLabels = {
  welcomeChannelId: 'Welcome channel',
  modLogChannelId: 'Moderation log channel',
  logChannelId: 'Server log channel',
};

export const name = Events.InteractionCreate;

export async function execute(interaction, client) {
  if (interaction.isChannelSelectMenu() && interaction.customId.startsWith('aurora_setup:')) {
    if (!interaction.inGuild() || !interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.reply({ content: 'You need Manage Server permission to use this setup dashboard.', flags: MessageFlags.Ephemeral });
      return;
    }

    const key = interaction.customId.slice('aurora_setup:'.length);
    if (!setupKeys.has(key)) {
      await interaction.reply({ content: 'This setup option is not valid.', flags: MessageFlags.Ephemeral });
      return;
    }

    const channelId = interaction.values[0];
    await updateGuildSetting(interaction.guildId, key, channelId);

    const currentEmbed = interaction.message.embeds[0];
    const fields = (currentEmbed?.fields ?? []).map((field) => {
      const matchingKey = Object.keys(setupLabels).find((item) => setupLabels[item] === field.name);
      return matchingKey === key
        ? { name: field.name, value: `<#${channelId}>`, inline: field.inline }
        : { name: field.name, value: field.value, inline: field.inline };
    });

    const embed = createEmbed({
      title: currentEmbed?.title ?? 'AURORA PRIME | Server Setup',
      description: currentEmbed?.description,
      fields,
      color: 0x5865F2,
    });
    await interaction.update({ embeds: [embed], components: interaction.message.components });
    await interaction.followUp({
      content: `${setupLabels[key]} saved as <#${channelId}>.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) {
    await interaction.reply({ content: 'This command is not available.', flags: MessageFlags.Ephemeral });
    return;
  }

  try {
    await command.execute(interaction, client);
  } catch (error) {
    console.error(`Command error [/${interaction.commandName}]:`, error);
    const payload = {
      content: 'An unexpected error occurred while running this command.',
      flags: MessageFlags.Ephemeral,
    };
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(payload).catch(console.error);
    } else {
      await interaction.reply(payload).catch(console.error);
    }
  }
}
