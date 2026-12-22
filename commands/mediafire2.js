'use strict'
import fs from 'fs';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "mediafire2",
  description: "Download from MediaFire link - any file",
  aliases: ["mf", "mediafire", "mfdl", "mf2"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    const tmp = '/tmp/mf_' + Date.now();
    try {
      const url = args.join(' ').trim();
      if(!url || !url.includes('mediafire.com')){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("usage")}: .mediafire2 <mediafire link>\n\n${toSC("example")}: .mediafire2 https://www.mediafire.com/file/xxxxx/file.zip\n\n${toSC("works with")}: zip, apk, mp4, mp3, pdf, images, any file\n${footer}` }, { quoted: m });
      }
      await react('⬇️');
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("fetching mediafire")}...\n🔗 ${url}` }, { quoted: m });
      // 1. Fetch MediaFire page
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120 Safari/537.36', 'Accept': 'text/html' } });
      const html = await res.text();
      // 2. Extract direct download link - multiple patterns
      let dlLink = null;
      const patterns = [
        /https:\/\/download\d+\.mediafire\.com\/[^"'\\\s]+/g,
        /"downloadButton"[^>]*href="([^"]+)"/,
        /id="downloadButton"[^>]*href="([^"]+)"/,
        /href="(https:\/\/download[^"]+)"/,
        /data-href="([^"]*download[^"]*)"/,
      ];
      for(const pat of patterns){
        const match = html.match(pat);
        if(match){
          dlLink = match[1] || match[0];
          if(dlLink) break;
        }
      }
      // 3. Extract filename + size
      let filename = 'mediafire_file';
      const nameMatch = html.match(/<div class="filename"[^>]*>([^<]+)<\/div>/) || html.match(/<title>([^-]+)- MediaFire/) || html.match(/download_filename[^>]*value="([^"]+)"/);
      if(nameMatch) filename = nameMatch[1].trim().replace(/[<>:"\/\\|?*]/g,'').trim() || filename;
      let size = '';
      const sizeMatch = html.match(/<div class="details"[^>]*>[\s\S]{0,300}?([0-9.]+ ?[KMG]B)/) || html.match(/File size:.*?([0-9.]+ ?[KMG]B)/i);
      if(sizeMatch) size = sizeMatch[1];
      if(!dlLink) throw new Error('Could not get download link - link may be expired / private');
      // Clean link
      dlLink = dlLink.replace(/&amp;/g, '&');
      console.log('[mediafire2] dl:', dlLink.slice(0,100), 'file:', filename);
      await sock.sendMessage(chatId, { text: `📦 ${toSC("found")}: ${filename}\n📏 ${toSC("size")}: ${size || 'unknown'}\n⏳ ${toSC("downloading")}...` }, { quoted: m });
      // 4. Download file
      const r2 = await fetch(dlLink, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if(!r2.ok) throw new Error('download failed: ' + r2.status);
      const buf = Buffer.from(await r2.arrayBuffer());
      console.log('[mediafire2] size:', buf.length);
      if(buf.length < 100) throw new Error('file too small / expired');
      // 5. Send by type
      const ext = filename.split('.').pop().toLowerCase();
      if(['jpg','jpeg','png','webp'].includes(ext)) await sock.sendMessage(chatId, { image: buf, caption: `📦 ${filename}\n📏 ${size}\n\n${footer}` }, { quoted: m });
      else if(['mp4','mov','mkv'].includes(ext)) await sock.sendMessage(chatId, { video: buf, caption: `📦 ${filename}\n📏 ${size}\n\n${footer}` }, { quoted: m });
      else if(['mp3','ogg','wav','m4a'].includes(ext)) await sock.sendMessage(chatId, { audio: buf, mimetype: 'audio/mp4', fileName: filename }, { quoted: m });
      else await sock.sendMessage(chatId, { document: buf, fileName: filename, caption: `📦 ${filename}\n📏 ${size}\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[mediafire2]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,150)}\n${toSC("check if link is public and not expired")}\n${footer}` }, { quoted: m });
    } finally {
      try { if(fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch(_){}
    }
  }
};
