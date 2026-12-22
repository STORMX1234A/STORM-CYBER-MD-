import fs from 'fs'
import path from 'path'

function toSmallCaps(t) {
  const m = {
    a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ғ',
    g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ', k:'ᴋ', l:'ʟ',
    m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ',
    s:'s', t:'ᴛ', u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x',
    y:'ʏ', z:'ᴢ'
  }
  return String(t).toLowerCase().split('').map(c => m[c] || c).join('')
}

export default {
  name: 'install',
  alias: ['addplugin', 'installplugin'],

  execute: async (sock, m, args) => {
    try {
      if (!m.isOwner && !m.isSubBotOwner) {
        return sock.sendMessage(m.chat, {
          text: `${toSmallCaps('owner only')}`
        }, { quoted: m })
      }

      const url = args[0] || m.quoted?.text || ''

      if (!url.startsWith('https://') && !url.startsWith('http://')) {
        return sock.sendMessage(m.chat, {
          text: `${toSmallCaps('usage')}: .install ${toSmallCaps('<url> [filename.js]')}`
        }, { quoted: m })
      }

      const name = args[1] || `plugin_${Date.now()}.js`

      if (
        path.basename(name) !== name ||
        !/^[a-zA-Z0-9_-]+\.js$/.test(name)
      ) {
        return sock.sendMessage(m.chat, {
          text: `${toSmallCaps('invalid filename. use letters, numbers, _ or - and end with .js.')}`
        }, { quoted: m })
      }

      const dir = path.resolve('commands')
      const destination = path.join(dir, name)

      fs.mkdirSync(dir, { recursive: true })

      if (fs.existsSync(destination)) {
        return sock.sendMessage(m.chat, {
          text: `${toSmallCaps('installation cancelled')}. ${name} ${toSmallCaps('already exists. choose a different filename.')}`
        }, { quoted: m })
      }

      await sock.sendMessage(m.chat, {
        react: { text: '📦', key: m.key }
      }).catch(() => {})

      const response = await fetch(url)

      if (!response.ok) {
        throw new Error(`Download failed: HTTP ${response.status}`)
      }

      const code = await response.text()

      if (!code.trim()) {
        throw new Error('The downloaded file is empty. Nothing was installed.')
      }

      if (code.length > 500000) {
        throw new Error('Plugin is too large. Maximum size is 500 KB.')
      }

      fs.writeFileSync(destination, code, { flag: 'wx' })

      await sock.sendMessage(m.chat, {
        text: `${toSmallCaps('installed')}\n\n${toSmallCaps('file')}: ${name}\n\n${toSmallCaps('size')}: ${code.length} ${toSmallCaps('characters')}\n\n${toSmallCaps('status')}: ${toSmallCaps('saved successfully')}`
      }, { quoted: m })

    } catch (error) {
      await sock.sendMessage(m.chat, {
        text: `${toSmallCaps('install failed')}: ${error.message}`
      }, { quoted: m }).catch(() => {})
    }
  }
}
