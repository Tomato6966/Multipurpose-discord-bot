import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const commandsPath = path.resolve(root, '../commands');

async function collectJavaScriptFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...await collectJavaScriptFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(fullPath);
    }
  }

  return files;
}

export async function loadCommandFiles() {
  const files = await collectJavaScriptFiles(commandsPath);
  const commands = [];

  for (const file of files) {
    const command = await import(pathToFileURL(file).href);

    if (!command.data || typeof command.execute !== 'function') {
      throw new TypeError(`Invalid command module: ${file}`);
    }

    commands.push(command);
  }

  return commands;
}

export async function loadCommands(client) {
  const commands = await loadCommandFiles();

  for (const command of commands) {
    const name = command.data.name;

    if (client.commands.has(name)) {
      throw new Error(`Duplicate slash command name: ${name}`);
    }

    client.commands.set(name, command);
  }

  console.log(`Loaded ${client.commands.size} slash command(s).`);
}
