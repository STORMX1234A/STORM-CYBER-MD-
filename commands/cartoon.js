'use strict'
import { Jimp } from 'jimp';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "cartoon",
  description: "Turn image into cartoon",
  aliases: ["toon", "cartoonify"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      const ctx = m.message?.extendedTextMessage?.contextInfo;
      const quotedMsg = ctx?.quotedMessage;
      let imgMsg = null;
      if(quotedMsg?.imageMessage) imgMsg = quotedMsg.imageMessage;
      else if(m.message?.imageMessage) imgMsg = m.message.imageMessage;
      if(!imgMsg){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("reply to an image")} .cartoon\n${footer}` }, { quoted: m });
      }
      await react('🎭');
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      let img = await Jimp.read(buf);
      if(img.bitmap.width > 800) img.resize(800, Jimp.AUTO);
      // Cartoon: smooth + posterize + saturate + contrast + edge darkening
      img.blur(2).posterize(5).color([{ apply: 'saturate', params: [35] }]).contrast(0.18).brightness(0.03);
      // Simple edge: darken high-contrast pixels
      const edge = img.clone().greyscale();
      edge.scan(0,0,edge.bitmap.width,edge.bitmap.height,(x,y,idx)=>{
        if(x===0||y===0) return;
        const cur = edge.bitmap.data[idx];
        const left = edge.bitmap.data[idx-4]||cur;
        const up = edge.bitmap.data[idx - edge.bitmap.width*4]||cur;
        const diff = Math.abs(cur-left)+Math.abs(cur-up);
        if(diff > 45){
          img.bitmap.data[idx]*=0.35; img.bitmap.data[idx+1]*=0.35; img.bitmap.data[idx+2]*=0.35;
        }
      });
      const outBuf = await img.getBufferAsync(Jimp.MIME_JPEG);
      await sock.sendMessage(chatId, { image: outBuf, caption: `🎭 ${toSC("cartoon")}\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[cartoon]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
