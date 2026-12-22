import { downloadStormAudio } from '../lib/stormAudio.js'
import fs from 'fs'

export default {
  name: 'play',
  aliases: ['music'],
  execute: async (sock, m, args, ctx) => {
    const chatId = m.chat || m.key?.remoteJid
    const quoted = m.key ? m : undefined
    const prefix = ctx?.prefix || '.'
    const reply = text => sock.sendMessage(chatId, { text }, { quoted })
    const query = args?.join(' ') || ctx?.args?.join(' ') || ''

    if (!query.trim()) return reply(`ᴜsᴀɢᴇ: ${prefix}ᴘʟᴀʏ sᴏɴɢ ɴᴀᴍᴇ`)

    let result
    try {
      await sock.sendMessage(chatId, { react: { text: '🎵', key: m.key } }).catch(() => {})
      result = await downloadStormAudio(query)

      const cap = `*╔═══ sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ 」═══❒*
*║╭───────────────◆*
*║│ ❍ ᴘʟᴀʏ ᴍᴜsɪᴄ*
*║╰───────────────◆*
*╚════════════════❒*
*╔══════════════════❒*
*┣◆ ᴛɪᴛʟᴇ:* ${result.title}
*┣◆ ᴀʀᴛɪsᴛ:* ${result.creator}
*┣◆ sᴏᴜʀᴄᴇ:* ${result.source}
*┣◆ ʟɪɴᴋ:* ${result.sourceUrl}
*┣◆ ʙᴏᴛ ɴᴀᴍᴇ:* sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ
*┣◆ ᴅᴀᴛᴇ:* ${new Date().toLocaleDateString()}
*╚══════════════════❒*
> *◇ ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x*`

      let captionSent = false
      if (result.thumbnail && /^https:\/\//i.test(result.thumbnail)) {
        try {
          const response = await fetch(result.thumbnail, {
            signal: AbortSignal.timeout(15000)
          })
          if (response.ok) {
            const image = Buffer.from(await response.arrayBuffer())
            if (image.length && image.length <= 8 * 1024 * 1024) {
              await sock.sendMessage(chatId, { image, caption: cap }, { quoted })
              captionSent = true
            }
          }
        } catch {}
      }

      if (!captionSent) {
        await sock.sendMessage(chatId, { text: cap }, { quoted })
      }

      const audio = await fs.promises.readFile(result.file)
      await sock.sendMessage(chatId, {
        audio,
        mimetype: 'audio/mpeg',
        fileName: 'STORM-CYBER-MD.mp3',
        ptt: false
      }, { quoted })

      console.log(`[PLAY] Media sent via ${result.source}`)
    } catch (error) {
      console.error('[PLAY ERROR]', error.message)
      await reply('ᴜɴᴀʙʟᴇ ᴛᴏ ᴅᴏᴡɴʟᴏᴀᴅ ᴛʜɪs ᴛʀᴀᴄᴋ. ᴛʀʏ ᴀɴᴏᴛʜᴇʀ sᴇᴀʀᴄʜ.')
    } finally {
      if (result?.cleanup) await result.cleanup().catch(() => {})
    }
  }
}
