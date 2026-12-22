import fs from 'fs';

function toSmallCaps(s) {
  const map = {
    a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ғ',
    g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ', k:'ᴋ', l:'ʟ',
    m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ',
    s:'s', t:'ᴛ', u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x',
    y:'ʏ', z:'ᴢ'
  }
  return String(s ?? '').toLowerCase().split('').map(c => map[c] || c).join('')
}

const sc = toSmallCaps

export default {
  name: "warnstatus",
  aliases: ["checkwarns"],
  execute: async (sock, m, args) => {
    if (!m.isGroup) return await sock.sendMessage(m.chat, {
      text: `❌ ${sc('GROUP ONLY')}`
    }, { quoted: m })

    let meta = await sock.groupMetadata(m.chat)
    let isAdmin = meta.participants.find(p => p.id === m.sender)?.admin

    if (!m.isOwner && !isAdmin) return await sock.sendMessage(m.chat, {
      text: `⛔ *${sc('QUANTUM CLEARANCE REQUIRED, ONLY ADMINS ARE ALLOWED TO USE THIS COMMAND')}*`
    }, { quoted: m })

    await sock.sendMessage(m.chat, { react: { text: "⚠️", key: m.key } })

    let botId = m.botNumber || sock.user.id.split(':')[0]
    let warnsFile = `./database/warns_${botId}.json`
    let wlFile = `./database/warnlimit_${botId}.json`
    let limit = 3

    try {
      if (fs.existsSync(wlFile)) {
        let l = JSON.parse(fs.readFileSync(wlFile))
        if (l[m.chat]?.limit) limit = l[m.chat].limit
      }
    } catch {}

    let warnsDb = {}
    try { if (fs.existsSync(warnsFile)) warnsDb = JSON.parse(fs.readFileSync(warnsFile)) } catch {}

    let groupWarns = warnsDb[m.chat] || {}
    let keys = Object.keys(groupWarns)

    if (keys.length === 0) {
      return await sock.sendMessage(m.chat, {
        text: `*${sc('0 PENDINGS ARE WAITING TO BE APPROVED')}*\n\n*${sc('NO WARNED USERS')}*\n\n> *${sc('POWERED BY STORM CYBER MD')}*`
      })
    }

    let txt = `*${keys.length} ${sc('WARNED USERS IN')} ${sc(meta.subject)}*\n\n`
    let mentions = []
    let i = 1
    for (let jid of keys) {
      let c = groupWarns[jid]?.count || 0
      mentions.push(jid)
      txt += `*${i}. @${jid.split('@')[0]} - ${c}/${limit} ${sc('WARNS')}*\n`
      i++
    }
    txt += `\n> *${sc('POWERED BY STORM CYBER MD')}*`
    await sock.sendMessage(m.chat, { text: txt, mentions })
  }
}
