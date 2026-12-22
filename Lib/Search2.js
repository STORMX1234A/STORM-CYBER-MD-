'use strict'
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
const run = (cmd) => new Promise((res) => exec(cmd, { maxBuffer: 1024*1024*200, timeout: 120000 }, (e, stdout, stderr) => res({ ok: !e, out: stdout, err: stderr || '' })));
const file = './data/search2.json';
const load = () => { try{ return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}; }catch{ return {}; } };
const save = (d) => { if(!fs.existsSync('./data')) fs.mkdirSync('./data',{recursive:true}); fs.writeFileSync(file, JSON.stringify(d)); };

export async function handleSearchReply(sock, m){
  try{
    const raw = (m.message?.conversation || m.message?.extendedTextMessage?.text || m.message?.imageMessage?.caption || "").trim();
    // must be just a number 1-10
    if(!/^(10|[1-9])$/.test(raw)) return false;
    console.log('[search2] number reply detected:', raw, 'chat:', m.chat);

    const d = load();
    const sender = m.sender || m.key?.participant || m.key?.remoteJid || '';
    // try exact key first, then ANY key for this chat (fixes sender mismatch in groups)
    let key = (m.chat || '') + '_' + sender;
    let list = d[key];
    let foundKey = key;
    if(!list){
      const chatKeys = Object.keys(d).filter(k => k.startsWith((m.chat || '') + '_'));
      console.log('[search2] keys in file:', Object.keys(d), 'chatKeys:', chatKeys);
      if(chatKeys.length){ foundKey = chatKeys[chatKeys.length-1]; list = d[foundKey]; }
    }
    if(!list || !list.length){
      console.log('[search2] no list found for', key);
      return false;
    }
    const idx = parseInt(raw) - 1;
    if(idx < 0 || idx >= list.length) return false;
    const item = list[idx];
    delete d[foundKey]; save(d);

    const chat = m.chat;
    await sock.sendMessage(chat, { text: `> ${toSC("downloading")} ${idx+1} - ${item.title.slice(0,60)}\n> ${toSC("please wait")}...` }, { quoted: m });
    try { await sock.sendMessage(chat, { react: { text: "⬇️", key: m.key } }); } catch{}

    // TikTok direct link? use direct video if we have it
    if(item.direct){
      try{
        const axios = (await import('axios')).default;
        const vid = await axios.get(item.direct, { responseType: 'arraybuffer', headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://www.tikwm.com/' }, timeout: 30000 });
        await sock.sendMessage(chat, { video: Buffer.from(vid.data), caption: `> ${toSC("title")} : ${item.title}\n> ${toSC("author")} : ${item.author}\n> ${toSC("powered by storm x")}`, mimetype: 'video/mp4' }, { quoted: m });
        return true;
      }catch(e){ console.log('[search2] direct fail, falling back to yt-dlp', e.message); }
    }

    const tmpDir = path.join(process.cwd(), 'data', 'tmp', 'sr_' + Date.now());
    fs.mkdirSync(tmpDir, { recursive: true });
    const out = path.join(tmpDir, 'video.%(ext)s');
    const r = await run(`yt-dlp -f "bv*+ba/b" --merge-output-format mp4 --no-playlist -o "${out}" "${item.url}"`);
    console.log('[search2] yt-dlp download:', r.ok, r.err.slice(0,200));
    const files = fs.existsSync(tmpDir) ? fs.readdirSync(tmpDir).filter(f => fs.statSync(path.join(tmpDir,f)).size > 1000) : [];
    if(files.length){
      let final = path.join(tmpDir, files[0]);
      if(!final.endsWith('.mp4')){
        const mp4 = path.join(tmpDir, 'final.mp4');
        await run(`ffmpeg -y -i "${final}" -c:v libx264 -c:a aac -movflags +faststart "${mp4}"`);
        if(fs.existsSync(mp4)) final = mp4;
      }
      await sock.sendMessage(chat, { video: fs.readFileSync(final), caption: `> ${toSC("title")} : ${item.title}\n> ${toSC("author")} : ${item.author}\n> ${toSC("source")} : ${item.src || toSC("youtube")}\n> ${toSC("powered by storm x")}`, fileName: 'video.mp4', mimetype: 'video/mp4' }, { quoted: m });
      try { await sock.sendMessage(chat, { react: { text: "✅", key: m.key } }); } catch{}
    } else {
      await sock.sendMessage(chat, { text: `> ${toSC("failed")} ${toSC("could not download this one")}\n> ${toSC("try another number")} - .search2 again\n> ${toSC("powered by storm x")}` }, { quoted: m });
    }
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch{}
    return true;
  }catch(e){ console.log('[search2 reply ERROR]', e.message); return false; }
}
