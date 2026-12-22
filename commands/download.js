'use strict'
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
const run = (cmd) => new Promise((res) => exec(cmd, { maxBuffer: 1024*1024*200, timeout: 180000 }, (e, stdout, stderr) => res({ ok: !e, out: stdout, err: stderr || e?.message || '' })));
function platform(url){
  if(url.includes('youtube.com') || url.includes('youtu.be')) return 'YouTube';
  if(url.includes('tiktok.com')) return 'TikTok';
  if(url.includes('instagram.com')) return 'Instagram';
  if(url.includes('facebook.com') || url.includes('fb.watch')) return 'Facebook';
  if(url.includes('twitter.com') || url.includes('x.com')) return 'Twitter / X';
  return 'Link';
}
export default {
  name: "download",
  aliases: ["dl", "down", "get", "fetch", "save"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    const id = Date.now().toString();
    // FIX: use ./data/tmp NOT /tmp - /tmp is permission denied on your host
    const base = path.join(process.cwd(), 'data', 'tmp');
    try { fs.mkdirSync(base, { recursive: true }); } catch(_){}
    const tmpDir = path.join(base, 'dl_' + id);
    try {
      fs.mkdirSync(tmpDir, { recursive: true });
      const url = args.join(' ').trim().split(/\s+/)[0];
      const isAudio = args.includes('mp3') || args.includes('audio');
      if(!url || !url.startsWith('http')){
        return await sock.sendMessage(chatId, { text: `> ${toSC("usage")}: .download <link>\n> ${toSC("example")}: .download https://www.tiktok.com/...\n${footer}` }, { quoted: m });
      }
      await react('⬇️');
      await sock.sendMessage(chatId, { text: `> ${toSC("downloading")} ${platform(url)}...\n> ${toSC("no watermark")}` }, { quoted: m });

      const findFile = () => {
        if(!fs.existsSync(tmpDir)) return null;
        const files = fs.readdirSync(tmpDir).filter(f => !f.endsWith('.part') && fs.statSync(path.join(tmpDir,f)).size > 1000);
        return files.length ? path.join(tmpDir, files[0]) : null;
      };

      const tries = isAudio ? [
        `yt-dlp -x --audio-format mp3 --no-playlist -o "${path.join(tmpDir,'audio.%(ext)s')}" "${url}"`
      ] : [
        `yt-dlp -f "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/b" --merge-output-format mp4 --no-playlist -o "${path.join(tmpDir,'video.%(ext)s')}" "${url}"`,
        `yt-dlp -f "bv*+ba/b" --merge-output-format mp4 --no-playlist -o "${path.join(tmpDir,'video.%(ext)s')}" "${url}"`,
        `yt-dlp --no-playlist -o "${path.join(tmpDir,'video.%(ext)s')}" "${url}"`
      ];

      let file = null, lastErr = '';
      for(const cmd of tries){
        const r = await run(cmd);
        file = findFile();
        if(file) break;
        lastErr = r.err.slice(0,300);
        console.log('[dl try fail]', lastErr);
      }

      if(file){
        let final = file;
        if(!isAudio && !file.endsWith('.mp4') && !file.endsWith('.jpg') && !file.endsWith('.png') && !file.endsWith('.webp')){
          const outMp4 = path.join(tmpDir,'final.mp4');
          await run(`ffmpeg -y -i "${file}" -c:v libx264 -c:a aac -movflags +faststart "${outMp4}"`);
          if(fs.existsSync(outMp4) && fs.statSync(outMp4).size > 1000) final = outMp4;
        }
        if(isAudio){
          await sock.sendMessage(chatId, { audio: fs.readFileSync(final), mimetype: 'audio/mpeg', fileName: 'audio.mp3' }, { quoted: m });
        } else if(final.endsWith('.jpg') || final.endsWith('.png') || final.endsWith('.webp')){
          await sock.sendMessage(chatId, { image: fs.readFileSync(final), caption: `> ${platform(url)}\n${footer}` }, { quoted: m });
        } else {
          await sock.sendMessage(chatId, { video: fs.readFileSync(final), caption: `> ${platform(url)}\n${footer}`, fileName: 'video.mp4', mimetype: 'video/mp4' }, { quoted: m });
        }
        await react('✅'); return;
      }
      throw new Error(`${toSC("yt-dlp failed")}: ${lastErr || toSC("no file")}`);
    } catch(e){
      console.log('[download]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `> ${toSC("failed")} ${String(e.message||e).slice(0,300)}\n${footer}` }, { quoted: m });
    } finally {
      try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch(_){}
    }
  }
};
