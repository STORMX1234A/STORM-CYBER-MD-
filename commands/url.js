'use strict'
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function getMedia(msg){
  if(!msg) return null;
  if(msg.imageMessage) return { type: 'image', msg: msg.imageMessage, ext: 'jpg' };
  if(msg.videoMessage) return { type: 'video', msg: msg.videoMessage, ext: 'mp4' };
  if(msg.audioMessage) return { type: 'audio', msg: msg.audioMessage, ext: 'mp3' };
  if(msg.documentMessage) return { type: 'document', msg: msg.documentMessage, ext: 'bin' };
  if(msg.stickerMessage) return { type: 'sticker', msg: msg.stickerMessage, ext: 'webp' };
  if(msg.viewOnceMessageV2?.message) return getMedia(msg.viewOnceMessageV2.message);
  if(msg.viewOnceMessage?.message) return getMedia(msg.viewOnceMessage.message);
  if(msg.extendedTextMessage?.contextInfo?.quotedMessage) return getMedia(msg.extendedTextMessage.contextInfo.quotedMessage);
  return null;
}
export default {
  name: "url",
  description: "Upload replied-to media to a link, or download media from a URL.",
  usage: ".url (reply to media) | .url <http(s) URL>", 
  aliases: ["geturl", "upload", "link", "dlurl"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      const input = args.join(' ').trim();
      // 1. If user gave a URL -> download it
      if(input.startsWith('http')){
        await react('⬇️');
        await sock.sendMessage(chatId, { text: `⏳ ${toSC("downloading")}...` }, { quoted: m });
        const r = await fetch(input, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if(!r.ok) throw new Error('download failed');
        const buf = Buffer.from(await r.arrayBuffer());
        const ct = r.headers.get('content-type') || '';
        if(ct.includes('image')) await sock.sendMessage(chatId, { image: buf, caption: `🔗 ${input}\n\n${footer}` }, { quoted: m });
        else if(ct.includes('video')) await sock.sendMessage(chatId, { video: buf, caption: `🔗 ${input}\n\n${footer}` }, { quoted: m });
        else if(ct.includes('audio')) await sock.sendMessage(chatId, { audio: buf, mimetype: 'audio/mp4' }, { quoted: m });
        else await sock.sendMessage(chatId, { document: buf, fileName: 'file_' + Date.now(), caption: footer }, { quoted: m });
        await react('✅');
        return;
      }
      // 2. Reply media -> upload to URL
      let media = getMedia(m.message);
      if(!media && m.quoted?.message) media = getMedia(m.quoted.message);
      if(!media){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("usage")}:\n\n1️⃣ ${toSC("media to link")}:\n${toSC("reply to image/video/audio")} .url\n\n2️⃣ ${toSC("link to media")}:\n.url https://example.com/pic.jpg\n\n${footer}` }, { quoted: m });
      }
      await react('🔗');
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("uploading")}...` }, { quoted: m });
      const stream = await downloadContentFromMessage(media.msg, media.type === 'document' || media.type === 'sticker' ? media.type : media.type);
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      // Upload to Catbox - free, no key
      const form = new FormData();
      form.append('reqtype', 'fileupload');
      form.append('fileToUpload', new Blob([buf], { type: media.type === 'image' ? 'image/jpeg' : media.type === 'video' ? 'video/mp4' : 'application/octet-stream' }), `storm_${Date.now()}.${media.ext}`);
      const res = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: form });
      const url = (await res.text()).trim();
      if(!url.startsWith('http')) throw new Error('upload failed: ' + url);
      await sock.sendMessage(chatId, { text: `🔗 ${toSC("your link")}\n\n${url}\n\n📁 ${toSC("type")}: ${media.type}\n📦 ${toSC("size")}: ${(buf.length/1024).toFixed(1)} KB\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[url]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,150)}\n${footer}` }, { quoted: m });
    }
  }
};
