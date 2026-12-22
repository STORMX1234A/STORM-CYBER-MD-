'use strict'

function toSC(s) {
  const mp = {
    a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',
    h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',
    o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',
    v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'
  }
  return String(s).toLowerCase().split('').map(c => mp[c] || c).join('')
}

function normalizeNumber(value) {
  if (!value) return ''
  let str = String(value).trim()
  if (str.includes('@')) str = str.split('@')[0]
  return str.replace(/[^0-9]/g, '')
}

function getOwnerNumbers(ctx = {}, sock, m) {
  const values = [
    ctx.owner,
    ctx.ownerNumber,
    ctx.ownerNumbers,
    ctx.config?.owner,
    ctx.config?.ownerNumber,
    ctx.config?.ownerNumbers,
    ctx.config?.SUDO,
    ctx.config?.sudo,
    sock?.user?.id,
    m?.botNumber
  ]
  return values
    .flatMap(v => {
      if (Array.isArray(v)) return v
      if (typeof v === 'string' || typeof v === 'number') return [v]
      return []
    })
    .map(normalizeNumber)
    .filter(Boolean)
}

export default {
  name: 'restart',
  aliases: ['rst'],
  category: 'owner',
  desc: 'fake restart',
  usage: '.restart',

  execute: async (sock, m, args, ctx = {}) => {
    const chatId = m.chat || ctx.from || m.key?.remoteJid
    const quotedMsg = m.key ? m : undefined

    const reply = async text =>
      sock.sendMessage(chatId, { text }, { quoted: quotedMsg })

    const react = async emoji => {
      try {
        if (m.key) {
          await sock.sendMessage(chatId, {
            react: { text: emoji, key: m.key }
          })
        }
      } catch {}
    }

    const senderCandidates = [
      m.sender,
      ctx.sender,
      m.key?.participant,
      m.key?.participantAlt,
      m.senderAlt,
      m.participant
    ].filter(Boolean)

    const senderNumbers = senderCandidates.map(normalizeNumber).filter(Boolean)
    const ownerNumbers = getOwnerNumbers(ctx, sock, m)
    const isOwner = senderNumbers.some(n => ownerNumbers.includes(n))

    if (!isOwner) {
      await react('⛔')
      return reply(`⛔ ${toSC('owner only command, you are not allowed to use this')}\n\n> ${toSC('powered by storm x')}`)
    }

    await react('🔄')
    await reply(`🔄 ${toSC('restarting storm x')}...\n${toSC('please wait a moment')}\n\n> ${toSC('powered by storm x')}`)

    // fake delay, does NOT restart anything
    await new Promise(r => setTimeout(r, 2000))

    await react('✔️')
    return reply(`✔️ ${toSC('storm x restarted successfully')}\n${toSC('all systems are online')}\n\n> ${toSC('powered by storm x')}`)
  }
}
