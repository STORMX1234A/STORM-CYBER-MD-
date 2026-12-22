'use strict'
import { Jimp } from 'jimp';
import jsQR from 'jsqr';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "qrscan",
  description: "Scan / decode QR code from image",
  aliases: ["qrread", "scanqr", "decodeqr", "readqr"],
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
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("reply to a qr image")}\n${toSC("usage")}: ${toSC("reply")} .qrscan\n${toSC("or send image with caption")} .qrscan\n${footer}` }, { quoted: m });
      }
      await react('📷');
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      const img = await Jimp.read(buf);
      // Try original + enlarged + greyscale for better scan
      let result = null;
      const tries = [img.clone(), img.clone().greyscale().contrast(0.3), img.clone().scale(2)];
      for(const t of tries){
        const code = jsQR(new Uint8ClampedArray(t.bitmap.data), t.bitmap.width, t.bitmap.height);
        if(code?.data){ result = code.data; break; }
      }
      if(!result){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("no qr code found")}\n${toSC("make sure image is clear and qr is not cropped")}\n${footer}` }, { quoted: m });
      }
      const isLink = /^https?:\/\//i.test(result.trim());
      const isWifi = result.startsWith('WIFI:');
      let extra = '';
      if(isWifi){
        const ssid = (result.match(/S:([^;]+)/)||[])[1] || '-';
        const pass = (result.match(/P:([^;]+)/)||[])[1] || '-';
        extra = `\n📶 ${toSC("wifi")}: ${ssid}\n🔑 ${toSC("password")}: ${pass}`;
      }
      const text = `✅ ${toSC("qr scanned")}\n\n` +
        `${isLink ? '🔗' : '📄'} ${toSC("content")}:\n${result}${extra}\n\n` +
        `${isLink ? `🔗 ${toSC("link")}: ${result.trim()}\n\n` : ''}` +
        `${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[qrscan]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
