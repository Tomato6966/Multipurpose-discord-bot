import { Events, MessageFlags } from 'discord.js';
import { applyCooldown, getCooldownRemaining } from '../utils/cooldowns.js';

export const name = Events.InteractionCreate;

export async function execute(interaction, client) {
  if (!interaction.isChatInputCommand()) return;
  const command = client.commands.get(interaction.commandName);

  if (!command) {
    await interaction.reply({ content: 'This command is not available.', flags: MessageFlags.Ephemeral });
    return;
  }

  const cooldownSeconds = command.cooldown ?? 3;
  const remaining = getCooldownRemaining(command.data.name, interaction.user.id);
  if (remaining > 0) {
    await interaction.reply({
      content: `Please wait ${(remaining / 1000).toFixed(1)} more second(s) before using this command again.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  applyCooldown(command.data.name, interaction.user.id, cooldownSeconds);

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
