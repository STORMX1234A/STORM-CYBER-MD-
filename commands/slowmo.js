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
  name: "slowmo",
  description: "Slow motion for quoted audio/video",
  aliases: ["slow", "slomo"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const qmsg = m.msg?.contextInfo?.quotedMessage;
      const cur = m.msg;
      let msgObj = null, isVideo = false;
      if(qmsg?.videoMessage){ msgObj = qmsg.videoMessage; isVideo = true; }
      else if(qmsg?.audioMessage || qmsg?.pttMessage){ msgObj = qmsg.audioMessage || qmsg.pttMessage; }
      else if(cur?.videoMessage){ msgObj = cur.videoMessage; isVideo = true; }
      else if(cur?.audioMessage || cur?.pttMessage){ msgObj = cur.audioMessage || cur.pttMessage; }
      if(!msgObj){
        return await sock.sendMessage(chatId, { text:
          `🐢 ${toSC("slowmo")}\n\n` +
          `${toSC("usage")}: ${toSC("reply to video/audio with")}\n` +
          `.slowmo\n` +
          `.slowmo 0.5\n` +
          `.slowmo 0.25\n\n` +
          `${toSC("lower = slower")}\n\n${footer}`
        }, { quoted: m });
      }
      let speed = parseFloat(args[0]) || 0.5;
      if(speed <= 0) speed = 0.5;
      if(speed > 1) speed = 1;
      if(speed < 0.1) speed = 0.1;
      await sock.sendMessage(chatId, { text: `🐢 ${toSC("making slowmo")} x${speed}...\n${footer}` }, { quoted: m });
      const { downloadContentFromMessage } = await import('@whiskeysockets/baileys');
      const type = isVideo ? 'video' : 'audio';
      const stream = await downloadContentFromMessage(msgObj, type);
      let buffer = Buffer.from([]);
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
      const ext = isVideo ? 'mp4' : 'mp3';
      const inPath = `./temp_slow_${Date.now()}.${ext}`;
      const outPath = `./temp_slow_out_${Date.now()}.${ext}`;
      fs.writeFileSync(inPath, buffer);
      // video: slow both video + audio. audio: atempo
      if(isVideo){
        await run(`ffmpeg -y -i "${inPath}" -filter_complex "[0:v]setpts=${1/speed}*PTS[v];[0:a]atempo=${speed}[a]" -map "[v]" -map "[a]" "${outPath}"`);
      } else {
        await run(`ffmpeg -y -i "${inPath}" -filter:a "atempo=${speed}" "${outPath}"`);
      }
      const out = fs.readFileSync(outPath);
      if(isVideo) await sock.sendMessage(chatId, { video: out, mimetype: 'video/mp4', caption: footer }, { quoted: m });
      else await sock.sendMessage(chatId, { audio: out, mimetype: 'audio/mpeg' }, { quoted: m });
      fs.unlinkSync(inPath); fs.unlinkSync(outPath);
    } catch(e){
      console.log('[slowmo]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("slowmo failed")} - ${toSC("need ffmpeg + reply to media")}\n${footer}` }, { quoted: m });
    }
  }
};
