import { exec } from 'child_process'
import fs from 'fs'
import path from 'path'
const run = (cmd) => new Promise((res) => exec(cmd, { maxBuffer: 1024*1024*500, timeout: 120000 }, (e, stdout, stderr) => res({ ok: !e, out: stdout, err: stderr || '' })))
function toSmallCaps(t){ const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}; return t.toLowerCase().split('').map(c=>m[c]||c).join('') }
export default {
  name: 'karaoke', alias: ['ʙᴀᴄᴋᴛʀᴀᴄᴋ','ʟʏʀɪᴄsᴍᴜsɪᴄ','ᴋᴀʀᴀᴏᴋᴇ','instrumental'],
  execute: async (sock, m, args) => {
    try {
      if (!m.isOwner && !m.isCreator && !m.key.fromMe) return sock.sendMessage(m.chat, { text: toSmallCaps('only subbot owner') }, { quoted: m })
      const query = args.join(' ')
      if (!query) return sock.sendMessage(m.chat, { text: toSmallCaps('usage: .karaoke faded alan walker') }, { quoted: m })
      await sock.sendMessage(m.chat, { text: `${toSmallCaps('searching karaoke for')} ${query}...` }, { quoted: m })
      const sr = await run(`yt-dlp --flat-playlist -J "ytsearch1:${`${query} karaoke instrumental`.replace(/"/g,'')}"`)
      let video=null; try{ const j=JSON.parse(sr.out); const e=(j.entries||[])[0]; if(e) video={title:e.title,url:e.url||e.webpage_url,timestamp:e.duration?`${Math.floor(e.duration/60)}:${String(Math.floor(e.duration%60)).padStart(2,'0')}`:'Unknown'} }catch{}
      if (!video) return sock.sendMessage(m.chat, { text: toSmallCaps('karaoke not found') }, { quoted: m })
      const tempDir = path.join(process.cwd(), 'temp'); await fs.promises.mkdir(tempDir, { recursive: true })
      const file = path.join(tempDir, `karaoke_${Date.now()}.mp3`)
      await run(`yt-dlp -f "ba/b" --extract-audio --audio-format mp3 --audio-quality 0 --no-playlist -o "${file}" "${video.url}"`)
      if(!fs.existsSync(file)) throw new Error('download failed')
      const audio = await fs.promises.readFile(file); await fs.promises.unlink(file).catch(()=>{})
      await sock.sendMessage(m.chat, { audio, mimetype: 'audio/mpeg', fileName: `STORM-KARAOKE.mp3` }, { quoted: m })
      await sock.sendMessage(m.chat, { text: `◈ ${video.title}\n${toSmallCaps('duration:')} ${video.timestamp || 'Unknown'}\n> sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ` }, { quoted: m })
    } catch (e) { console.error('[KARAOKE ERROR]', e); try { await sock.sendMessage(m.chat, { text: 'Karaoke processing failed. Check the bot terminal.' }, { quoted: m }) } catch {} }
  }
}
