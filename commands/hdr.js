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
  name: "hdr",
  description: "Apply HDR effect to photo",
  aliases: ["hdreff", "hdrphoto", "hdrify"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      let imgMsg = getImage(m.message);
      if(!imgMsg && m.quoted?.message) imgMsg = getImage(m.quoted.message);
      if(!imgMsg){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("reply to an image")}\n${toSC("usage")}: .hdr\n${toSC("usage")}: .hdr strong | .hdr soft\n${footer}` }, { quoted: m });
      }
      const mode = (args[0]||'normal').toLowerCase();
      const strength = mode === 'strong' ? 1.5 : mode === 'soft' ? 0.6 : 1;
      await react('🌈');
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("applying hdr")}...` }, { quoted: m });
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      let img = await Jimp.read(buf);
      const ow = img.bitmap.width, oh = img.bitmap.height;
      // HDR look: tone-map + micro-contrast + saturation + clarity
      // 1. Lift shadows / recover highlights via brightness + contrast
      img.brightness(0.02 * strength).contrast(0.18 * strength);
      // 2. Saturation boost
      img.color([{ apply: 'saturate', params: [28 * strength] }]);
      // 3. Clarity / micro-contrast - unsharp mask via convolution
      img.convolute([[0,-0.4*strength,0],[-0.4*strength,1+1.6*strength,-0.4*strength],[0,-0.4*strength,0]]);
      // 4. HDR tone curve - S-curve per pixel for punchy shadows/highlights
      img.scan(0,0,ow,oh,function(x,y,idx){
        for(let c=0;c<3;c++){
          let v = this.bitmap.data[idx+c] / 255;
          // S-curve: darks darker, lights lighter, mids punchy
          v = v < 0.5 ? v * v * (3 - 2*v) * 0.9 + v*0.1 : v;
          v = Math.pow(v, 0.92); // slight gamma lift
          this.bitmap.data[idx+c] = Math.max(0, Math.min(255, v*255));
        }
      });
      // 5. Final vibrance
      img.color([{ apply: 'saturate', params: [8 * strength] }]);
      img.quality(100);
      const outBuf = await img.getBufferAsync(Jimp.MIME_JPEG);
      await sock.sendMessage(chatId, { image: outBuf, caption: `🌈 ${toSC("hdr applied")} (${mode})\n${toSC("try")}: .hdr soft / .hdr strong\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[hdr]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
