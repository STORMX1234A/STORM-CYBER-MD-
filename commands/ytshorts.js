'use strict'

import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { pipeline } from 'node:stream/promises'
import { Ytdl, Quality, parseVideoId } from '@distube/ytdl-core'

const yt = new Ytdl()

function toSC(t) {
  const m = {
    a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',
    h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',
    o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',
    v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'
  }

  return String(t).toLowerCase().split('').map(c => m[c] || c).join('')
}

export default {
  name: 'ytshorts',
  description: 'Download YouTube Shorts',

  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid
    const url = (args[0] || '').trim()

    if (!url || !parseVideoId(url)) {
      return await sock.sendMessage(chatId, {
        text: `✨ *${toSC('YTSHORTS')}*\n\n${toSC('Send a YouTube Shorts link like')}\n.ytshorts https://youtube.com/shorts/xxxx\n\n> ${toSC('powered by storm cyber md')}`
      }, { quoted: m })
    }

    await sock.sendMessage(chatId, {
      react: { text: '⏳', key: m.key }
    }).catch(() => {})

    const tmp = path.join(os.tmpdir(), `ytshorts_${Date.now()}.mp4`)

    try {
      const info = await yt.getInfo(url)
      const title = (info.videoDetails.title || 'shorts').slice(0, 80)

      const videoStream = yt.download(info, {
        quality: Quality.Lowest,
        filter: {
          container: 'mp4',
          hasVideo: true,
          hasAudio: true
        }
      })

      await pipeline(videoStream, fs.createWriteStream(tmp))

      const stat = fs.statSync(tmp)
      if (!stat.size) throw new Error('Empty video file')

      await sock.sendMessage(chatId, {
        video: fs.readFileSync(tmp),
        caption: `✨ *${toSC('YTSHORTS')}*\n\n${toSC(title)}\n\n> ${toSC('powered by storm cyber md')}`,
        mimetype: 'video/mp4'
      }, { quoted: m })

      await sock.sendMessage(chatId, {
        react: { text: '✅', key: m.key }
      }).catch(() => {})

    } catch (e) {
      console.error('[YTSHORTS ERROR]', e.message)

      await sock.sendMessage(chatId, {
        text: `❌ ${toSC('failed to download shorts. link may be private, unavailable or youtube blocked it.')}\n\n> ${toSC('powered by storm cyber md')}`
      }, { quoted: m })

    } finally {
      try {
        if (fs.existsSync(tmp)) fs.unlinkSync(tmp)
      } catch {}
    }
  }
}
