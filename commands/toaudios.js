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

// Search ANYWHERE in m for audio / video / image - fixes all wrapper types
function deepFind(obj, seen = new Set(), depth = 0){
  if(!obj || typeof obj !== 'object' || depth > 8 || seen.has(obj)) return null
  seen.add(obj)
  if(obj.audioMessage) return { type:'audio', msg: obj.audioMessage }
  if(obj.videoMessage) return { type:'video', msg: obj.videoMessage }
  if(obj.imageMessage) return { type:'image', msg: obj.imageMessage }
  if(obj.stickerMessage) return { type:'sticker', msg: obj.stickerMessage }
  for(const k of Object.keys(obj)){
    // skip own message text, only look in quoted / context
    if(k === 'text' || k === 'body' || k === 'sender' || k === 'chat') continue
    const r = deepFind(obj[k], seen, depth+1)
    if(r) return r
  }
  return null
}

export default {
  name: 'toaudios',
  aliases: [],
  description: 'Make sticker with sound',

  execute: async (sock, m, args) => {
    // SHOW FIRST, always
    await m.reply(`⏳️ ${toSmallCaps('converting...')}`)

    try {
      // 1. Try quoted first (skip own message if it has no media)
      const quotedPart = m.quoted || m.quotedMsg || m.msg?.extendedTextMessage?.contextInfo?.quotedMessage || m.message?.extendedTextMessage?.contextInfo?.quotedMessage || m.msg?.contextInfo?.quotedMessage || null
      let found = quotedPart ? deepFind(quotedPart) : null

      // 2. Fallback: search whole m but ignore own text
      if(!found) found = deepFind(m)

      if(!found){
        return m.reply(`${toSmallCaps('reply to audio / video / image')}\n${toSmallCaps('usage: reply audio +.toaudios')}`)
      }

      const tmpDir = path.join(process.cwd(), 'tmp')
      if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true })
      const id = Date.now()
      const tmpIn = path.join(tmpDir, `toaudios_${id}.input`)
      const tmpSticker = path.join(tmpDir, `toaudios_${id}.webp`)
      const tmpAudio = path.join(tmpDir, `toaudios_${id}.mp3`)

      let audioBuf = null
      let stickerBuf = null

      if(found.type === 'video'){
        const buf = await dl(found.msg, 'video')
        fs.writeFileSync(tmpIn, buf)
        await execAsync(`ffmpeg -y -i "${tmpIn}" -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2" -loop 0 -ss 0 -t 10 -preset default -an -vsync 0 "${tmpSticker}"`)
        stickerBuf = fs.readFileSync(tmpSticker)
        try {
          await execAsync(`ffmpeg -y -i "${tmpIn}" -vn -c:a libmp3lame -q:a 4 "${tmpAudio}"`)
          audioBuf = fs.readFileSync(tmpAudio)
        } catch {}
      }

      if(found.type === 'audio'){
        audioBuf = await dl(found.msg, 'audio')
        fs.writeFileSync(tmpAudio, audioBuf)
        await execAsync(`ffmpeg -y -f lavfi -i color=c=0x1a1a2e:s=512x512:d=3 -i "${tmpAudio}" -filter_complex "[0:v][1:a]showwaves=s=512x512:mode=line:colors=white[v]" -map "[v]" -frames:v 1 -c:v libwebp -lossless 0 -q:v 80 "${tmpSticker}"`)
        stickerBuf = fs.readFileSync(tmpSticker)
      }

      if(found.type === 'image' || found.type === 'sticker'){
        const buf = await dl(found.msg, found.type === 'image' ? 'image' : 'sticker')
        fs.writeFileSync(tmpIn, buf)
        await execAsync(`ffmpeg -y -i "${tmpIn}" -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2" -c:v libwebp -lossless 0 -q:v 80 "${tmpSticker}"`)
        stickerBuf = fs.readFileSync(tmpSticker)
      }

      if(stickerBuf) await sock.sendMessage(m.chat, { sticker: stickerBuf }, { quoted: m })
      if(audioBuf) await sock.sendMessage(m.chat, { audio: audioBuf, mimetype: 'audio/mpeg', ptt: false }, { quoted: m })

      try { fs.unlinkSync(tmpIn) } catch {}
      try { fs.unlinkSync(tmpSticker) } catch {}
      try { fs.unlinkSync(tmpAudio) } catch {}

    } catch (e) {
      console.log('[TOAUDIOS]', e)
      return m.reply(`${toSmallCaps('failed to make sticker with sound')}: ${e.message || e}`)
    }
  }
}
