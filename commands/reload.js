import { reloadCommands } from '../lib/loader.js'

export default {
  name: 'reload',
  aliases: ['rl', 'refresh'],

  execute: async (sock, m, args, ctx = {}) => {
    const chatId = m.chat || m.key?.remoteJid

    const reply = text =>
      sock.sendMessage(chatId, { text }, {
        quoted: m.key ? m : undefined
      })

    const allowed = Boolean(
      ctx.isOwner ||
      ctx.isDevOwner ||
      ctx.isSudo ||
      ctx.isSubBotOwner
    )

    if (!allowed) {
      return reply('⛔ This command is reserved for the bot owner.')
    }

    try {
      await reply('♻️ Reloading WhatsApp commands...')

      const loaded = await reloadCommands()

      return reply(
        `✅ COMMAND RELOAD COMPLETE\n\n` +
        `📦 Command files loaded: ${loaded}\n\n` +
        `The active command registry has been refreshed.`
      )
    } catch (error) {
      console.error('[RELOAD]', error.stack || error)

      return reply(
        `❌ Command reload failed:\n${String(error.message || error).slice(0, 200)}`
      )
    }
  }
}
