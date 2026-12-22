'use strict'
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function getMedia(msg){
  if(!msg) return null;
  if(msg.videoMessage) return { type: 'video', msg: msg.videoMessage };
  if(msg.audioMessage) return { type: 'audio', msg: msg.audioMessage };
  if(msg.viewOnceMessageV2?.message) return getMedia(msg.viewOnceMessageV2.message);
  if(msg.viewOnceMessage?.message) return getMedia(msg.viewOnceMessage.message);
  if(msg.extendedTextMessage?.contextInfo?.quotedMessage) return getMedia(msg.extendedTextMessage.contextInfo.quotedMessage);
  return null;
}
const run = (cmd) => new Promise((res, rej) => exec(cmd, { maxBuffer: 1024*1024*50 }, (e, stdout, stderr) => e ? rej(e) : res(stdout)));
export default {
  name: "fast2",
  description: "Speed up video/audio 2x",
  aliases: ["speed2", "2x", "fastx2", "speedup2"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    const tmp = '/tmp/fast2_' + Date.now();
    try {
      let media = getMedia(m.message);
      if(!media && m.quoted?.message) media = getMedia(m.quoted.message);
      if(!media){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("reply to a video or audio")}\n${toSC("usage")}: .fast2\n${footer}` }, { quoted: m });
      }
      await react('⏩');
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("speeding up")} 2x...` }, { quoted: m });
      const stream = await downloadContentFromMessage(media.msg, media.type);
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      const inFile = tmp + (media.type === 'video' ? '.mp4' : '.ogg');
      const outFile = tmp + '_out' + (media.type === 'video' ? '.mp4' : '.ogg');
      fs.writeFileSync(inFile, buf);
      if(media.type === 'video'){
        // Video 2x + Audio 2x
        await run(`ffmpeg -y -i "${inFile}" -filter_complex "[0:v]setpts=0.5*PTS[v];[0:a]atempo=2.0[a]" -map "[v]" -map "[a]" -c:v libx264 -preset veryfast "${outFile}"`);
        await sock.sendMessage(chatId, { video: fs.readFileSync(outFile), caption: `⏩ ${toSC("sped up")} 2x\n\n${footer}` }, { quoted: m });
      } else {
        await run(`ffmpeg -y -i "${inFile}" -filter:a "atempo=2.0" "${outFile}"`);
        await sock.sendMessage(chatId, { audio: fs.readFileSync(outFile), mimetype: 'audio/mp4', ptt: false, caption: footer }, { quoted: m });
      }
      await react('✅');
    } catch(e){
      console.log('[fast2]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} - ${toSC("make sure ffmpeg is installed")}: sudo apt install ffmpeg\n${footer}` }, { quoted: m });
    } finally {
      try { fs.readdirSync('/tmp').filter(f=>f.startsWith('fast2_')).forEach(f=>fs.unlinkSync('/tmp/'+f)); } catch(_){}
    }
  }
};
