'use strict'
import { Jimp } from 'jimp';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
// Real oil-paint effect: for each pixel, pick most common color in radius = painterly strokes
async function oilPaint(img, radius = 4, intensity = 30){
  const { width, height } = img.bitmap;
  const src = img.clone();
  const out = img.clone();
  for(let y=0; y<height; y++){
    for(let x=0; x<width; x++){
      const hist = new Map();
      for(let dy=-radius; dy<=radius; dy++){
        for(let dx=-radius; dx<=radius; dx++){
          const nx = Math.min(width-1, Math.max(0, x+dx));
          const ny = Math.min(height-1, Math.max(0, y+dy));
          const c = Jimp.intToRGBA(src.getPixelColor(nx, ny));
          const key = `${Math.floor(c.r/intensity)*intensity},${Math.floor(c.g/intensity)*intensity},${Math.floor(c.b/intensity)*intensity}`;
          if(!hist.has(key)) hist.set(key, { count:0, r:0, g:0, b:0, a:0 });
          const h = hist.get(key); h.count++; h.r+=c.r; h.g+=c.g; h.b+=c.b; h.a+=c.a;
        }
      }
      let best = null;
      for(const h of hist.values()){ if(!best || h.count > best.count) best = h; }
      const r = Math.floor(best.r / best.count);
      const g = Math.floor(best.g / best.count);
      const b = Math.floor(best.b / best.count);
      const a = Math.floor(best.a / best.count);
      out.setPixelColor(Jimp.rgbaToInt(r,g,b,a), x, y);
    }
  }
  return out;
}
export default {
  name: "oilpaint",
  description: "Turn image into oil painting",
  aliases: ["oil", "painting", "oilpainting"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      // Get image: quoted image OR image sent with caption .oilpaint
      const ctx = m.message?.extendedTextMessage?.contextInfo;
      const quotedMsg = ctx?.quotedMessage;
      let imgMsg = null;
      if(quotedMsg?.imageMessage) imgMsg = quotedMsg.imageMessage;
      else if(m.message?.imageMessage) imgMsg = m.message.imageMessage;
      if(!imgMsg){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("reply to an image")}\n${toSC("usage")}: ${toSC("reply")} .oilpaint\n${footer}` }, { quoted: m });
      }
      await react('🎨');
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      let img = await Jimp.read(buf);
      // Resize big images for speed, keep quality
      if(img.bitmap.width > 800) img.resize(800, Jimp.AUTO);
      // Oil paint + slight boost to look like canvas
      img = await oilPaint(img, 4, 30);
      img.contrast(0.08).color([{ apply: 'saturate', params: [18] }]);
      const outBuf = await img.getBufferAsync(Jimp.MIME_JPEG);
      await sock.sendMessage(chatId, { image: outBuf, caption: `🎨 ${toSC("oil painting")}\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[oilpaint]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
