'use strict'
import fs from 'fs'
import { exec } from 'child_process'
import { promisify } from 'util'
const run = promisify(exec)
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
async function dl(msgObj, type){
  const { downloadContentFromMessage } = await import('@whiskeysockets/baileys');
  const stream = await downloadContentFromMessage(msgObj, type);
  let b = Buffer.from([]);
  for await (const c of stream) b = Buffer.concat([b, c]);
  return b;
}
export default {
  name: "avimix",
  description: "Mix audio + video into one video",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const qmsg = m.msg?.contextInfo?.quotedMessage;
      const cur = m.msg;
      // Find video + audio from quoted + current message
      let videoBuf = null, audioBuf = null;
      // current
      if(cur?.videoMessage) videoBuf = await dl(cur.videoMessage, 'video');
      if(cur?.audioMessage || cur?.pttMessage) audioBuf = await dl(cur.audioMessage || cur.pttMessage, 'audio');
      // quoted
      if(qmsg?.videoMessage && !videoBuf) videoBuf = await dl(qmsg.videoMessage, 'video');
      if((qmsg?.audioMessage || qmsg?.pttMessage) && !audioBuf) audioBuf = await dl(qmsg.audioMessage || qmsg.pttMessage, 'audio');
      if(!videoBuf || !audioBuf){
        return await sock.sendMessage(chatId, { text:
          `🎬 ${toSC("avimix")}\n\n` +
          `${toSC("how to use")}:\n` +
          `1. ${toSC("send a video")}\n` +
          `2. ${toSC("reply to that video with an audio")} .avimix\n\n` +
          `${toSC("or send video + audio together with caption")} .avimix\n\n${footer}`
        }, { quoted: m });
      }
      await sock.sendMessage(chatId, { text: `${toSC("mixing audio + video")}... 🎛️\n${footer}` }, { quoted: m });
      const vPath = `./temp_avi_v_${Date.now()}.mp4`;
      const aPath = `./temp_avi_a_${Date.now()}.mp3`;
      const oPath = `./temp_avi_out_${Date.now()}.mp4`;
      fs.writeFileSync(vPath, videoBuf);
      fs.writeFileSync(aPath, audioBuf);
      await run(`ffmpeg -y -i "${vPath}" -i "${aPath}" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -shortest "${oPath}"`);
      const out = fs.readFileSync(oPath);
      await sock.sendMessage(chatId, { video: out, mimetype: 'video/mp4', caption: footer }, { quoted: m });
      fs.unlinkSync(vPath); fs.unlinkSync(aPath); fs.unlinkSync(oPath);
    } catch(e){
      console.log('[avimix]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("avimix failed")} - ${toSC("need ffmpeg + video + audio")}\n${footer}` }, { quoted: m });
    }
  }
};
