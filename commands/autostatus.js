import fs from 'fs'

function toSC(s) {
  const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' }
  return String(s).toLowerCase().split('').map(c => mp[c] || c).join('')
}

function getBotId(sock, m) {
  return String(m.botNumber || sock.user?.id || '')
    .split(':')[0]
    .split('@')[0]
    .replace(/\D/g, '')
}

function readSettings(file) {
  try {
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8'))
    }
  } catch (error) {
    console.error('[AUTOSTATUS] Read error:', error.message)
  }
  return { enabled: false }
}

export default {
  name: 'autostatus',
  aliases: ['autostatusview'],

  execute: async (sock, m, args) => {
    const react = async (emoji) => {
      try { await sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } }) } catch {}
    }
    try {
      if (!m.isOwner && !m.isSubBotOwner) {
        await react("❌")
        return sock.sendMessage(m.chat, {
          text: `🔐 ${toSC("owner only")}\n> ${toSC("powered by storm")} 𝐗`
        }, { quoted: m })
      }

      const botId = getBotId(sock, m)
      if (!botId) {
        await react("❌")
        return sock.sendMessage(m.chat, {
          text: toSC("unable to identify this bot")
        }, { quoted: m })
      }

      const file = `./database/autostatus_${botId}.json`
      const data = readSettings(file)
      const action = String(args[0] || '').toLowerCase()

      if (!action) {
        await react("👁️")
        return sock.sendMessage(m.chat, {
          text: `👁️ ${toSC("autostatus")}\n\n${toSC("status")}: ${data.enabled ? 'ON ✅' : 'OFF ❌'}\n${toSC("bot")}: ${botId}\n\n${toSC(".autostatus on")}\n${toSC(".autostatus off")}\n\n> ${toSC("storm cyber md")} 𝐗`
        }, { quoted: m })
      }

      if (!['on', 'off'].includes(action)) {
        await react("❓")
        return sock.sendMessage(m.chat, {
          text: `${toSC("use")} .autostatus on ${toSC("or")} .autostatus off`
        }, { quoted: m })
      }

      fs.mkdirSync('./database', { recursive: true })
      fs.writeFileSync(file, JSON.stringify({
        enabled: action === 'on'
      }, null, 2))

      await react("✅")
      return sock.sendMessage(m.chat, {
        text: `👁️ ${toSC("autostatus")} ${action.toUpperCase()} ${action === 'on' ? '✅' : '❌'}\n\n${toSC("bot")}: ${botId}\n\n> ${toSC("storm cyber md")} 𝐗`
      }, { quoted: m })

    } catch (error) {
      console.error('[AUTOSTATUS] Error:', error)
      await react("❌")
    }
  }
}
