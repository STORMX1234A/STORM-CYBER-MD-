'use strict'

// ============================================
// STORM CYBER MD - UNMUTE COMMAND
// DEVELOPED BY STORM X
// ============================================

function smallCaps(text) {
  const letters = {
    a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ',
    f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ',
    k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ',
    p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ',
    u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ',
    z: 'ᴢ'
  }

  const scSet = new Set(Object.values(letters))

  return String(text).split('').map(char => {
    if (scSet.has(char)) return char // already in sc, dont change
    if (/[a-zA-Z]/.test(char)) return letters[char.toLowerCase()] || char
    return char
  }).join('')
}

export default {
  name: 'unmute',
  aliases: ['open', 'unlock'],
  category: 'group',

  execute: async (sock, m, args, ctx = {}) => {
    const chatId = m.chat || m.key?.remoteJid

    const reply = text =>
      sock.sendMessage(
        chatId,
        { text: smallCaps(text) },
        { quoted: m.key ? m : undefined }
      )

    const react = async emoji => {
      try {
        if (m.key) {
          await sock.sendMessage(chatId, {
            react: { text: emoji, key: m.key }
          })
        }
      } catch {}
    }

    if (!chatId || !chatId.endsWith('@g.us')) {
      await react('❌')
      return reply('❌ This command only works in groups.')
    }

    // ========================================
    // ACCESS CONTROL
    // ========================================

    const isOwner =
      ctx.isDevOwner === true ||
      ctx.isSubBotOwner === true ||
      ctx.isOwner === true

    const isAdmin = ctx.isSenderAdmin === true

    if (!isOwner && !isAdmin) {
      await react('❌')
      return reply(
        '⛔ Access denied!\n\nOnly group admins or the bot owner can unmute this group.'
      )
    }

    // ========================================
    // UNMUTE GROUP
    // ========================================

    try {
      await sock.groupSettingUpdate(
        chatId,
        'not_announcement'
      )

      await react('🔓')

      return reply(
        '🔓 GROUP UNMUTED SUCCESSFULLY\n\n' +
        'All group members can now send messages.'
      )
    } catch (error) {
      console.error('[UNMUTE COMMAND]', error.stack || error)

      await react('❌')

      return reply(
        '❌ COULD NOT UNMUTE THE GROUP\n\n' +
        'Check that the bot is a group admin and try again.'
      )
    }
  }
}
