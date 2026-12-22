'use strict'
import { RULES } from '../rules.js';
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
  name: "imagemaker",
  description: "Create nice image with filters + text - no reply needed",
  aliases: ["imaker", "makimg", "imgmaker", "maker"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const text = args.join(' ').trim() || 'STORM X';
      console.log('[imagemaker] text:', text);
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("making your image")}...` }, { quoted: m });
      const W = 1080, H = 1080;
      const THEMES = [
        [15,32,39, 44,83,100],
        [255,81,47, 221,36,118],
        [142,45,226, 74,0,224],
        [33,147,176, 109,213,237],
        [247,151,30, 255,210,0],
        [35,37,38, 65,67,69],
        [255,106,136, 255,154,139],
        [0,242,96, 5,117,230],
      ];
      const th = THEMES[Math.floor(Math.random()*THEMES.length)];
      let img;
      let imgMsg = getImage(m.message);
      if(!imgMsg && m.quoted?.message) imgMsg = getImage(m.quoted.message);
      if(imgMsg){
        const stream = await downloadContentFromMessage(imgMsg, 'image');
        let buf = Buffer.alloc(0);
        for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
        img = await Jimp.read(buf);
        img.cover(W, H).contrast(0.15).brightness(0.02);
      } else {
        img = await Jimp.create(W, H);
        img.scan(0,0,W,H,function(x,y,idx){
          const t = y / H;
          this.bitmap.data[idx+0] = Math.floor(th[0] + (th[3]-th[0])*t);
          this.bitmap.data[idx+1] = Math.floor(th[1] + (th[4]-th[1])*t);
          this.bitmap.data[idx+2] = Math.floor(th[2] + (th[5]-th[2])*t);
          this.bitmap.data[idx+3] = 255;
        });
      }
      const fontBig = await Jimp.loadFont(Jimp.FONT_SANS_128_WHITE);
      const fontSmall = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
      const upper = text.toUpperCase().slice(0,30);
      const tw = Jimp.measureText(fontBig, upper);
      const tx = Math.max(20, W/2 - tw/2);
      // Shadow
      img.print(fontBig, tx+5, H/2-60+5, upper);
      img.print(fontBig, tx, H/2-60, upper);
      const sub = 'STORM X';
      const sw = Jimp.measureText(fontSmall, sub);
      img.print(fontSmall, W/2 - sw/2, H/2+100, sub);
      img.quality(95);
      const out = await img.getBufferAsync(Jimp.MIME_JPEG);
      await sock.sendMessage(chatId, { image: out, caption: `🎨 ${text}\n\n${footer}` }, { quoted: m });
    } catch(e){
      console.log('[imagemaker ERROR]', e);
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}: ${String(e.message||e).slice(0,150)}\n${footer}` }, { quoted: m });
    }
  }
};
