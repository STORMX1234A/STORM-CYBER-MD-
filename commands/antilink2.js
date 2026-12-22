import fs from 'node:fs'

function getFile(botNumber) {
  const number = String(botNumber || '').replace(/\D/g, '')
  return `./database/antilink2_${number}.json`
}

function load(file) {
  try {
    if (!fs.existsSync(file)) return {}
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return {}
  }
}

function save(file, data) {
  fs.mkdirSync('./database', { recursive: true })
  fs.writeFileSync(file, JSON.stringify(data, null, 2))
}

export default {
  name: 'antilink2',
  aliases: ['antilinkv2', 'al2'],
  description: 'Enable or disable automatic group link moderation and check its status.',
  usage: '.antilink2 on | .antilink2 off | .antilink2 status',

  groupOnly: true,

  execute: async (sock, m, args) => {
    const authorised =
      m.isSenderAdmin ||
      m.isOwner ||
      m.isSubBotOwner ||
      m.isDevOwner

    if (!authorised) {
      return m.reply('⛔ ᴏɴʟʏ ɢʀᴏᴜᴘ ᴀᴅᴍɪɴs ᴀɴᴅ ᴛʜᴇ ɢʀᴏᴜᴘ ᴏᴡɴᴇʀ ᴄᴀɴ ᴄᴏɴᴛʀᴏʟ ᴀɴᴛɪʟɪɴᴋ2.')
    }

    const botNumber = m.botNumber
    if (!botNumber) {
      return m.reply('❌ ᴄᴏᴜʟᴅ ɴᴏᴛ ɪᴅᴇɴᴛɪғʏ ᴛʜɪs ᴄᴏɴɴᴇᴄᴛᴇᴅ ʙᴏᴛ.')
    }

    const file = getFile(botNumber)
    const db = load(file)
    const action = String(args[0] || '').toLowerCase()
    const chat = m.chat

    if (action === 'on') {
      db[chat] = { enabled: true }
      save(file, db)

      return m.reply(
        '✅ ᴀɴᴛɪʟɪɴᴋ2 ᴀᴄᴛɪᴠᴀᴛᴇᴅ\n\n' +
        '• ғɪʀsᴛ ᴏғғᴇɴᴄᴇ: ᴅᴇʟᴇᴛᴇ + ᴡᴀʀɴɪɴɢ\n' +
        '• sᴇᴄᴏɴᴅ ᴏғғᴇɴᴄᴇ: ᴅᴇʟᴇᴛᴇ + sᴇʀɪᴏᴜs ᴡᴀʀɴɪɴɢ\n' +
        '• ᴛʜɪʀᴅ ᴏғғᴇɴᴄᴇ: ᴅᴇʟᴇᴛᴇ + ᴋɪᴄᴋ\n' +
        '• ʀᴀᴘɪᴅ ғʟᴏᴏᴅ: ᴅᴇʟᴇᴛᴇ ᴄᴏʟʟᴇᴄᴛᴇᴅ ʟɪɴᴋs, ᴛʜᴇɴ ᴋɪᴄᴋ\n\n' +
        '> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x'
      )
    }

    if (action === 'off') {
      db[chat] = { enabled: false }
      save(file, db)

      return m.reply(
        '❌ ᴀɴᴛɪʟɪɴᴋ2 ᴅɪsᴀʙʟᴇᴅ ғᴏʀ ᴛʜɪs ɢʀᴏᴜᴘ.\n\n' +
        '> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x'
      )
    }

    if (action === 'status') {
      const enabled = Boolean(db[chat]?.enabled)

      return m.reply(
        `🔗 ᴀɴᴛɪʟɪɴᴋ2 sᴛᴀᴛᴜs: ${enabled ? 'ᴏɴ ✅' : 'ᴏғғ ❌'}`
      )
    }

    return m.reply(
      'ᴀɴᴛɪʟɪɴᴋ2 ᴄᴏᴍᴍᴀɴᴅs\n\n' +
      '.antilink2 on\n' +
      '.antilink2 off\n' +
      '.antilink2 status'
    )
  }
}
