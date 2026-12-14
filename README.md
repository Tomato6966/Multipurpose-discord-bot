# AURORA

AURORA is a clean, modular multipurpose Discord bot rebuild based on the legacy codebase in this repository.

## Stack

- Node.js 24.17+
- discord.js 14
- ES modules
- Slash commands only
- Environment-based configuration

## Setup

1. Install Node.js 24.17 or newer.
2. Clone this repository and enter the project directory.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env` and fill in `DISCORD_TOKEN` and `CLIENT_ID`.
5. Invite the bot with the `bot` and `applications.commands` scopes.
6. Register commands:

   ```bash
   npm run deploy
   ```

7. Start AURORA:

   ```bash
   npm start
   ```

For development, set `DEV_GUILD_ID` to a test server ID before deploying commands. Guild commands update immediately. Leave it empty to deploy globally.

## Current foundation

- Dynamic command and event loading
- Slash-command interaction routing
- Centralized environment validation
- Initial `/ping` and `/help` commands
- Safe mention defaults and centralized error handling

Feature modules will be added in separate stages. Do not put bot tokens or other secrets in source files.

## Attribution and license

This repository began as a fork of [Tomato6966/Multipurpose-discord-bot](https://github.com/Tomato6966/Multipurpose-discord-bot). The original MIT license and copyright notice are retained in `LICENSE`. AURORA is a substantial rebuild; original project attribution remains included in accordance with the license.
