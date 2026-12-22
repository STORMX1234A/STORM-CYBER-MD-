'use strict'
import fs from 'fs'
import path from 'path'
import { Jimp } from 'jimp'
import { removeBackground } from '@imgly/background-removal'
import { downloadContentFromMessage } from '@whiskeysockets/baileys'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "blur2",
  description: "Free local AI Portrait blur - no key",
  aliases: ["portrait", "portraitblur", "bgblur", "bokeh"],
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
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("reply to an image")} .blur2\n${footer}` }, { quoted: m });
      }
      await react('📸');
      await sock.sendMessage(chatId, { text: `📸 ${toSC("free local ai cutting you out... let it take time 60-90s first time")}` }, { quoted: m });
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);

      // shrink first so phone doesn't OOM - faster
      let small = await Jimp.read(buf);
      if (small.bitmap.width > 720) {
        const nh = Math.round(small.bitmap.height * 720 / small.bitmap.width);
        small.resize({ w: 720, h: nh });
      }
      let smallBuf;
      try { smallBuf = await small.getBuffer("image/jpeg"); } catch { smallBuf = await small.getBufferAsync(Jimp.MIME_JPEG); }

      console.log('[blur2] free wasm ai starting...');
      const cutBlob = await removeBackground(smallBuf);
      const cutBuf = Buffer.from(await cutBlob.arrayBuffer());
      console.log('[blur2] wasm done, size', cutBuf.length);

      let orig = small;
      let person = await Jimp.read(cutBuf);
      let bg = orig.clone();
      bg.blur(10); bg.blur(10); bg.brightness(-0.08);
      person.contrast(0.08);
      bg.composite(person, 0, 0);
      let outBuf;
      try { outBuf = await bg.getBuffer("image/jpeg"); } catch { outBuf = await bg.getBufferAsync(Jimp.MIME_JPEG); }
      await sock.sendMessage(chatId, { image: outBuf, caption: `📸 ${toSC("s27 ultra portrait")} • ${toSC("free local ai")}\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[blur2]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,250)}\n${footer}` }, { quoted: m });
    }
  }
};
