'use strict'
import { exec } from 'child_process'
import fs from 'fs'
import path from 'path'
import { downloadContentFromMessage } from '@whiskeysockets/baileys'
const run = (cmd) => new Promise((res) => exec(cmd, { maxBuffer: 1024*1024*100, timeout: 30000 }, (e, stdout, stderr) => res({ ok: !e, out: stdout, err: stderr || '' })))
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "anime",
  description: "Turn image into anime style",
  aliases: ["animify", "animestyle"],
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
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("reply to an image")} .anime\n${footer}` }, { quoted: m });
      }
      await react('✨');
      await sock.sendMessage(chatId, { text: `✨ ${toSC("making anime style... 5s")}` }, { quoted: m });

      const stream = await downloadContentFromMessage(imgMsg, 'image');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      if (!buf.length) throw new Error('empty image download');

      const tempDir = path.join(process.cwd(), 'temp'); await fs.promises.mkdir(tempDir, { recursive: true });
      const inp = path.join(tempDir, `anime_in_${Date.now()}.jpg`);
      const outp = path.join(tempDir, `anime_out_${Date.now()}.jpg`);
      await fs.promises.writeFile(inp, buf);

      // FIXED: only filters YOUR ffmpeg has: scale + eq + hue + unsharp + elbg (= posterize)
      const cmd = `ffmpeg -y -i "${inp}" -vf "scale=640:-1,eq=brightness=0.12:contrast=1.15:saturation=1.7,hue=h=8,unsharp=5:5:0.8:5:5:0.0,elbg" -q:v 3 "${outp}"`;
      const r = await run(cmd);
      if (!fs.existsSync(outp)) throw new Error('ffmpeg failed ' + r.err.slice(-200));

      const outBuf = await fs.promises.readFile(outp);
      await fs.promises.unlink(inp).catch(()=>{});
      await fs.promises.unlink(outp).catch(()=>{});

      await sock.sendMessage(chatId, { image: outBuf, caption: `✨ ${toSC("anime style")}\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[anime]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
