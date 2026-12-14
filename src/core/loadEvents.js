import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const eventsPath = path.resolve(root, '../events');

export async function loadEvents(client) {
  const files = (await readdir(eventsPath))
    .filter((file) => file.endsWith('.js'))
    .sort();

  for (const file of files) {
    const event = await import(pathToFileURL(path.join(eventsPath, file)).href);

    if (!event.name || typeof event.execute !== 'function') {
      throw new TypeError(`Invalid event module: ${file}`);
    }

    const handler = (...args) => event.execute(...args, client);

    if (event.once) {
      client.once(event.name, handler);
    } else {
      client.on(event.name, handler);
    }
  }

  console.log(`Loaded ${files.length} event handler(s).`);
}
