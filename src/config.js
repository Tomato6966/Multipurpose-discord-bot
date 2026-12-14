import 'dotenv/config';

const required = ['DISCORD_TOKEN', 'CLIENT_ID'];
const missing = required.filter((key) => !process.env[key]?.trim());

if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

export const config = Object.freeze({
  token: process.env.DISCORD_TOKEN.trim(),
  clientId: process.env.CLIENT_ID.trim(),
  devGuildId: process.env.DEV_GUILD_ID?.trim() || null,
  ownerId: process.env.OWNER_ID?.trim() || null,
  embedColor: Number.parseInt(process.env.EMBED_COLOR || '5865F2', 16),
});
