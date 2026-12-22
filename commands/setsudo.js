import {
  getBotId,
  getAllSudo,
  saveSudo,
  getTarget,
  isBotOwner
} from '../lib/sudoStore.js'

export default {
  name: 'setsudo',
  aliases: ['sudo'],

  execute: async (sock, m, args = []) => {
    try {
      if (!isBotOwner(sock, m)) {
        return await sock.sendMessage(m.chat, {
          text: 'ǫᴜᴀɴᴛᴜᴍ ᴄʟᴇᴀʀᴀɴᴄᴇ ʀᴇǫᴜɪʀᴇᴅ'
        }, { quoted: m })
      }

      const botId = getBotId(sock)
      const action = String(args[0] || '').toLowerCase()
      const list = getAllSudo(botId)

      if (!action) {
        return await sock.sendMessage(m.chat, {
          text:
            `╭─❍ sᴜᴅᴏ ᴍᴀɴᴀɢᴇʀ ❍─\n` +
            `│ ᴛᴏᴛᴀʟ: ${list.length}\n` +
            `│\n` +
            `│ .setsudo add 2567...\n` +
            `│ .setsudo del 2567...\n` +
            `│ .setsudo clear\n` +
            `╰──────────────`
        }, { quoted: m })
      }

      if (action === 'add') {
        const target = getTarget(m, args, 1)

        if (!target || target.length < 10) {
          return await sock.sendMessage(m.chat, {
            text: 'ᴘʀᴏᴠɪᴅᴇ ᴀ ᴠᴀʟɪᴅ ᴘʜᴏɴᴇ ɴᴜᴍʙᴇʀ'
          }, { quoted: m })
        }

        if (list.includes(target)) {
          return await sock.sendMessage(m.chat, {
            text: `@${target} ɪs ᴀʟʀᴇᴀᴅʏ sᴜᴅᴏ`,
            mentions: [`${target}@s.whatsapp.net`]
          }, { quoted: m })
        }

        list.push(target)
        saveSudo(botId, list)

        return await sock.sendMessage(m.chat, {
          text: `ᴀᴅᴅᴇᴅ ✅ @${target}`,
          mentions: [`${target}@s.whatsapp.net`]
        }, { quoted: m })
      }

      if (['del', 'remove', 'rm'].includes(action)) {
        const target = getTarget(m, args, 1)

        if (!target) {
          return await sock.sendMessage(m.chat, {
            text: 'ᴘʀᴏᴠɪᴅᴇ ᴀ ᴘʜᴏɴᴇ ɴᴜᴍʙᴇʀ'
          }, { quoted: m })
        }

        if (!list.includes(target)) {
          return await sock.sendMessage(m.chat, {
            text: `@${target} ɴᴏᴛ ғᴏᴜɴᴅ`,
            mentions: [`${target}@s.whatsapp.net`]
          }, { quoted: m })
        }

        saveSudo(botId, list.filter(number => number !== target))

        return await sock.sendMessage(m.chat, {
          text: `ʀᴇᴍᴏᴠᴇᴅ ❌ @${target}`,
          mentions: [`${target}@s.whatsapp.net`]
        }, { quoted: m })
      }

      if (action === 'clear') {
        saveSudo(botId, [])

        return await sock.sendMessage(m.chat, {
          text: 'ᴛʜɪs ʙᴏᴛ sᴜᴅᴏ ʟɪsᴛ ᴄʟᴇᴀʀᴇᴅ ✅'
        }, { quoted: m })
      }

      return await sock.sendMessage(m.chat, {
        text: 'ɪɴᴠᴀʟɪᴅ ᴜsᴀɢᴇ. ᴜsᴇ .setsudo'
      }, { quoted: m })

    } catch (error) {
      console.error('SETSUDO ERROR:', error)
      await sock.sendMessage(m.chat, {
        text: `Set Sudo error: ${error.message}`
      }, { quoted: m })
    }
  }
}
