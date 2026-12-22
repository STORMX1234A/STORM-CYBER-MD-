import {
  activateGroupLock,
  parseLockDuration
} from '../whatsapp/grouplock.js'

function toSC(s) {
  const mp = {
    a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',
    h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',
    o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',
    v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'
  }

  return s.toLowerCase().split('').map(c => mp[c] || c).join('')
}

function formatDuration(ms) {
  const parts = []
  const days = Math.floor(ms / 86400000)
  ms %= 86400000
  const hours = Math.floor(ms / 3600000)
  ms %= 3600000
  const minutes = Math.floor(ms / 60000)
  ms %= 60000
  const seconds = Math.floor(ms / 1000)

  if (days) parts.push(`${days} ${toSC('days')}`)
  if (hours) parts.push(`${hours} ${toSC('hours')}`)
  if (minutes) parts.push(`${minutes} ${toSC('minutes')}`)
  if (seconds) parts.push(`${seconds} ${toSC('seconds')}`)

  return parts.join(' ')
}

export default {
  name: 'mute2',
  aliases: ['tempmute', 'mute5h'],
  groupOnly: true,
  adminOnly: true,
  botAdminNeeded: true,

  execute: async (sock, m, args) => {
    if (!m.isGroup) {
      return m.reply(`❌ ${toSC('group only')}`)
    }

    if (!m.isSenderAdmin && !m.isOwner && !m.isDevOwner) {
      return m.reply(`⛔ ${toSC('group admins only')}`)
    }

    if (!m.isBotAdmin) {
      return m.reply(`❌ ${toSC('make me a group admin first')}`)
    }

    let duration

    try {
      duration = parseLockDuration(args)
    } catch (error) {
      return m.reply(
        `❌ ${toSC(error.message)}\n\n` +
        `ᴇxᴀᴍᴘʟᴇ: .mute2 6 hour 5 sec`
      )
    }

    const botId = m.botNumber || sock.user?.id?.split(':')[0]

    if (!botId) {
      return m.reply(`❌ ${toSC('could not identify bot account')}`)
    }

    try {
      await activateGroupLock(
        sock,
        botId,
        m.chat,
        duration,
        m.sender
      )

      await sock.sendMessage(m.chat, {
        react: { text: '🔒', key: m.key }
      })

      return m.reply(
        `🔒 ${toSC('group lock activated')}\n\n` +
        `ᴅᴜʀᴀᴛɪᴏɴ: ${formatDuration(duration)}\n` +
        `ᴀᴄᴛɪᴏɴ: ${toSC('admin messages will be deleted')}\n` +
        `ᴇɴᴅ: ${toSC('group opens automatically')}\n\n` +
        `> STORM CYBER MD`
      )
    } catch (error) {
      console.error('[MUTE2] Error:', error)

      return m.reply(
        `❌ ${toSC('could not activate group lock')}\n` +
        `${error.message}`
      )
    }
  }
}
