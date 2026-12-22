import {
  cancelGroupLock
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

export default {
  name: 'unmute2',
  aliases: ['unmute5h', 'delayunmute'],
  groupOnly: true,
  adminOnly: true,
  botAdminNeeded: true,

  execute: async (sock, m) => {
    if (!m.isGroup) {
      return m.reply(`❌ ${toSC('group only')}`)
    }

    if (!m.isSenderAdmin && !m.isOwner && !m.isDevOwner) {
      return m.reply(`⛔ ${toSC('group admins only')}`)
    }

    if (!m.isBotAdmin) {
      return m.reply(`❌ ${toSC('make me a group admin first')}`)
    }

    const botId = m.botNumber || sock.user?.id?.split(':')[0]

    if (!botId) {
      return m.reply(`❌ ${toSC('could not identify bot account')}`)
    }

    try {
      const cancelled = await cancelGroupLock(
        sock,
        botId,
        m.chat
      )

      await sock.sendMessage(m.chat, {
        react: { text: '🔓', key: m.key }
      })

      return m.reply(
        cancelled
          ? `🔓 ${toSC('group lock cancelled')}\n\n${toSC('the timer has been stopped and the group is open again')}.\n\n> STORM CYBER MD`
          : `🔓 ${toSC('group is already unlocked')}.\n\n> STORM CYBER MD`
      )
    } catch (error) {
      console.error('[UNMUTE2] Error:', error)

      return m.reply(
        `❌ ${toSC('could not unlock group')}\n${error.message}`
      )
    }
  }
}
