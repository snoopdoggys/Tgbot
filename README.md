# Telegram Bot

A simple Telegram bot built with
[python-telegram-bot](https://python-telegram-bot.org/) v22+.

## Features

- `/start` command
- `/help` command
- Replies `Hello!` when a user sends `hi`
- Reads the bot token from an environment variable

## Setup

1. Create a bot with [BotFather](https://t.me/BotFather) and copy the bot token.
2. Create and activate a virtual environment:

   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```

3. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

4. Export your Telegram bot token:

   ```bash
   export TELEGRAM_BOT_TOKEN="your-bot-token"
   ```

## Run

Start the bot with polling:

```bash
python bot.py
```

Open Telegram, send `/start` or `/help`, or send `hi` to receive `Hello!`.
