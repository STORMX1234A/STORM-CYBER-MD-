import { exec } from 'child_process'
import fs from 'fs'
import path from 'path'
const run = (cmd) => new Promise((res) => exec(cmd, { maxBuffer: 1024*1024*500, timeout: 180000 }, (e, stdout, stderr) => res({ ok: !e, out: stdout, err: stderr || '' })))

// CapCut-style effects -> ffmpeg filters
const EFFECTS = {
  reverb:   { label: 'ʀᴇᴠᴇʀʙ',      filter: 'aecho=0.8:0.7:60|100:0.5|0.3,volume=1.2' },
  reversed: { label: 'ʀᴇᴠᴇʀsᴇᴅ',    filter: 'areverse' },
  slowed:   { label: 'sʟᴏᴡᴇᴅ',      filter: 'atempo=0.8' },
  slow:     { label: 'sʟᴏᴡᴇᴅ',      filter: 'atempo=0.8' },
  spedup:   { label: 'sᴘᴇᴅ ᴜᴘ',     filter: 'atempo=1.25' },
  speedup:  { label: 'sᴘᴇᴅ ᴜᴘ',     filter: 'atempo=1.25' },
  fast:     { label: 'sᴘᴇᴅ ᴜᴘ',     filter: 'atempo=1.25' },
  bass:     { label: 'ʙᴀss ʙᴏᴏsᴛᴇᴅ', filter: 'bass=g=15:f=100,volume=1.2' },
  bassboost:{ label: 'ʙᴀss ʙᴏᴏsᴛᴇᴅ', filter: 'bass=g=15:f=100,volume=1.2' },
  nightcore:{ label: 'ɴɪɢʜᴛᴄᴏʀᴇ',   filter: 'atempo=1.25,asetrate=44100*1.25,aresample=44100' },
  '8d':     { label: '8ᴅ ᴀᴜᴅɪᴏ',    filter: 'apulsator=hz=0.125' },
  echo:     { label: 'ᴇᴄʜᴏ',        filter: 'aecho=0.8:0.7:100:0.5' },
  blur:     { label: 'ʙʟᴜʀ',        filter: 'lowpass=f=3000,volume=1.1' },
  deep:     { label: 'ᴅᴇᴇᴘ',        filter: 'atempo=0.85,asetrate=44100*0.85,aresample=44100,bass=g=10' },
  vapor:    { label: 'ᴠᴀᴘᴏʀᴡᴀᴠᴇ',    filter: 'atempo=0.8,asetrate=44100*0.8,aresample=44100' },
}

