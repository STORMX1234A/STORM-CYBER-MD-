import {
  getBotId,
  getAllSudo,
  isBotOwner
} from '../lib/sudoStore.js'

export default {
  name: 'listsudo',
  aliases: ['sudolist', 'allsudo', 'showsudo'],

  execute: async (sock, m) => {
    try {
      if (!isBotOwner(sock, m) && !m.isSubBot) {
        return await sock.sendMessage(m.chat, {
          text: 'ᴏᴡɴᴇʀ ᴏɴʟʏ 👑'
        }, { quoted: m })
      }

      const botId = getBotId(sock)
      const users = getAllSudo(botId)

      if (!users.length) {
        return await sock.sendMessage(m.chat, {
          text: '╭─❍ sᴛᴏʀᴍ x sᴜᴅᴏ ʟɪsᴛ ❍─\n│ ɴᴏ sᴜᴅᴏ ᴜsᴇʀs ғᴏᴜɴᴅ\n╰──────────────'
        }, { quoted: m })
      }

      let text = `╭─❍ sᴛᴏʀᴍ x sᴜᴅᴏ ʟɪsᴛ ❍─\n`
      text += `│ ᴛᴏᴛᴀʟ: ${users.length}\n│\n`

      users.forEach((number, index) => {
        text += `│ ${index + 1}. @${number}\n`
      })

      text += '╰──────────────\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x'

      return await sock.sendMessage(m.chat, {
        text,
        mentions: users.map(number => `${number}@s.whatsapp.net`)
      }, { quoted: m })

    } catch (error) {
      console.error('LISTSUDO ERROR:', error)
      await sock.sendMessage(m.chat, {
        text: `List Sudo error: ${error.message}`
      }, { quoted: m })
    }
  }
}
