import {
  getAISettings,
  saveAISettings
} from '../whatsapp/aiResponder.js'

export default {
  name: 'autoreply',
  aliases: ['ar'],
  description: 'Control private chat autoreply',

  execute: async (sock, m, args, ctx) => {
    const botId = ctx?.botIdNum
    const owner =
      ctx?.isOwner ||
      ctx?.isSubBotOwner ||
      ctx?.isDevOwner ||
      ctx?.fromMe ||
      m?.key?.fromMe

    if (!owner) {
      return m.reply('❌ ᴏɴʟʏ ᴛʜᴇ ʙᴏᴛ ᴏᴡɴᴇʀ ᴄᴀɴ ᴄʜᴀɴɢᴇ ᴀᴜᴛᴏʀᴇᴘʟʏ sᴇᴛᴛɪɴɢs.')
    }

    if (!botId) return m.reply('❌ ʙᴏᴛ ɴᴜᴍʙᴇʀ ɴᴏᴛ ғᴏᴜɴᴅ.')

    const option = String(args[0] || '').toLowerCase()
    const settings = getAISettings(botId)

    if (['on', 'enable'].includes(option)) {
      settings.autoreplyPrivate = true
      saveAISettings(botId, settings)

      return m.reply(
        '✅ ᴘʀɪᴠᴀᴛᴇ ᴀᴜᴛᴏʀᴇᴘʟʏ ᴇɴᴀʙʟᴇᴅ\n\nɪ ᴡɪʟʟ ʀᴇᴘʟʏ ᴛᴏ ᴘʀɪᴠᴀᴛᴇ ᴍᴇssᴀɢᴇs ᴏɴʟʏ.'
      )
    }

    if (['off', 'disable'].includes(option)) {
      settings.autoreplyPrivate = false
      saveAISettings(botId, settings)

      return m.reply('❌ ᴘʀɪᴠᴀᴛᴇ ᴀᴜᴛᴏʀᴇᴘʟʏ ᴅɪsᴀʙʟᴇᴅ.')
    }

    return m.reply(
      `💬 ᴀᴜᴛᴏʀᴇᴘʟʏ sᴇᴛᴛɪɴɢs

sᴛᴀᴛᴜs: ${settings.autoreplyPrivate ? 'ᴏɴ ✅' : 'ᴏғғ ❌'}

.autoreply on
.autoreply off

ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛs ᴏɴʟʏ.`
    )
  }
}
