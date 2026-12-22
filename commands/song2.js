'use strict'
import { exec } from 'child_process'
import fs from 'fs'
import path from 'path'
const run = (cmd) => new Promise((res) => exec(cmd, { maxBuffer: 1024*1024*500, timeout: 120000 }, (e, stdout, stderr) => res({ ok: !e, out: stdout, err: stderr || '' })))
export default {
  name: 'song2', alias: [],
  async execute(sock, from, msg, args, ctx) {
    const quotedMsg = msg?.key ? msg : undefined
    const prefix = ctx?.prefix || '.'
    const query = args?.join(' ') || ''
    if (!query) return await sock.sendMessage(from, { text: `> ᴜsᴀɢᴇ: ${prefix}sᴏɴɢ sᴏɴɢ ɴᴀᴍᴇ\n> ᴇx: ${prefix}sᴏɴɢ ғᴀᴅᴇᴅ ᴀʟᴀɴ ᴡᴀʟᴋᴇʀ` }, { quoted: quotedMsg })
    try {
      try { await sock.sendMessage(from, { react: { text: '🎧', key: msg.key } }) } catch {}
      const sr = await run(`yt-dlp --flat-playlist -J "ytsearch1:${query.replace(/"/g,'')}"`)
      let v=null; try{ const j=JSON.parse(sr.out); const e=(j.entries||[])[0]; if(e) v={title:e.title,url:e.url||e.webpage_url,author:{name:e.uploader||'ᴜɴᴋɴᴏᴡɴ'},timestamp:e.duration?`${Math.floor(e.duration/60)}:${String(Math.floor(e.duration%60)).padStart(2,'0')}`:'ᴜɴᴋɴᴏᴡɴ',views:e.view_count||'ᴜɴᴋɴᴏᴡɴ',thumbnail:e.thumbnails?.[e.thumbnails.length-1]?.url} }catch{}
      if (!v) return await sock.sendMessage(from, { text: `> ɴᴏ ʀᴇsᴜʟᴛs ғᴏᴜɴᴅ ғᴏʀ *${query}*` }, { quoted: quotedMsg })
      const cap = `*╔═══「sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ 」═══❒*\n*║╭───────────────◆*\n*║│ ❍ ᴀᴜᴅɪᴏ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ*\n*║╰───────────────◆*\n*╚════════════════❒*\n*╔══════════════════❒*\n*┣◆ ᴛɪᴛʟᴇ:* ${v.title}\n*┣◆ ᴅᴜʀᴀᴛɪᴏɴ:* ${v.timestamp || 'ᴜɴᴋɴᴏᴡɴ'}\n*┣◆ ᴀᴜᴛʜᴏʀ:* ${v.author?.name || 'ᴜɴᴋɴᴏᴡɴ'}\n*┣◆ ᴠɪᴇᴡs:* ${v.views || 'ᴜɴᴋɴᴏᴡɴ'}\n*╚══════════════════❒*\n*◇ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x ᴛᴇᴀᴍ*`
      try {
        if (v.thumbnail) { const res = await fetch(v.thumbnail); if (res.ok) { const thumbBuf = Buffer.from(await res.arrayBuffer()); await sock.sendMessage(from, { image: thumbBuf, caption: cap }, { quoted: quotedMsg }) } else await sock.sendMessage(from, { text: cap }, { quoted: quotedMsg }) }
        else await sock.sendMessage(from, { text: cap }, { quoted: quotedMsg })
      } catch { await sock.sendMessage(from, { text: cap }, { quoted: quotedMsg }) }
      // yt-dlp direct download (replaces ytdl-core + APIs)
      const tempDir = path.join(process.cwd(), 'temp'); await fs.promises.mkdir(tempDir, { recursive: true })
      const file = path.join(tempDir, `song_${Date.now()}.mp3`)
      const dr = await run(`yt-dlp -f "ba/b" --extract-audio --audio-format mp3 --audio-quality 0 --no-playlist -o "${file}" "${v.url}"`)
      if (!fs.existsSync(file)) return await sock.sendMessage(from, { text: `> ғᴀɪʟᴇᴅ ᴛᴏ ғɪɴᴅ ᴀɴʏ ᴘʟᴀʏᴀʙʟᴇ ғᴏʀᴍᴀᴛs\n> ᴛʀʏ ᴀɢᴀɪɴ ᴏʀ ᴛʀʏ ᴀɴᴏᴛʜᴇʀ sᴏɴɢ` }, { quoted: quotedMsg })
      const audioBuffer = await fs.promises.readFile(file); await fs.promises.unlink(file).catch(()=>{})
      if (!audioBuffer || audioBuffer.length < 1000) throw new Error('ᴇᴍᴘᴛʏ ᴀᴜᴅɪᴏ')
      await sock.sendMessage(from, { audio: audioBuffer, mimetype: 'audio/mpeg', fileName: 'sᴛᴏʀᴍ-ᴄʏʙᴇʀ-ᴍᴅ.mp3', ptt: false }, { quoted: quotedMsg })
      console.log('sᴏɴɢ ᴅᴏɴᴇ')
    } catch (error) { console.error('[sᴏɴɢ ᴇʀʀᴏʀ]', error); try { await sock.sendMessage(from, { text: `> sᴏɴɢ ᴘʀᴏᴄᴇssɪɴɢ ғᴀɪʟᴇᴅ. ᴛʀʏ ᴀɢᴀɪɴ.` }, { quoted: quotedMsg }) } catch {} }
  }
}
