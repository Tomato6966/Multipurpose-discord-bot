import { REST, Routes } from 'discord.js';
import { config } from './config.js';
import { loadCommandFiles } from './core/loadCommands.js';

const commands = await loadCommandFiles();
const body = commands.map((command) => command.data.toJSON());

const rest = new REST({ version: '10' }).setToken(config.token);

if (config.devGuildId) {
  await rest.put(
    Routes.applicationGuildCommands(config.clientId, config.devGuildId),
    { body },
  );
  console.log(`Deployed ${body.length} guild command(s) to ${config.devGuildId}.`);
} else {
  await rest.put(Routes.applicationCommands(config.clientId), { body });
  console.log(`Deployed ${body.length} global command(s).`);
}
