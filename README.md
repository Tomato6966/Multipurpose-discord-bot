# AURORA PRIME

AURORA PRIME is a modular, slash-command Discord bot built with Node.js and discord.js. It combines server administration, moderation, member onboarding, community tools, and persistent utilities.

## Stack and requirements

- Node.js 24.17 or newer
- discord.js 14
- ES modules
- dotenv for environment configuration
- JSON-backed persistence in the runtime `data/` directory

## Setup

1. Install Node.js 24.17 or newer.
2. Clone the repository and enter the project directory.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env` and configure the required values.
5. Invite the bot with the `bot` and `applications.commands` scopes. Grant only the permissions required by the modules you enable.
6. Register slash commands:

   ```bash
   npm run deploy
   ```

7. Start the bot:

   ```bash
   npm start
   ```

For development, set `DEV_GUILD_ID` to a test server ID before deploying. Guild commands update immediately. Leave it empty to deploy globally.

## Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `DISCORD_TOKEN` | Yes | Discord bot token |
| `CLIENT_ID` | Yes | Discord application/client ID |
| `DEV_GUILD_ID` | No | Deploy commands to one development server instead of globally |
| `OWNER_ID` | No | Bot owner ID for owner-only functionality |
| `EMBED_COLOR` | No | Default embed color as a hexadecimal value without `#` |

Never commit `.env`, bot tokens, or other credentials.

## Feature overview

### Moderation
Warnings and warning management, moderation cases, bans, unbans, kicks, timeouts, timeout removal, softbans, message purge, channel locking, slowmode, role management, nickname management, and moderator notes. Moderation statistics are available through `/modstats`.

### AutoMod and raid awareness
Configurable invite, spam, link, and mass-mention filters; allowlisted link domains; channel and role exclusions; and join-rate raid alerts. Raid detection alerts staff rather than automatically punishing members.

### Server setup and member lifecycle
A setup dashboard for configured channels and verification roles; button verification; autoroles; welcome and goodbye channels; customizable goodbye templates; and preview commands. Supported welcome/goodbye placeholders include `{user}`, `{username}`, `{server}`, `{memberCount}`, and `{userId}`.

### Tickets and community
Private support tickets with panel creation, claiming, participant management, renaming, closing, reopening, transcripts, listing, statistics, and deletion. Suggestions support voting and staff review. Polls support interactive voting and ending. Giveaways support entry buttons, winner selection, ending, and rerolls.

### Levels and utilities
Configurable message XP and cooldowns, level rewards, rank and leaderboard commands, AFK status, reminders, scheduled announcements, and temporary role assignments.

### Information and owner tools
Bot help and information, server/member/channel/role information, avatars, permissions, member counts, latency, configuration management, and owner statistics.

Use `/help` in Discord for the commands currently registered by the bot. Command availability also depends on the bot's permissions and the server's configuration.

## Project structure

- `src/commands/` — slash-command modules grouped by purpose
- `src/core/` — recursive command and event loaders
- `src/database/` — JSON-backed data access modules
- `src/events/` — Discord event handlers and interactive component routing
- `src/utils/` — shared embeds, permissions, rendering, and scheduled-task utilities
- `src/config.js` — environment validation and configuration
- `src/deploy-commands.js` — Discord slash-command deployment
- `src/index.js` — application entry point

Runtime JSON files are created under `data/` as features are used. Back up this directory before moving or redeploying the bot if the hosting platform does not provide persistent storage.

## Scripts

- `npm start` — start AURORA PRIME
- `npm run dev` — start with Node.js watch mode
- `npm run deploy` — register slash commands
- `npm run check` — run Node.js syntax checks across source files

## Attribution and license

This repository began as a fork of [Tomato6966/Multipurpose-discord-bot](https://github.com/Tomato6966/Multipurpose-discord-bot). The original MIT license and copyright notice are retained in `LICENSE`. AURORA PRIME is a substantial rebuild; original project attribution remains included in accordance with the license.
