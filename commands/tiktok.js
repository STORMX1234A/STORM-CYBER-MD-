'use strict'
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { exec } from 'child_process';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
const run = (cmd) => new Promise((res) => exec(cmd, { maxBuffer: 1024*1024*200, timeout: 120000 }, (e, stdout, stderr) => res({ ok: !e, out: stdout, err: stderr || e?.message || '' })));
// No boxes - same words, > style only
const cap = (title, author) => 
`> 🎬 ${toSC("tiktok md downloader")} 🎬
> ${toSC("title")} : ${String(title || toSC("tiktok video")).slice(0, 100)}
> ${toSC("author")} : ${author || toSC("unknown")}
> ${toSC("quality")} : ${toSC("no watermark")}
> ${toSC("bot name")} : ${toSC("storm cyber md")}
> ${toSC("source")} : ${toSC("tiktok")}
> ${toSC("powered by storm x")}`;

export default {
  name: "tiktok",
  aliases: ["tt", "tiktokdl"],
  execute: async (sock, m, args) => {
    const chat = m.chat;
    let url = (args.join(' ').match(/https?:\/\/[^\s]+/) || [])[0];
    if(!url) return await sock.sendMessage(chat, { text: `> ${toSC("usage")}: .tiktok https://vt.tiktok.com/...` }, { quoted: m });
    try { await sock.sendMessage(chat, { react: { text: "🎬", key: m.key } }); } catch{}

    // TRY 1: yt-dlp - no server, no watermark
    try{
      const tmpDir = path.join(process.cwd(), 'data', 'tmp', 'tt_' + Date.now());
      fs.mkdirSync(tmpDir, { recursive: true });
      const out = path.join(tmpDir, 'video.%(ext)s');
      // get title + author first
      const meta = await run(`yt-dlp --no-playlist --print "%(title)s|||%(uploader)s" "${url}"`);
      let title = toSC("tiktok video"), author = toSC("unknown");
      if(meta.out && meta.out.includes('|||')){ const p = meta.out.trim().split('|||'); title = p[0] || title; author = p[1] || author; }
      const r = await run(`yt-dlp -f "bv*+ba/b" --merge-output-format mp4 --no-playlist -o "${out}" "${url}"`);
      const files = fs.existsSync(tmpDir) ? fs.readdirSync(tmpDir).filter(f => f.startsWith('video.') && fs.statSync(path.join(tmpDir,f)).size > 1000) : [];
      if(files.length){
        const file = path.join(tmpDir, files[0]);
        let final = file;
        if(!file.endsWith('.mp4')){
          const mp4 = path.join(tmpDir, 'final.mp4');
          await run(`ffmpeg -y -i "${file}" -c:v libx264 -c:a aac -movflags +faststart "${mp4}"`);
          if(fs.existsSync(mp4)) final = mp4;
        }
        await sock.sendMessage(chat, { video: fs.readFileSync(final), caption: cap(title, author), fileName: 'tiktok.mp4', mimetype: 'video/mp4' }, { quoted: m });
        try { await sock.sendMessage(chat, { react: { text: "✅", key: m.key } }); } catch{}
        try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch{}
        return;
      }
      console.log('[tt yt-dlp fail]', r.err.slice(0,300));
      try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch{}
    }catch(e){ console.log('[tt yt-dlp]', e.message); }

    // TRY 2: tikwm backup
    try{
      const r = await axios.get(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`, { headers: { 'User-Agent': 'Mozilla/5.0' }, timeout: 15000 });
      const d = r.data?.data;
      const dlUrl = d?.play || d?.wmplay || d?.hdplay;
      if(dlUrl){
        const vid = await axios.get(dlUrl, { responseType: 'arraybuffer', headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://www.tikwm.com/' }, timeout: 30000 });
        await sock.sendMessage(chat, { video: Buffer.from(vid.data), caption: cap(d.title, d.author?.nickname || d.author?.unique_id), mimetype: 'video/mp4' }, { quoted: m });
        try { await sock.sendMessage(chat, { react: { text: "✅", key: m.key } }); } catch{}
        return;
      }
    }catch(e){ console.log('[tt tikwm]', e.message); }

    try { await sock.sendMessage(chat, { react: { text: "❌", key: m.key } }); } catch{}
    await sock.sendMessage(chat, { text: `> ${toSC("failed")} ${toSC("tiktok blocked this link")}\n> ${toSC("try another link")}\n> ${toSC("powered by storm x")}` }, { quoted: m });
  }
};
