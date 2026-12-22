'use strict'

import { Jimp, JimpMime } from 'jimp'

export default {
  name: 'grey',
  aliases: ['gray', 'grayscale', 'blackwhite', 'bw'],
  description: 'Grey image using Jimp',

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
          text: `${toSC('reply to an image with .grey')}\n${footer}`
        }, { quoted: m })
        return
      }

      await react('⬛')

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

      image.greyscale()
      image.normalize()

      const out = await image.getBuffer(JimpMime.jpeg, { quality: 90 })

      await sock.sendMessage(chatId, {
        image: out,
        caption: `⬛ ${toSC('grey filter applied')}\n${footer}`
      }, { quoted: m })

      await react('✔️')
    } catch (e) {
      console.log('[grey]', e.message)
      await react('❌')

      await sock.sendMessage(chatId, {
        text: `${toSC('grey failed')}\n${e.message}\n${footer}`
      }, { quoted: m })
    }
  }
}
