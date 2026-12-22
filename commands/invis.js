'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "invis",
  description: "Send invisible blank text",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const text = args.join(" ");
      if(!text){
        const blank = String.fromCharCode(8206).repeat(500) + String.fromCharCode(160).repeat(10);
        return await sock.sendMessage(chatId, { text: blank }, { quoted: m });
      }
      const invis = text.split('').map(c => c + String.fromCharCode(8203)).join('');
      const blankTop = String.fromCharCode(8206).repeat(2000);
      const txt = `${invis}\n${blankTop}\n${footer}`;
      await sock.sendMessage(chatId, { text: txt }, { quoted: m });
    } catch(e){
      console.log('[invis]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("invis failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
