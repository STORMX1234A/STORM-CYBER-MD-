'use strict'
import fs from 'fs';
import { exec } from 'child_process';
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
  name: "pencil",
  description: "Convert photo to pencil sketch",
  aliases: ["pencilsketch", "sketch", "draw", "pencilart"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const inP = `/tmp/pencil_in_${Date.now()}.jpg`;
    const outP = `/tmp/pencil_out_${Date.now()}.jpg`;
    try {
      let imgMsg = getImage(m.message);
      if(!imgMsg && m.quoted?.message) imgMsg = getImage(m.quoted.message);
      if(!imgMsg) return await sock.sendMessage(chatId, { text: `✏️ ${toSC("reply to an image")} .pencil\n${toSC("example")}: ${toSC("reply to photo")} .pencil\n${footer}` }, { quoted: m });
      await sock.sendMessage(chatId, { text: `✏️ ${toSC("drawing pencil sketch")}...` }, { quoted: m });
      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      fs.writeFileSync(inP, buf);
      await new Promise((res, rej) => {
        exec(`python3 commands/pencil.py "${inP}" "${outP}"`, (err) => err ? rej(err) : res());
      });
      if(!fs.existsSync(outP)) throw new Error('convert failed');
      await sock.sendMessage(chatId, { image: fs.readFileSync(outP), caption: `✏️ ${toSC("pencil sketch done")}\n\n${footer}` }, { quoted: m });
    } catch(e){
      console.log('[pencil]', e);
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}: ${String(e.message||e).slice(0,150)}\n${toSC("make sure python3 + pillow installed")}: pip3 install pillow numpy\n${footer}` }, { quoted: m });
    } finally {
      try { if(fs.existsSync(inP)) fs.unlinkSync(inP); } catch(_){}
      try { if(fs.existsSync(outP)) fs.unlinkSync(outP); } catch(_){}
    }
  }
};
