import fs from 'node:fs'
import path from 'node:path'

function botNumber(sock) {
  return String(sock.user?.id || sock.user?.jid || '')
    .split('@')[0].split(':')[0].replace(/\D/g, '')
}

function settingFile(id) {
  return path.resolve('./database', `autoreact_${id}.json`)
}

function readSetting(id) {
  try {
    return JSON.parse(fs.readFileSync(settingFile(id), 'utf8'))
  } catch {
    return { enabled: false }
  }
}

export default {
  name: 'autoreact',
  aliases: ['areact', 'autorea', 'reactauto'],
  execute: async (sock, m, args) => {
    try {
      const id = botNumber(sock)
      if (!id) {
        return await sock.sendMessage(m.chat, {
          text: 'Bot number unavailable.'
        }, { quoted: m })
      }

      const mode = String(args[0] || '').toLowerCase()
      const file = settingFile(id)
      const current = readSetting(id)

      if (mode === 'on' || mode === 'enable') {
        fs.mkdirSync('./database', { recursive: true })
        fs.writeFileSync(file, JSON.stringify({
          enabled: true,
          updated: Date.now()
        }, null, 2))
        return await sock.sendMessage(m.chat, {
          text: 'ᴀᴜᴛᴏʀᴇᴀᴄᴛ ᴇɴᴀʙʟᴇᴅ ✅'
        }, { quoted: m })
      }

      if (mode === 'off' || mode === 'disable') {
        fs.mkdirSync('./database', { recursive: true })
        fs.writeFileSync(file, JSON.stringify({
          enabled: false,
          updated: Date.now()
        }, null, 2))
        return await sock.sendMessage(m.chat, {
          text: 'ᴀᴜᴛᴏʀᴇᴀᴄᴛ ᴅɪsᴀʙʟᴇᴅ ❌'
        }, { quoted: m })
      }

      if (mode === 'status') {
        return await sock.sendMessage(m.chat, {
          text: `ᴀᴜᴛᴏʀᴇᴀᴄᴛ: ${current.enabled ? 'ᴏɴ ✅' : 'ᴏғғ ❌'}`
        }, { quoted: m })
      }

      return await sock.sendMessage(m.chat, {
        text: 'ᴜsᴀɢᴇ: .autoreact on / off / status'
      }, { quoted: m })
    } catch (error) {
      console.error('[AutoReact command]:', error)
      return await sock.sendMessage(m.chat, {
        text: 'ᴀᴜᴛᴏʀᴇᴀᴄᴛ ᴇʀʀᴏʀ: ' + error.message
      }, { quoted: m })
    }
  }
}
