import { downloadContentFromMessage } from '@whiskeysockets/baileys'
import fs from 'fs'
import path from 'path'
import { exec } from 'child_process'
import { promisify } from 'util'
const execAsync = promisify(exec)

function toSmallCaps(t){
 const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
 return t.toLowerCase().split('').map(c=>m[c]||c).join('')
}

async function dl(msg, type){
  const stream = await downloadContentFromMessage(msg, type)
  let buf = Buffer.from([])
  for await (const c of stream) buf = Buffer.concat([buf, c])
  return buf
}

function getQuoted(m){
  // Try every possible place
  return m.quoted?.message?.imageMessage || m.quoted?.msg?.imageMessage ||
         m.quotedMsg?.imageMessage ||
         m.msg?.extendedTextMessage?.contextInfo?.quotedMessage ||
         m.message?.extendedTextMessage?.contextInfo?.quotedMessage ||
         m.quoted?.message ||
         m.quoted?.msg ||
         m.quoted ||
         m.quotedMsg ||
         null
}

function unwrap(q){
  if(!q) return null
  // viewOnce / viewOnceV2 wrapper
  if(q.viewOnceMessage) return q.viewOnceMessage.message
  if(q.viewOnceMessageV2) return q.viewOnceMessageV2.message
  if(q.message) return q.message
  if(q.msg) return q.msg
  return q
}

export default {
  name: 'toaudio',
  aliases: ['toaudios'],
  description: 'Sticker / video to audio',

  execute: async (sock, m, args) => {
    try {
      const rawQ = getQuoted(m)
      const quotedMsg = unwrap(rawQ)
      const ownMsg = unwrap(m.msg || m.message)

      const audioMsg = quotedMsg?.audioMessage || ownMsg?.audioMessage
      const videoMsg = quotedMsg?.videoMessage || ownMsg?.videoMessage
      const stickerMsg = quotedMsg?.stickerMessage || ownMsg?.stickerMessage

      if (!audioMsg && !videoMsg && !stickerMsg) {
        return m.reply(`${toSmallCaps('reply to a sticker / video / audio')}\n${toSmallCaps('usage: reply sticker +.toaudio')}`)
      }

      // SHOW CONVERTING...
      const converting = await m.reply(toSmallCaps('converting...'))

      if (audioMsg) {
        const buf = await dl(audioMsg, 'audio')
        await sock.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mp4', ptt: false }, { quoted: m })
        return
      }

      if (videoMsg || stickerMsg) {
        const isVideo = !!videoMsg
        const buf = await dl(isVideo ? videoMsg : stickerMsg, isVideo ? 'video' : 'sticker')

        const tmpDir = path.join(process.cwd(), 'tmp')
        if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true })

        const tmpIn = path.join(tmpDir, `toaudio_${Date.now()}.${isVideo ? 'mp4' : 'webp'}`)
        const tmpOut = path.join(tmpDir, `toaudio_${Date.now()}.mp3`)
        fs.writeFileSync(tmpIn, buf)

        try {
          await execAsync(`ffmpeg -y -i "${tmpIn}" -vn -c:a libmp3lame -q:a 4 "${tmpOut}"`)
          const out = fs.readFileSync(tmpOut)
          await sock.sendMessage(m.chat, { audio: out, mimetype: 'audio/mpeg', ptt: false }, { quoted: m })
        } catch (e) {
          console.log('[TOAUDIO FFMPEG]', e.message)
          return m.reply(toSmallCaps('no audio found in this sticker / video'))
        } finally {
          try { fs.unlinkSync(tmpIn) } catch {}
          try { fs.unlinkSync(tmpOut) } catch {}
        }
        return
      }

    } catch (e) {
      console.log('[TOAUDIO]', e)
      return m.reply(`${toSmallCaps('failed to convert to audio')}: ${e.message || e}`)
    }
  }
}
