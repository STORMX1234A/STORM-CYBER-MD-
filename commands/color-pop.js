'use strict'

import { Jimp, JimpMime } from 'jimp'

export default {
  name: 'color-pop',
  aliases: ['colorpop', 'pop', 'saturate'],
  description: 'Color pop image using Jimp',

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
          text: `${toSC('reply to an image with .color-pop')}\n${footer}`
        }, { quoted: m })
        return
      }

      await react('🌈')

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

      image.color([
        { apply: 'saturate', params: [100] },
        { apply: 'brighten', params: [10] },
        { apply: 'hue', params: [5] }
      ])

      const out = await image.getBuffer(JimpMime.jpeg, { quality: 92 })

      await sock.sendMessage(chatId, {
        image: out,
        caption: `🌈 ${toSC('color pop applied')}\n${footer}`
      }, { quoted: m })

      await react('✔️')
    } catch (e) {
      console.log('[color-pop]', e.message)
      await react('❌')

      await sock.sendMessage(chatId, {
        text: `${toSC('color-pop failed')}\n${e.message}\n${footer}`
      }, { quoted: m })
    }
  }
}
