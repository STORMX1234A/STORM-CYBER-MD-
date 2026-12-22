'use strict'
import fs from 'fs'
import path from 'path'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "catalog",
  description: "Show bot catalog",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await sock.sendMessage(chatId, { react: { text: "📦", key: m.key } }).catch(()=>{});
      let list = [];
      try {
        const dir = path.join(process.cwd(), 'commands');
        const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
        list = files.map(f => f.replace('.js','')).sort();
      } catch {}
      const items = list.length ? list.map((c,i) => `${i+1}. .${c}`).join('\n') : `${toSC("no commands found")}`;
      const txt =
        `📦 ${toSC("catalog")}\n\n` +
        `${toSC("total")}: ${list.length} ${toSC("commands")}\n\n` +
        `${items}\n\n` +
        `${toSC("use")}: .menu ${toSC("for details")}\n\n` +
        `${footer}`;
      await sock.sendMessage(chatId, { text: txt }, { quoted: m });
    } catch(e){
      console.log('[catalog]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("catalog failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
