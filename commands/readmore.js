'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "readmore",
  description: "Hide text under read more",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      if(!args[0]){
        return await sock.sendMessage(chatId, { text: `${toSC("usage")}: .readmore ${toSC("top text")} | ${toSC("hidden text")}\n${footer}` }, { quoted: m });
      }
      const full = args.join(" ");
      const parts = full.split("|");
      const top = (parts[0] || toSC("tap read more")).trim();
      const hidden = (parts[1] || toSC("hidden text")).trim();
      const more = String.fromCharCode(8206).repeat(4000);
      const txt =
        `${top}\n` +
        `${more}\n` +
        `${hidden}\n\n` +
        `${footer}`;
      await sock.sendMessage(chatId, { text: txt }, { quoted: m });
    } catch(e){
      console.log('[readmore]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("readmore failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
