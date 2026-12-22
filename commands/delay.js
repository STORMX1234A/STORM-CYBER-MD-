'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "delay",
  description: "Send message after delay",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const sec = parseInt(args[0]);
      const text = args.slice(1).join(" ");
      if(!sec || !text || sec < 1 || sec > 60){
        return await sock.sendMessage(chatId, { text: `${toSC("usage")}: .delay 5 ${toSC("hello")}\n${toSC("max")}: 60 ${toSC("seconds")}\n${footer}` }, { quoted: m });
      }
      await sock.sendMessage(chatId, { text: `${toSC("waiting")} ${sec}s...\n${footer}` }, { quoted: m });
      setTimeout(async () => {
        try {
          await sock.sendMessage(chatId, { text: `${text}\n\n${footer}` }, { quoted: m });
        } catch(e){ console.log('[delay send]', e.message); }
      }, sec * 1000);
    } catch(e){
      console.log('[delay]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("delay failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
