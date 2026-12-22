import { downloadContentFromMessage } from '@whiskeysockets/baileys'

function toSmallCaps(t){
 const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
 return t.toLowerCase().split('').map(c=>m[c]||c).join('')
}

async function downloadImage(msg){
  if(!msg) return null
  const stream = await downloadContentFromMessage(msg, 'image')
  let buf = Buffer.from([])
  for await (const chunk of stream) buf = Buffer.concat([buf, chunk])
  return buf
}

export default {
  name: 'setppgroup',
  aliases: ['setgpp', 'setgrouppp'],
  description: 'Set group profile picture',

  execute: async (sock, m, args, ctx) => {
    try {
      if (!m.isGroup) return m.reply(toSmallCaps('group only'))
      if (!ctx?.isBotAdmin && !m.isBotAdmin) return m.reply(toSmallCaps('bot must be admin'))

      const isAdmin = m.isSenderAdmin || m.isOwner || m.isSubBotOwner || m.isDevOwner
      if (!isAdmin) return m.reply(toSmallCaps('admin only'))

      const ctxInfo = m.msg?.extendedTextMessage?.contextInfo || m.message?.extendedTextMessage?.contextInfo || null
      const quotedMsg = ctxInfo?.quotedMessage || null
      const directImg = m.msg?.imageMessage || m.message?.imageMessage || null
      const quotedImg = quotedMsg?.imageMessage || null

      let media = null
      if (quotedImg) {
        try { media = await downloadImage(quotedImg) } catch(e){ console.log('[SETPPGROUP]', e.message) }
      }
      if (!media && directImg) {
        try { media = await downloadImage(directImg) } catch(e){ console.log('[SETPPGROUP]', e.message) }
      }
      if (!media && m.quoted?.download) {
        try { media = await m.quoted.download() } catch(e){ console.log('[SETPPGROUP]', e.message) }
      }

      if (!media || media.length < 100) {
        return m.reply(toSmallCaps('could not download image, try re-sending it'))
      }

      await sock.updateProfilePicture(m.chat, media)
      return m.reply(`🖼️ ${toSmallCaps('profile picture updated')}\n${toSmallCaps('by:')} @${m.sender.split('@')[0]}\n\n> ${toSmallCaps('powered by storm cyber md')}`)

    } catch(e) {
      console.log('[SETPPGROUP]', e)
      return m.reply(`${toSmallCaps('failed to update pp')}: ${e.message || e}`)
    }
  }
}
