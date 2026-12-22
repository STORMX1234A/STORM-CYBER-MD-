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
export default {
  name: "noise",
  description: "Add film grain noise / Remove noise",
  aliases: ["grain", "noisify", "denoise", "cleannoise"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      let imgMsg = getImage(m.message);
      if(!imgMsg && m.quoted?.message) imgMsg = getImage(m.quoted.message);
      if(!imgMsg){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("reply to an image")}\n\n${toSC("usage")}:\n.noise - ${toSC("add film grain")}\n.noise strong - ${toSC("heavy grain")}\n.noise soft - ${toSC("light grain")}\n.noise remove - ${toSC("remove noise / clean")}\n${footer}` }, { quoted: m });
      }
      const mode = (args[0]||'normal').toLowerCase();
      await react('📺');
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("processing noise")}...` }, { quoted: m });
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      let img = await Jimp.read(buf);
      const w = img.bitmap.width, h = img.bitmap.height;
      if(mode === 'remove' || mode === 'clean' || mode === 'denoise'){
        // Denoise: blur to smooth noise + contrast to restore detail
        img.blur(1).contrast(0.08).color([{ apply: 'saturate', params: [5] }]);
      } else {
        // Add grain
        const strength = mode === 'strong' ? 45 : mode === 'soft' ? 12 : 25;
        img.scan(0,0,w,h,function(x,y,idx){
          const n = (Math.random() - 0.5) * strength;
          for(let c=0;c<3;c++){
            let v = this.bitmap.data[idx+c] + n;
            this.bitmap.data[idx+c] = Math.max(0, Math.min(255, v));
          }
        });
        if(mode === 'strong') img.contrast(0.05);
      }
      img.quality(100);
      const outBuf = await img.getBufferAsync(Jimp.MIME_JPEG);
      const label = (mode === 'remove' || mode === 'clean' || mode === 'denoise') ? 'noise removed 🧹' : `noise added - ${mode}`;
      await sock.sendMessage(chatId, { image: outBuf, caption: `📺 ${toSC(label)}\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[noise]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
