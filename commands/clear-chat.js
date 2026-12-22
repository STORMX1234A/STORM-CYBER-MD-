import { clearAIHistory } from '../whatsapp/aiResponder.js'

export default {
  name: 'clear-chat',
  aliases: ['clearchat'],
  description: 'Clear your private AI conversation history',

  execute: async (sock, m, args, ctx) => {
    if (m.isGroup) {
      return m.reply('❌ ᴜsᴇ ᴛʜɪs ᴄᴏᴍᴍᴀɴᴅ ɪɴ ᴀ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛ.')
    }

    const botId = ctx?.botIdNum
    const chatId = m.chat

    if (!botId || !chatId) {
      return m.reply('❌ ᴄᴏᴜʟᴅ ɴᴏᴛ ɪᴅᴇɴᴛɪғʏ ᴛʜɪs ᴄᴏɴᴠᴇʀsᴀᴛɪᴏɴ.')
    }

    try {
      clearAIHistory(botId, chatId)
      return m.reply('✅ ʏᴏᴜʀ sᴀᴠᴇᴅ ᴀɪ ᴄᴏɴᴠᴇʀsᴀᴛɪᴏɴ ʜɪsᴛᴏʀʏ ʜᴀs ʙᴇᴇɴ ᴄʟᴇᴀʀᴇᴅ.')
    } catch (error) {
      console.log('[CLEAR CHAT]', error.message)
      return m.reply('❌ ᴄᴏᴜʟᴅ ɴᴏᴛ ᴄʟᴇᴀʀ ᴛʜᴇ ᴄᴏɴᴠᴇʀsᴀᴛɪᴏɴ ʜɪsᴛᴏʀʏ.')
    }
  }
}
