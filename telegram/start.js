import 'dotenv/config'
import { startTelegram } from './bot.js'

try {
  const bot = await startTelegram()

  if (!bot) {
    console.error('[Telegram] Startup stopped: TELEGRAM_TOKEN is missing.')
    process.exitCode = 1
  }
} catch (error) {
  console.error(
    '[Telegram] Startup failed:',
    error?.message || 'Unknown error'
  )
  process.exitCode = 1
}
