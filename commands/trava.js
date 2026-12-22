'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "trava",
  description: "Send fun trava prank text - harmless",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const name = args.join(" ") || toSC("trava");
      const line = "😂🔥💀⚡😂🔥💀⚡";
      const txt =
        `${toSC("trava")} ${name}\n\n` +
        `${line}\n`.repeat(8) +
        `\n${toSC("just for fun")} - ${toSC("no crash")}\n\n` +
        `${footer}`;
      await sock.sendMessage(chatId, { text: txt }, { quoted: m });
    } catch(e){
      console.log('[trava]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("trava failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
