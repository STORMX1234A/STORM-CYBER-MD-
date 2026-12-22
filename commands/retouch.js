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
  if(msg.extendedTextMessage?.contextInfo?.quotedMessage) return getImage(msg.extendedTextMessage.contextInfo.quotedMessage);
  return null;
}
export default {
  name: "retouch",
  description: "Retouch photo - smooth skin, brighten, clean",
  aliases: ["retouchphoto", "beautify", "beauty", "smoothskin", "face", "glow"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      let imgMsg = getImage(m.message);
      if(!imgMsg && m.quoted?.message) imgMsg = getImage(m.quoted.message);
      if(!imgMsg){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("reply to a photo")}\n\n${toSC("usage")}:\n.retouch - ${toSC("normal retouch")}\n.retouch soft - ${toSC("light, natural")}\n.retouch strong - ${toSC("heavy smooth + glow")}\n.retouch glow - ${toSC("extra glow + bright")}\n.retouch clean - ${toSC("clean + sharp")}\n${footer}` }, { quoted: m });
      }
      const mode = (args[0]||'normal').toLowerCase();
      await react('✨');
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("retouching your photo")}...` }, { quoted: m });
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      const original = await Jimp.read(buf);
      // Clone for skin smoothing
      const smooth = original.clone();
      if(mode === 'soft') smooth.blur(1);
      else if(mode === 'strong') smooth.blur(3);
      else if(mode === 'glow') smooth.blur(2);
      else if(mode === 'clean') smooth.blur(1);
      else smooth.blur(2);
      // Blend: 50-70% smooth + original = smooth skin but keeps eyes/hair sharp
      const blendAmt = mode === 'strong' ? 0.75 : mode === 'soft' ? 0.4 : mode === 'clean' ? 0.35 : 0.55;
      original.composite(smooth, 0, 0, { mode: Jimp.BLEND_SOURCE_OVER, opacitySource: blendAmt });
      // Retouch adjustments
      if(mode === 'glow'){
        original.brightness(0.12).contrast(0.08).color([{ apply: 'saturate', params: [10] }]);
      } else if(mode === 'strong'){
        original.brightness(0.08).contrast(0.1).color([{ apply: 'saturate', params: [8] }]);
      } else if(mode === 'clean'){
        original.brightness(0.05).contrast(0.12).sharpen();
      } else if(mode === 'soft'){
        original.brightness(0.04).contrast(0.05);
      } else {
        original.brightness(0.06).contrast(0.08).color([{ apply: 'saturate', params: [5] }]);
      }
      original.quality(100);
      const out = await original.getBufferAsync(Jimp.MIME_JPEG);
      const label = mode === 'soft' ? 'soft retouch 🌸' : mode === 'strong' ? 'strong retouch 💎' : mode === 'glow' ? 'glow retouch ✨' : mode === 'clean' ? 'clean retouch 🧼' : 'retouched ✨';
      await sock.sendMessage(chatId, { image: out, caption: `✨ ${toSC(label)}\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[retouch]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
