'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "below",
  description: "Put text below the line",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      if(!args[0]){
        return await sock.sendMessage(chatId, { text: `${toSC("usage")}: .below ${toSC("hello world")}\n${footer}` }, { quoted: m });
      }
      const input = args.join(" ");
      const txt =
        `━━━━━━━━━━━━━━\n` +
        `${toSC("below")}\n` +
        `━━━━━━━━━━━━━━\n\n` +
        `${input}\n\n` +
        `${footer}`;
      await sock.sendMessage(chatId, { text: txt }, { quoted: m });
    } catch(e){
      console.log('[below]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("below failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
