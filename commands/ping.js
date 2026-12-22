'use strict'

// ============================================
// STORM CYBER MD - PING COMMAND
// DEVELOPED BY STORM X
// ============================================

function toSmallCaps(t) {
  const m = { a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ' }
  const scSet = new Set(Object.values(m))
  return String(t || '').split('').map(c => {
    if (scSet.has(c)) return c
    if (/[a-zA-Z]/.test(c)) return m[c.toLowerCase()] || c
    return c
  }).join('')
}

function formatUptime(ms) {
  const s = Math.floor(ms / 1000)
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const mi = Math.floor((s % 3600) / 60)
  const se = s % 60
  return `${d}d ${h}h ${mi}m ${se}s`
}

export default {
  name: 'ping',
  aliases: ['pi', 'p'],
  category: 'general',

  execute: async (sock, m, args, ctx = {}) => {
    const chatId = m.chat || m.key?.remoteJid
    const quoted = m.key ? m : undefined
    const start = Date.now()

    try {
      // react with balloon 🎈
      try {
        await sock.sendMessage(chatId, { react: { text: "🎈", key: m.key } })
      } catch {}

      const ping = Date.now() - start
      const uptime = formatUptime(process.uptime() * 1000)
      const ram = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1)
      const speed = ping < 500 ? 'super fast' : ping < 1000 ? 'fast' : ping < 2000 ? 'normal' : 'slow'

      const text =
        `⚡ ${toSmallCaps("ping test")}\n\n` +
        `◈⚡${toSmallCaps("ping")}: ${ping}ms\n` +
        `◈⚡ ${toSmallCaps("uptime")}: ${uptime}\n` +
        `◈⚡${toSmallCaps("ram")}: ${ram} MB\n` +
        `◈⚡ ${toSmallCaps("speed")}: ${toSmallCaps(speed)}\n\n` +
        `> sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ`

      await sock.sendMessage(chatId, { text }, { quoted })

    } catch (e) {
      console.log('[PING ERROR]', e?.message || e)
      try {
        await sock.sendMessage(chatId, { text: toSmallCaps("ping failed, try again.") }, { quoted })
      } catch {}
    }
  }
}
