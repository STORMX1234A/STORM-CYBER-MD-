import { Jimp, JimpMime } from 'jimp'

export default {
  name: 'rotate',
  aliases: ['rot', 'imgrotate'],

  execute: async (sock, m, args) => {
    try {
      const q = m.quoted ? m.quoted : m
      const mime = (q.msg?.mimetype || q.mimetype || '').toLowerCase()

      if (!mime.includes('image')) {
        return await sock.sendMessage(m.chat, {
          text: 'ʀᴇᴘʟʏ ᴀɴ ɪᴍᴀɢᴇ ᴡɪᴛʜ .ʀᴏᴛᴀᴛᴇ 90/180/270\nᴇx: .ʀᴏᴛᴀᴛᴇ 90'
        }, { quoted: m })
      }

      let deg = parseInt(args[0]) || 90

      if (![90, 180, 270, 360].includes(deg)) {
        deg = 90
      }

      const buffer = await q.download()

      if (!buffer) {
        throw new Error('Could not download image')
      }

      const image = await Jimp.read(buffer)

      image.rotate(deg)

      const out = await image.getBuffer(JimpMime.jpeg, {
        quality: 90
      })

      await sock.sendMessage(m.chat, {
        image: out,
        caption: `🔄 ʀᴏᴛᴀᴛᴇᴅ ${deg}°\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x`
      }, { quoted: m })

    } catch (e) {
      console.log('[rotate]', e.message)

      await sock.sendMessage(m.chat, {
        text: `ᴇʀʀ: ${e.message}`
      }, { quoted: m })
    }
  }
}
