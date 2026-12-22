'use strict'
import { Jimp } from 'jimp';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function getImage(msg){
  if(!msg) return null;
  if(msg.imageMessage) return msg.imageMessage;
  if(msg.viewOnceMessageV2?.message?.imageMessage) return msg.viewOnceMessageV2.message.imageMessage;
  if(msg.viewOnceMessage?.message?.imageMessage) return msg.viewOnceMessage.message.imageMessage;
  if(msg.extendedTextMessage?.contextInfo?.quotedMessage) return getImage(msg.extendedTextMessage.contextInfo.quotedMessage);
  return null;
}
// Local fallback: smart tint - turns B&W into warm colorized look
async function localColorize(buf, style){
  const img = await Jimp.read(buf);
  img.greyscale().contrast(0.1);
  // Colorize by luminance: shadows -> blue/brown, mids -> skin/warm, highlights -> light
  img.scan(0,0,img.bitmap.width,img.bitmap.height,function(x,y,idx){
    const v = this.bitmap.data[idx]; // R=G=B in greyscale
    let r,g,b;
    if(style === 'cool'){
      r = v*0.75; g = v*0.88; b = Math.min(255, v*1.15+10);
    } else if(style === 'vintage'){
      r = Math.min(255, v*1.12+8); g = v*0.95; b = v*0.72;
    } else { // natural
      r = Math.min(255, v*1.05+6); g = v*0.98; b = v*0.88;
    }
    this.bitmap.data[idx]=r; this.bitmap.data[idx+1]=g; this.bitmap.data[idx+2]=b;
  });
  img.quality(100);
  return await img.getBufferAsync(Jimp.MIME_JPEG);
}
export default {
  name: "colorize",
  description: "Colorize black & white photo",
  aliases: ["colorise", "bw2color", "color", "colourize"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      let imgMsg = getImage(m.message);
      if(!imgMsg && m.quoted?.message) imgMsg = getImage(m.quoted.message);
      if(!imgMsg){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("reply to a black & white image")}\n${toSC("usage")}: .colorize\n${toSC("styles")}: .colorize natural | .colorize cool | .colorize vintage\n${footer}` }, { quoted: m });
      }
      const style = (args[0]||'natural').toLowerCase();
      const useStyle = ['natural','cool','vintage'].includes(style) ? style : 'natural';
      await react('🎨');
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("colorizing")}...` }, { quoted: m });
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      let outBuf = null, usedAI = false;
      // Try real AI colorize - HuggingFace free inference (no key needed for public model, may be slow)
      try {
        const r = await fetch('https://api-inference.huggingface.co/models/ehsandev/colorize', { method: 'POST', body: buf, headers: { 'Content-Type': 'image/jpeg' } });
        if(r.ok && r.headers.get('content-type')?.includes('image')){
          outBuf = Buffer.from(await r.arrayBuffer());
          usedAI = true;
        }
      } catch(_){}
      if(!outBuf) outBuf = await localColorize(buf, useStyle);
      await sock.sendMessage(chatId, { image: outBuf, caption: `🎨 ${toSC("colorized")} (${useStyle})${usedAI ? ' - AI' : ''}\n${toSC("try other styles")}: .colorize cool / .colorize vintage\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[colorize]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