export default {
  name: 'capcutplay',
  alias: ['capcut', 'ccplay', 'cc'],
  async execute(sock, from, msg, args) {
    const quotedMsg = msg?.key ? msg : undefined
    const usage = `> ᴜsᴀɢᴇ: .ᴄᴀᴘᴄᴜᴛᴘʟᴀʏ <ᴇғғᴇᴄᴛ> <sᴏɴɢ>\n> ᴇx: .ᴄᴀᴘᴄᴜᴛᴘʟᴀʏ ʀᴇᴠᴇʀʙ ғᴀᴅᴇᴅ\n\n> ᴇғғᴇᴄᴛs: ʀᴇᴠᴇʀʙ, ʀᴇᴠᴇʀsᴇᴅ, sʟᴏᴡᴇᴅ, sᴘᴇᴅᴜᴘ, ʙᴀss, ɴɪɢʜᴛᴄᴏʀᴇ, 8ᴅ, ᴇᴄʜᴏ, ʙʟᴜʀ, ᴅᴇᴇᴘ`
    if (!args?.length) return await sock.sendMessage(from, { text: usage }, { quoted: quotedMsg })

    const effectKey = args[0].toLowerCase()
    const effect = EFFECTS[effectKey]
    if (!effect) return await sock.sendMessage(from, { text: `> ᴜɴᴋɴᴏᴡɴ ᴇғғᴇᴄᴛ: ${effectKey}\n${usage}` }, { quoted: quotedMsg })

    const query = args.slice(1).join(' ')
    if (!query) return await sock.sendMessage(from, { text: usage }, { quoted: quotedMsg })

    try {
      try { await sock.sendMessage(from, { react: { text: '🎧', key: msg.key } }) } catch {}

      // 1. Search with yt-dlp (same as .song)
      const sr = await run(`yt-dlp --flat-playlist -J "ytsearch1:${query.replace(/"/g,'')}"`)
      let v = null
      try { const j = JSON.parse(sr.out); const e = (j.entries||[])[0]; if (e) v = { title: e.title, url: e.url || e.webpage_url, author: e.uploader || 'ᴜɴᴋɴᴏᴡɴ', duration: e.duration, thumbnail: e.thumbnails?.[e.thumbnails.length-1]?.url } } catch {}
      if (!v) return await sock.sendMessage(from, { text: '> ɴᴏ ʀᴇsᴜʟᴛs' }, { quoted: quotedMsg })

      const mins = v.duration ? `${Math.floor(v.duration/60)}:${String(Math.floor(v.duration%60)).padStart(2,'0')}` : 'ᴜɴᴋɴᴏᴡɴ'
      const cap = `*╔═══「sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ 」═══❒*\n*║╭───────────────◆*\n*║│ ❍ ᴄᴀᴘᴄᴜᴛ ᴍᴜsɪᴄ*\n*║╰───────────────◆*\n*╚════════════════❒*\n*╔══════════════════❒*\n*┣◆ ᴛɪᴛʟᴇ:* ${v.title}\n*┣◆ ᴇғғᴇᴄᴛ:* ${effect.label}\n*┣◆ ᴅᴜʀᴀᴛɪᴏɴ:* ${mins}\n*┣◆ ᴀᴜᴛʜᴏʀ:* ${v.author}\n*╚══════════════════❒*\n*◇ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x ᴛᴇᴀᴍ*`

      if (v.thumbnail) {
        try {
          const res = await fetch(v.thumbnail)
          if (res.ok) { const buf = Buffer.from(await res.arrayBuffer()); await sock.sendMessage(from, { image: buf, caption: cap }, { quoted: quotedMsg }) }
          else await sock.sendMessage(from, { text: cap }, { quoted: quotedMsg })
        } catch { await sock.sendMessage(from, { text: cap }, { quoted: quotedMsg }) }
      }

      // 2. Download full audio
      const tempDir = path.join(process.cwd(), 'temp'); await fs.promises.mkdir(tempDir, { recursive: true })
      const raw = path.join(tempDir, `cc_raw_${Date.now()}.mp3`)
      const out = path.join(tempDir, `cc_${Date.now()}.mp3`)
      const dr = await run(`yt-dlp -f "ba/b" --extract-audio --audio-format mp3 --audio-quality 0 --no-playlist -o "${raw}" "${v.url}"`)
      if (!fs.existsSync(raw)) throw new Error('download failed: ' + dr.err.slice(0,200))

      // 3. Apply CapCut effect with ffmpeg - FULL audio, not cut
      const fr = await run(`ffmpeg -y -i "${raw}" -af "${effect.filter}" -b:a 192k "${out}"`)
      if (!fs.existsSync(out)) throw new Error('ffmpeg failed: ' + fr.err.slice(-300))

      const audio = await fs.promises.readFile(out)
      const safeTitle = v.title.replace(/[\\/:*?"<>|]/g,'').slice(0,50)
      await sock.sendMessage(from, { audio, mimetype: 'audio/mpeg', fileName: `${safeTitle} [${effect.label}].mp3`, ptt: false }, { quoted: quotedMsg })

      await fs.promises.unlink(raw).catch(()=>{})
      await fs.promises.unlink(out).catch(()=>{})
    } catch (e) {
      console.error('[CAPCUTPLAY ERROR]', e)
      try { await sock.sendMessage(from, { text: '> ᴄᴀᴘᴄᴜᴛᴘʟᴀʏ ғᴀɪʟᴇᴅ. ᴛʀʏ ᴀɢᴀɪɴ.' }, { quoted: quotedMsg }) } catch {}
    }
  }
}
