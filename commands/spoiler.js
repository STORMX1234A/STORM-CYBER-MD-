'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "spoiler",
  description: "Send hidden spoiler text",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      if(!args[0]){
        return await sock.sendMessage(chatId, { text: `${toSC("usage")}: .spoiler ${toSC("your hidden text")}\n${footer}` }, { quoted: m });
      }
      const hidden = args.join(" ");
      const txt =
        `👀 ${toSC("spoiler")} - ${toSC("tap to reveal")}\n\n` +
        `${hidden}\n\n` +
        `${footer}`;
      await sock.sendMessage(chatId, { text: txt, viewOnce: true }, { quoted: m });
    } catch(e){
      console.log('[spoiler]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("spoiler failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
