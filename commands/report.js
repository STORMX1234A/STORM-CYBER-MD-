'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "report",
  description: "Report a user or bug to owner",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      if(!args[0]){
        return await sock.sendMessage(chatId, { text: `${toSC("usage")}: .report ${toSC("your report")}\n${toSC("example")}: .report ${toSC("someone is spamming")}\n${footer}` }, { quoted: m });
      }
      const msg = args.join(" ");
      const sender = m.sender || m.pushName || "unknown";
      const ownerJid = "256742842515@s.whatsapp.net";
      const txt =
        `🚨 ${toSC("new report")}\n\n` +
        `${toSC("from")}: ${sender}\n` +
        `${toSC("chat")}: ${chatId}\n` +
        `${toSC("report")}: ${msg}\n\n` +
        `${footer}`;
      await sock.sendMessage(ownerJid, { text: txt });
      await sock.sendMessage(chatId, { text: `${toSC("report sent")} - ${toSC("owner will check")}\n${footer}` }, { quoted: m });
    } catch(e){
      console.log('[report]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("report failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
