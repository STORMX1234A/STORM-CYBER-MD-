import { sendAutoViewMenu } from '../whatsapp/autoview.js'

export default {
  name: 'autoview',
  aliases: ['autoviewstatus', 'viewstatus'],

  execute: async (sock, m, args, ctx) => {
    try {
      if (!ctx?.isSubBotOwner) {
        return sock.sendMessage(m.chat, {
          text: '🔒 ᴏɴʟʏ ᴛʜᴇ ʟɪɴᴋᴇᴅ sᴜʙʙᴏᴛ ᴀᴄᴄᴏᴜɴᴛ ᴄᴀɴ ᴜsᴇ ᴀᴜᴛᴏᴠɪᴇᴡ'
        }, { quoted: m })
      }

      return await sendAutoViewMenu(sock, m.chat, m)
    } catch (error) {
      console.error('[AUTOVIEW COMMAND]', error)
      return sock.sendMessage(m.chat, {
        text: '❌ ᴀᴜᴛᴏᴠɪᴇᴡ ᴍᴇɴᴜ ғᴀɪʟᴇᴅ ᴛᴏ ᴏᴘᴇɴ'
      }, { quoted: m })
    }
  }
}
