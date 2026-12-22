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
  if(msg.extendedTextMessage?.contextInfo?.quotedMessage){
    return getImage(msg.extendedTextMessage.contextInfo.quotedMessage);
  }
  if(msg.imageMessage) return msg.imageMessage;
  return null;
}
export default {
  name: "upscale",
  description: "Upscale / enhance image 2x or 4x",
  aliases: ["enhance", "hd", "upscaleimg", "4k"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid || m.key?.participant;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      console.log('[upscale] triggered', { chatId, hasMsg: !!m.message, keys: Object.keys(m.message||{}) });
      // Try ALL places image can be
      let imgMsg = getImage(m.message) || getImage(m.quotedMessage) || getImage(m.msg);
      // Also try m.quoted directly if your handler sets it
      if(!imgMsg && m.quoted?.message) imgMsg = getImage(m.quoted.message);
      if(!imgMsg && m.quoted?.imageMessage) imgMsg = m.quoted.imageMessage;
      if(!imgMsg){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("no image found")}\n${toSC("reply to image with")}: .upscale\n${toSC("or send image with caption")}: .upscale\n${footer}` }, { quoted: m });
      }
      let factor = parseInt(args?.[0]) || 2;
      if(![2,3,4].includes(factor)) factor = 2;
      await react('✨');
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("upscaling")} ${factor}x...` }, { quoted: m });
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      console.log('[upscale] downloaded', buf.length);
      let img = await Jimp.read(buf);
      const ow = img.bitmap.width, oh = img.bitmap.height;
      img.resize(ow * factor, oh * factor, Jimp.RESIZE_BICUBIC);
      img.contrast(0.08).brightness(0.02);
      img.convolute([[0,-1,0],[-1,5,-1],[0,-1,0]]);
      img.quality(100);
      const outBuf = await img.getBufferAsync(Jimp.MIME_JPEG);
      await sock.sendMessage(chatId, { image: outBuf, caption: `✨ ${toSC("upscaled")} ${factor}x\n${ow}x${oh} → ${ow*factor}x${oh*factor}\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[upscale ERROR]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}: ${String(e.message||e).slice(0,200)}\n${footer}` }, { quoted: m });
    }
  }
};
