'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "square",
  description: "Square a number or put text in a square",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      if(!args[0]){
        return await sock.sendMessage(chatId, { text: `${toSC("usage")}: .square 5 ${toSC("or")} .square ${toSC("hello")}\n${footer}` }, { quoted: m });
      }
      // NUMBER MODE - .square 5 = 25
      if(args.length === 1 && !isNaN(args[0])){
        const n = parseFloat(args[0]);
        const txt = `⬛ ${toSC("square")}\n\n${n}² = ${n * n}\n\n${footer}`;
        return await sock.sendMessage(chatId, { text: txt }, { quoted: m });
      }
      // TEXT MODE - put text in a square box
      const input = args.join(" ");
      const len = input.length + 2;
      const top = '┌' + '─'.repeat(len) + '┐';
      const mid = `│ ${input} │`;
      const bot = '└' + '─'.repeat(len) + '┘';
      const txt = `${top}\n${mid}\n${bot}\n\n${footer}`;
      await sock.sendMessage(chatId, { text: txt }, { quoted: m });
    } catch(e){
      console.log('[square]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("square failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
