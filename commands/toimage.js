'use strict'
import fs from 'fs';
import { exec } from 'child_process';

function toSC(s){const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('')}
const run = (cmd) => new Promise((res, rej) => exec(cmd, (e, out, err) => e ? rej(new Error(err || e.message)) : res(out)));

export default {
  name: "toimage",
  aliases: ["toimg", "topng"],
  execute: async (sock, m, args) => {
    try {
      const msg = m.message || {};
      const ctx = msg.extendedTextMessage?.contextInfo || msg.imageMessage?.contextInfo || msg.videoMessage?.contextInfo || msg.stickerMessage?.contextInfo || {};
      const quoted = ctx.quotedMessage;

      const check = (obj) => {
        if(!obj) return null;
        if(obj.stickerMessage) return { m: obj.stickerMessage, t: 'sticker' };
        if(obj.imageMessage) return { m: obj.imageMessage, t: 'image' };
        if(obj.videoMessage) return { m: obj.videoMessage, t: 'video' };
        if(obj.documentMessage) return { m: obj.documentMessage, t: 'document' };
        if(obj.viewOnceMessageV2?.message) return check(obj.viewOnceMessageV2.message);
        if(obj.viewOnceMessage?.message) return check(obj.viewOnceMessage.message);
        return null;
      };

      let found = check(quoted) || check(msg);
      if(!found) return await sock.sendMessage(m.chat, { text: `❌ ${toSC("send or reply to sticker / image / video")}` }, { quoted: m });

      // CONVERTING - DO NOT DELETE, stays
      await sock.sendMessage(m.chat, { text: `⏳ ${toSC("converting...")}` }, { quoted: m });

      const { downloadContentFromMessage } = await import('@whiskeysockets/baileys');
      const stream = await downloadContentFromMessage(found.m, found.t === 'document' ? 'document' : found.t);
      let buffer = Buffer.from([]);
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
      if(!buffer.length) throw new Error(toSC("empty media"));

      if(!fs.existsSync('./temp')) fs.mkdirSync('./temp');
      const id = Date.now();
      const inPath = `./temp/toimg_${id}.webp`;
      const outPath = `./temp/toimg_${id}.png`;
      fs.writeFileSync(inPath, buffer);

      let outBuf;
      if(found.t === 'image'){
        outBuf = buffer;
      } else if(found.t === 'video'){
        const vPath = `./temp/toimg_${id}.mp4`;
        fs.writeFileSync(vPath, buffer);
        await run(`ffmpeg -y -v error -i "${vPath}" -vframes 1 "${outPath}"`);
        outBuf = fs.readFileSync(outPath);
        try{ fs.unlinkSync(vPath); }catch{}
      } else {
        // STICKER - magick handles ANIM webp, ffmpeg/sharp do NOT on Termux
        // [0] = first frame for animated stickers
        try {
          await run(`magick "${inPath}[0]" "${outPath}"`);
          outBuf = fs.readFileSync(outPath);
        } catch(e1) {
          console.log('magick fail, trying dwebp', e1.message);
          try {
            await run(`dwebp "${inPath}" -o "${outPath}"`);
            outBuf = fs.readFileSync(outPath);
          } catch(e2) {
            // LAST FALLBACK: send webp as-is, WhatsApp shows it as image
            outBuf = buffer;
          }
        }
      }

      try{ fs.unlinkSync(inPath); }catch{}
      try{ fs.unlinkSync(outPath); }catch{}

      await sock.sendMessage(m.chat, {
        image: outBuf,
        caption: `> ${toSC("powered by storm")} 𝐗`
      }, { quoted: m });

    } catch (e) {
      console.log('[toimage]', e);
      await sock.sendMessage(m.chat, { text: `❌ ${toSC("failed")}: ${e.message}` }, { quoted: m });
    }
  }
};
