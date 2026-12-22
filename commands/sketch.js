'use strict'
import { Jimp } from 'jimp';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "sketch",
  description: "Turn image into pencil sketch",
  aliases: ["pencil", "pencilsketch", "draw"],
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
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("reply to an image")} .sketch\n${footer}` }, { quoted: m });
      }
      await react('✏️');
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      let img = await Jimp.read(buf);
      if(img.bitmap.width > 800) img.resize(800, Jimp.AUTO);
      // Pencil sketch: grey -> invert -> blur -> dodge blend via composite
      const grey = img.clone().greyscale();
      const inv = grey.clone().invert();
      inv.blur(8);
      // Dodge: result = grey / (255 - blurredInv)
      grey.scan(0,0,grey.bitmap.width,grey.bitmap.height,(x,y,idx)=>{
        const g = grey.bitmap.data[idx];
        const b = inv.bitmap.data[idx];
        const v = b === 255 ? 255 : Math.min(255, (g * 255) / (255 - b));
        grey.bitmap.data[idx]=v; grey.bitmap.data[idx+1]=v; grey.bitmap.data[idx+2]=v;
      });
      grey.contrast(0.15);
      const outBuf = await grey.getBufferAsync(Jimp.MIME_JPEG);
      await sock.sendMessage(chatId, { image: outBuf, caption: `✏️ ${toSC("pencil sketch")}\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[sketch]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
