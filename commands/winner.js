'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "winner",
  description: "winner",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    try {
      const list = [
        toSC("WINNER MINDSET: Winners don't quit. They fall 7 times, rise 8 times. You are a winner, act like it."),
        toSC("You were born to win. Don't settle for average.")
      ];
      const pick = list[Math.floor(Math.random()*list.length)];
      if("winner"==="hex2text" && args.length) {
        try { const r = Buffer.from(args.join(' ').replace(/[^0-9a-fA-F]/g,''),'hex').toString(); await sock.sendMessage(chatId, { text: `🔤 *${toSC('hex2text')}*\n\n${toSC('Result')}: ${r}\n\n> ${toSC('powered by storm cyber md')}` }, { quoted: m }); return; } catch(e) {}
      }
      await sock.sendMessage(chatId, { text: `✨ *${toSC('WINNER')}*\n\n${pick}\n\n> ${toSC('powered by storm cyber md')}` }, { quoted: m });
    } catch(e) {
      await sock.sendMessage(chatId, { text: `✨ *${toSC('WINNER')}*\n\n> ${toSC('powered by storm cyber md')}` }, { quoted: m });
    }
  }
};
