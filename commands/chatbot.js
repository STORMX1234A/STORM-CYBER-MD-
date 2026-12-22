import {
  getAISettings,
  saveAISettings
} from '../whatsapp/aiResponder.js'

export default {
  name: 'chatbot',
  aliases: ['botchat', 'talk'],
  description: 'Control group chatbot',

  execute: async (sock, m, args, ctx) => {
    const botId = ctx?.botIdNum
    const owner =
      ctx?.isOwner ||
      ctx?.isSubBotOwner ||
      ctx?.isDevOwner ||
      ctx?.fromMe ||
      m?.key?.fromMe

    if (!owner) {
      return m.reply('❌ ᴏɴʟʏ ᴛʜᴇ ʙᴏᴛ ᴏᴡɴᴇʀ ᴄᴀɴ ᴄʜᴀɴɢᴇ ᴄʜᴀᴛʙᴏᴛ sᴇᴛᴛɪɴɢs.')
    }

    if (!botId) return m.reply('❌ ʙᴏᴛ ɴᴜᴍʙᴇʀ ɴᴏᴛ ғᴏᴜɴᴅ.')

    const option = String(args[0] || '').toLowerCase()
    const settings = getAISettings(botId)

    if (['on', 'enable', 'group'].includes(option)) {
      settings.chatbotGroup = true
      saveAISettings(botId, settings)

      return m.reply(
        '✅ ɢʀᴏᴜᴘ ᴄʜᴀᴛʙᴏᴛ ᴇɴᴀʙʟᴇᴅ\n\nɪ ᴡɪʟʟ ʀᴇᴘʟʏ ᴏɴʟʏ ᴡʜᴇɴ sᴏᴍᴇᴏɴᴇ ᴛᴀɢs ᴍᴇ ɪɴ ᴀ ɢʀᴏᴜᴘ.'
      )
    }

    if (['off', 'disable'].includes(option)) {
      settings.chatbotGroup = false
      saveAISettings(botId, settings)

      return m.reply('❌ ɢʀᴏᴜᴘ ᴄʜᴀᴛʙᴏᴛ ᴅɪsᴀʙʟᴇᴅ.')
    }

    if (option === 'private') {
      return m.reply(
        'ℹ️ ᴄʜᴀᴛʙᴏᴛ ɪs ғᴏʀ ᴛᴀɢɢᴇᴅ ɢʀᴏᴜᴘ ᴍᴇssᴀɢᴇs ᴏɴʟʏ.\nᴜsᴇ .ᴀᴜᴛᴏʀᴇᴘʟʏ ᴏɴ ғᴏʀ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛs.'
      )
    }

    return m.reply(
      `🤖 ᴄʜᴀᴛʙᴏᴛ sᴇᴛᴛɪɴɢs

sᴛᴀᴛᴜs: ${settings.chatbotGroup ? 'ᴏɴ ✅' : 'ᴏғғ ❌'}

.chatbot on
.chatbot off
.chatbot status`
    )
  }
}
