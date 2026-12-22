'use strict'
import { Jimp } from 'jimp'
import { downloadContentFromMessage } from '@whiskeysockets/baileys'

function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}

export default {
  name: "anime2",
  description: "Stable anime filter",
  aliases: ["animev2", "toon2", "cartoon2"],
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
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("reply to an image")} .anime2\n${footer}` }, { quoted: m });
      }
      await react('🎨');
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);

      let img = await Jimp.read(buf);
      // 1. Keep size stable - max 800
      if (img.bitmap.width > 800) {
        const nh = Math.round(img.bitmap.height * 800 / img.bitmap.width);
        img.resize({ w: 800, h: nh });
      }

      // 2. Smooth skin - light blur, NOT heavy
      let smooth = img.clone();
      smooth.blur(2);

      // 3. Flatten colours - posterize = anime flat look
      // Jimp posterize(levels) - 4 = stable, not blown out
      smooth.posterize(4);

      // 4. Gentle anime colour - NOT over-saturated
      // contrast up a bit, brightness up a bit, saturation +15% only
      smooth.contrast(0.12);
      smooth.brightness(0.05);

      // manual saturation control - safe
      smooth.scan(0, 0, smooth.bitmap.width, smooth.bitmap.height, function(x, y, idx){
        let r = this.bitmap.data[idx], g = this.bitmap.data[idx+1], b = this.bitmap.data[idx+2];
        let avg = (r+g+b)/3;
        // 1.15 = +15% saturation, your old one was like 2.5x = neon
        this.bitmap.data[idx]   = Math.max(0, Math.min(255, avg + (r-avg)*1.15));
        this.bitmap.data[idx+1] = Math.max(0, Math.min(255, avg + (g-avg)*1.15));
        this.bitmap.data[idx+2] = Math.max(0, Math.min(255, avg + (b-avg)*1.15));
      });

      // 5. Clean dark edges - edge detect from original, overlay lightly
      let edges = img.clone().greyscale().contrast(0.5);
      // simple edge: compare with blurred version
      let blurred = img.clone().greyscale().blur(1);
      edges.scan(0, 0, edges.bitmap.width, edges.bitmap.height, function(x, y, idx){
        let e = Math.abs(this.bitmap.data[idx] - blurred.bitmap.data[idx]) * 2.2;
        // only keep strong edges, make them black
        let v = e > 28 ? 0 : 255;
        this.bitmap.data[idx] = v; this.bitmap.data[idx+1] = v; this.bitmap.data[idx+2] = v;
      });

      // 6. Composite edges at 35% - visible but not harsh
      edges.opacity(0.35);
      smooth.composite(edges, 0, 0);

      // 7. Final polish
      smooth.contrast(0.05);

      let outBuf;
      try { outBuf = await smooth.getBuffer("image/jpeg"); } catch { outBuf = await smooth.getBufferAsync(Jimp.MIME_JPEG); }

      await sock.sendMessage(chatId, { image: outBuf, caption: `🎨 ${toSC("anime stable v2")}\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[anime2]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,200)}\n${footer}` }, { quoted: m });
    }
  }
};
