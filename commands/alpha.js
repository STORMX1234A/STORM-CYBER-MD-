'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "alpha",
  description: "alpha",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    try {
      const list = [
        toSC("ALPHA: Lead, don't follow. Speak less, do more. An alpha doesn't seek attention, attention seeks him."),
        toSC("Alpha energy: Confident, calm, disciplined.")
      ];
      const pick = list[Math.floor(Math.random()*list.length)];
      if("alpha"==="hex2text" && args.length) {
        try { const r = Buffer.from(args.join(' ').replace(/[^0-9a-fA-F]/g,''),'hex').toString(); await sock.sendMessage(chatId, { text: `🔤 ${toSC('hex2text')}\n\n${toSC('Result')}: ${r}` }, { quoted: m }); return; } catch(e) {}
      }
      await sock.sendMessage(chatId, { text: `✨ ${toSC('ALPHA')}\n\n${pick}` }, { quoted: m });
    } catch(e) {
      await sock.sendMessage(chatId, { text: `✨ ${toSC('ALPHA')}` }, { quoted: m });
    }
  }
};
