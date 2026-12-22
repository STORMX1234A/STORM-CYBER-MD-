import {
  getBotId,
  getAllSudo,
  saveSudo,
  getTarget,
  isBotOwner
} from '../lib/sudoStore.js'

export default {
  name: 'delsudo',
  aliases: ['remsudo', 'rmsudo', 'removesudo'],

  execute: async (sock, m, args, ctx) => {
    try {
      if (!isBotOwner(sock, m)) {
        return await sock.sendMessage(m.chat, {
          text: 'ǫᴜᴀɴᴛᴜᴍ ᴄʟᴇᴀʀᴀɴᴄᴇ ʀᴇǫᴜɪʀᴇᴅ'
        }, { quoted: m })
      }

      const botId = getBotId(sock)
      const target = getTarget(m, args)

      if (!target || target.length < 10) {
        return await sock.sendMessage(m.chat, {
          text: 'ᴜsᴀɢᴇ:\n.delsudo 2567xxxxxxx\nᴏʀ ᴛᴀɢ/ʀᴇᴘʟʏ ᴛᴏ ᴀ ᴜsᴇʀ'
        }, { quoted: m })
      }

      const list = getAllSudo(botId)

      if (!list.includes(target)) {
        return await sock.sendMessage(m.chat, {
          text: `@${target} ɴᴏᴛ ғᴏᴜɴᴅ ɪɴ ᴛʜᴇ sᴜᴅᴏ ʟɪsᴛ`,
          mentions: [`${target}@s.whatsapp.net`]
        }, { quoted: m })
      }

      const updated = list.filter(number => number !== target)
      saveSudo(botId, updated)

      return await sock.sendMessage(m.chat, {
        text: `sᴜᴅᴏ ʀᴇᴍᴏᴠᴇᴅ ❌\n\n@${target} ɪs ɴᴏ ʟᴏɴɢᴇʀ sᴜᴅᴏ`,
        mentions: [`${target}@s.whatsapp.net`]
      }, { quoted: m })

    } catch (error) {
      console.error('DELSUDO ERROR:', error)
      await sock.sendMessage(m.chat, {
        text: `Delete Sudo error: ${error.message}`
      }, { quoted: m })
    }
  }
}
