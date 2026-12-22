import { downloadStormAudio } from '../lib/stormAudio.js'
import fs from 'fs'

function toSC(s) {
  const mp = {a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(s).toLowerCase().split('').map(c => mp[c] || c).join('')
}

export default {
  name: 'song',
  async execute(sock, from, msg, args) {
    if (!args?.length) {
      return sock.sendMessage(from, { text: `> ${toSC('Usage: .song song name')}` }, { quoted: msg })
    }

    let result
    try {
      await sock.sendMessage(from, { react: { text: '🎧', key: msg.key } }).catch(() => {})
      result = await downloadStormAudio(args.join(' '))

      const cap = `*╔═══ ${toSC('storm cyber md')} 」═══❒*
*║╭───────────────◆*
*║│ ❍ ${toSC('audio downloader')}*
*║╰───────────────◆*
*╚════════════════❒*
*╔══════════════════❒*
*┣◆ ${toSC('title')}:* ${result.title}
*┣◆ ${toSC('author')}:* ${result.creator}
*┣◆ ${toSC('source')}:* ${result.source}
*┣◆ ${toSC('link')}:* ${result.sourceUrl}
*╚══════════════════❒*
> *◇ ${toSC('powered by storm x')}*`

      let captionSent = false
      if (result.thumbnail && /^https:\/\//i.test(result.thumbnail)) {
        try {
          const response = await fetch(result.thumbnail, {
            signal: AbortSignal.timeout(15000)
          })
          if (response.ok) {
            const image = Buffer.from(await response.arrayBuffer())
            if (image.length && image.length <= 8 * 1024 * 1024) {
              await sock.sendMessage(from, { image, caption: cap }, { quoted: msg })
              captionSent = true
            }
          }
        } catch {}
      }

      if (!captionSent) {
        await sock.sendMessage(from, { text: cap }, { quoted: msg })
      }

      const audio = await fs.promises.readFile(result.file)
      await sock.sendMessage(from, {
        audio,
        mimetype: 'audio/mpeg',
        fileName: 'STORM-CYBER-MD.mp3'
      }, { quoted: msg })

      console.log(`[SONG] Media sent via ${result.source}`)
    } catch (error) {
      console.error('[SONG ERROR]', error.message)
      await sock.sendMessage(from, {
        text: toSC('Unable to download this track. Try another search.')
      }, { quoted: msg }).catch(() => {})
    } finally {
      if (result?.cleanup) await result.cleanup().catch(() => {})
    }
  }
}
