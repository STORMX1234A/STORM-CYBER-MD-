'use strict'
import fs from 'fs'
import { exec } from 'child_process'
import { promisify } from 'util'
const run = promisify(exec)
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "trim",
  description: "Trim quoted audio/video or trim text",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const qmsg = m.msg?.contextInfo?.quotedMessage;
      const isMedia = qmsg && (qmsg.audioMessage || qmsg.videoMessage || qmsg.pttMessage || qmsg.imageMessage);
      // TEXT MODE - no quoted media, just trim spaces
      if(!isMedia){
        if(!args[0]) return await sock.sendMessage(chatId, { text: `${toSC("usage")}: .trim ${toSC("hello   world")} ${toSC("or reply to audio/video with")} .trim 0 10\n${footer}` }, { quoted: m });
        const trimmed = args.join(" ").trim().replace(/\s+/g, ' ');
        return await sock.sendMessage(chatId, { text: `${trimmed}\n\n${footer}` }, { quoted: m });
      }
      // MEDIA MODE - .trim <start> <end>  e.g. .trim 0 10 , .trim 5
      let start = parseFloat(args[0]) || 0;
      let end = parseFloat(args[1]);
      let dur = end ? (end - start) : 10;
      if(dur <= 0) dur = 10;
      if(dur > 60) dur = 60;
      await sock.sendMessage(chatId, { text: `${toSC("trimming")} ${start}s - ${start+dur}s... ✂️\n${footer}` }, { quoted: m });
      const { downloadContentFromMessage } = await import('@whiskeysockets/baileys');
      const isVideo = !!qmsg.videoMessage;
      const type = isVideo ? 'video' : 'audio';
      const msgObj = qmsg.videoMessage || qmsg.audioMessage || qmsg.pttMessage;
      const stream = await downloadContentFromMessage(msgObj, type);
      let buffer = Buffer.from([]);
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
      const ext = isVideo ? 'mp4' : 'mp3';
      const inPath = `./temp_trim_${Date.now()}.${ext}`;
      const outPath = `./temp_trim_out_${Date.now()}.${ext}`;
      fs.writeFileSync(inPath, buffer);
      await run(`ffmpeg -y -ss ${start} -t ${dur} -i "${inPath}" -c copy "${outPath}"`);
      const out = fs.readFileSync(outPath);
      if(isVideo) await sock.sendMessage(chatId, { video: out, mimetype: 'video/mp4', caption: footer }, { quoted: m });
      else await sock.sendMessage(chatId, { audio: out, mimetype: 'audio/mpeg' }, { quoted: m });
      fs.unlinkSync(inPath); fs.unlinkSync(outPath);
    } catch(e){
      console.log('[trim]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("trim failed")} - ${toSC("need ffmpeg + reply to media")}\n${footer}` }, { quoted: m });
    }
  }
};
