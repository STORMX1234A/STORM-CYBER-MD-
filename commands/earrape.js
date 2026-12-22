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
  name: "earrape",
  description: "Make quoted audio loud / earrape",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const quoted = m.quoted || m.msg?.contextInfo?.quotedMessage;
      const qmsg = m.msg?.contextInfo?.quotedMessage;
      if(!qmsg || (!qmsg.audioMessage && !qmsg.videoMessage && !qmsg.pttMessage)){
        return await sock.sendMessage(chatId, { text: `${toSC("reply to an audio / voice note / video")} ${toSC("with")} .earrape\n${footer}` }, { quoted: m });
      }
      await sock.sendMessage(chatId, { text: `${toSC("making it loud")}... 🔊\n${footer}` }, { quoted: m });
      // download quoted
      const { downloadContentFromMessage } = await import('@whiskeysockets/baileys');
      const type = qmsg.audioMessage ? 'audio' : qmsg.pttMessage ? 'audio' : 'video';
      const stream = await downloadContentFromMessage(qmsg[type === 'video' ? 'videoMessage' : qmsg.audioMessage ? 'audioMessage' : 'pttMessage'], type);
      let buffer = Buffer.from([]);
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
      const inPath = `./temp_ear_${Date.now()}.mp3`;
      const outPath = `./temp_ear_out_${Date.now()}.mp3`;
      fs.writeFileSync(inPath, buffer);
      // earrape filter: boost volume + limiter + distortion
      await run(`ffmpeg -y -i "${inPath}" -af "volume=10,acompressor=threshold=-12dB:ratio=20:attack=1:release=50,alimiter=limit=0.95" "${outPath}"`);
      const out = fs.readFileSync(outPath);
      await sock.sendMessage(chatId, { audio: out, mimetype: 'audio/mpeg', ptt: false }, { quoted: m });
      fs.unlinkSync(inPath); fs.unlinkSync(outPath);
    } catch(e){
      console.log('[earrape]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("earrape failed")} - ${toSC("need ffmpeg + reply to audio")}\n${footer}` }, { quoted: m });
    }
  }
};
