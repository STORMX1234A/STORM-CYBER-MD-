import fs from 'fs'
import { clearConfigCache } from '../lib/context.js'

export default {
  name: 'setprefix',
  aliases: ['prefix', 'setpref'],
  description: 'Change the shared command prefix for this bot',

  async execute(sock, m, args) {
    try {
      if (!m.isDevOwner) {
        return await sock.sendMessage(m.chat, {
          text: '⛔ Only the bot owner can change the command prefix.'
        })
      }

      const botId = String(
        m.botIdNum || sock.user?.id?.split(':')[0]?.split('@')[0] || ''
      ).replace(/\D/g, '')

      if (!botId) {
        return await sock.sendMessage(m.chat, {
          text: 'Could not identify this bot account.'
        })
      }

      const databaseDir = './database'
      const prefFile = `${databaseDir}/prefix_${botId}.json`
      const current = typeof m.prefix === 'string' ? m.prefix : '.'
      const newPref = String(args?.[0] ?? '').trim()

      if (!newPref) {
        return await sock.sendMessage(m.chat, {
          text:
            `sᴛᴏʀᴍ ᴘʀᴇғɪx sᴇᴛᴛɪɴɢs\n\n` +
            `Current: ${current || 'none'}\n\n` +
            `Usage: ${current || '.'}setprefix !\n` +
            `Example: ${current || '.'}setprefix #\n` +
            `Disable: ${current || '.'}setprefix none\n\n` +
            `This applies to everyone using this bot.\n` +
            `> POWERED BY STORM X`
        })
      }

      const selectedPrefix =
        newPref.toLowerCase() === 'none' ? 'none' : newPref

      if (
        selectedPrefix !== 'none' &&
        (selectedPrefix.length > 2 || /\s/.test(selectedPrefix))
      ) {
        return await sock.sendMessage(m.chat, {
          text: 'Prefix must be 1 or 2 characters with no spaces.'
        })
      }

      fs.mkdirSync(databaseDir, { recursive: true })

      fs.writeFileSync(
        prefFile,
        JSON.stringify({ prefix: selectedPrefix }, null, 2)
      )

      clearConfigCache(prefFile)

      return await sock.sendMessage(m.chat, {
        text:
          `sᴛᴏʀᴍ ᴘʀᴇғɪx ᴄʜᴀɴɢᴇᴅ\n\n` +
          `Old: ${current || 'none'}\n` +
          `New: ${selectedPrefix}\n\n` +
          `This change applies to everyone using this bot.\n` +
          `> POWERED BY STORM X`
      })
    } catch (error) {
      console.error('[SETPREFIX ERROR]', error)

      try {
        await sock.sendMessage(m.chat, {
          text: 'Prefix update failed. Check the bot logs.'
        })
      } catch {}
    }
  }
}
