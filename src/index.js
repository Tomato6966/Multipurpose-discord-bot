import { Client, Collection, GatewayIntentBits } from 'discord.js';
import { config } from './config.js';
import { loadCommands } from './core/loadCommands.js';
import { loadEvents } from './core/loadEvents.js';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.MessageContent,
  ],
  allowedMentions: {
    parse: [],
    repliedUser: false,
  },
});

client.commands = new Collection();

await loadCommands(client);
await loadEvents(client);

await client.login(config.token);
