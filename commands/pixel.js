'use strict'

import { Jimp, JimpMime, ResizeStrategy } from 'jimp'

export default {
  name: 'pixel',
  aliases: ['pixelate', 'pix'],
  description: 'Pixelate image using Jimp',

  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = {
        a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',
        h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',
        o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',
        v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'
      }
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('')
    }

    const chatId = m.chat || m.key?.remoteJid
    const react = async (emoji) => {
      try {
        await sock.sendMessage(chatId, {
          react: { text: emoji, key: m.key }
        })
      } catch {}
    }

    const footer = `> ${toSC('powered by storm x')}`

    try {
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      const hasImage = m.message?.imageMessage || quoted?.imageMessage

      if (!hasImage) {
        await sock.sendMessage(chatId, {
          text: `${toSC('reply to an image with .pixel')}\n${footer}`
        }, { quoted: m })
        return
      }

      await react('🧊')

      let target = m

      if (quoted) {
        const ctx = m.message?.extendedTextMessage?.contextInfo
        target = {
          key: {
            remoteJid: chatId,
            id: ctx?.stanzaId,
            participant: ctx?.participant
          },
          message: quoted
        }
      }

      const buf = await sock.downloadMediaMessage(target)
      if (!buf) throw new Error('Could not download image')

      const image = await Jimp.read(buf)

      const w = image.bitmap.width
      const h = image.bitmap.height

      let size = parseInt(args[0]) || 20
      size = Math.max(5, Math.min(100, size))

      const smallW = Math.max(1, size)
      const smallH = Math.max(1, Math.round(size * h / w))

      image.resize({
        w: smallW,
        h: smallH,
        mode: ResizeStrategy.NEAREST_NEIGHBOR
      })

      image.resize({
        w,
        h,
        mode: ResizeStrategy.NEAREST_NEIGHBOR
      })

      const out = await image.getBuffer(JimpMime.jpeg, { quality: 90 })

      await sock.sendMessage(chatId, {
        image: out,
        caption: `🧊 ${toSC('pixel effect applied')}\n${footer}`
      }, { quoted: m })

      await react('✔️')
    } catch (e) {
      console.log('[pixel]', e.message)
      await react('❌')

      await sock.sendMessage(chatId, {
        text: `${toSC('pixel failed')}\n${e.message}\n${footer}`
      }, { quoted: m })
    }
  }
}
