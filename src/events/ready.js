import { Events } from 'discord.js';
import { restoreGiveaways } from '../utils/giveaway.js';
import { restoreReminders } from '../utils/reminders.js';
import { restoreTemporaryRoles } from '../utils/temporaryRoles.js';
import { restoreScheduledAnnouncements } from '../utils/scheduledAnnouncements.js';

export const name = Events.ClientReady;
export const once = true;

export async function execute(client) {
  console.log(`AURORA online as ${client.user.tag}`);
  console.log(`Serving ${client.guilds.cache.size} server(s).`);
  await restoreGiveaways(client);
  await restoreReminders(client);
  await restoreTemporaryRoles(client);
  await restoreScheduledAnnouncements(client);
}
