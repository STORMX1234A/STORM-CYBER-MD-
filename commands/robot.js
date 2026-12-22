'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "robot",
  description: "Talk like a robot",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      if(!args[0]){
        return await sock.sendMessage(chatId, { text: `${toSC("usage")}: .robot ${toSC("hello world")}\n${footer}` }, { quoted: m });
      }
      const input = args.join(" ");
      const robotified = input
        .toUpperCase()
        .replace(/A/g, '4')
        .replace(/E/g, '3')
        .replace(/I/g, '1')
        .replace(/O/g, '0')
        .replace(/S/g, '5');
      const replies = [
        "BEEP BOOP. PROCESSING...",
        "SYSTEM ONLINE. MESSAGE RECEIVED.",
        "01001000 01000101 01001100 01001100 01001111",
        "HUMAN DETECTED. GREETINGS."
      ];
      const pick = replies[Math.floor(Math.random() * replies.length)];
      const txt =
        `🤖 ${toSC("robot mode")}\n\n` +
        `${pick}\n\n` +
        `> ${robotified}\n\n` +
        `${toSC("end of transmission")}\n\n` +
        `${footer}`;
      await sock.sendMessage(chatId, { text: txt }, { quoted: m });
    } catch(e){
      console.log('[robot]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("robot failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
