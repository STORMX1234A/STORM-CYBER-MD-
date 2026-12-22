'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "mafia",
  description: "mafia image",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    try {
      const q = args.join(' ') || "mafia boss suit, dark, cinematic";
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(q)}?width=1024&height=1024&seed=${Math.floor(Math.random()*99999)}&nologo=true`;
      await sock.sendMessage(chatId, { image: { url }, caption: `✨ *${toSC('MAFIA')}*\n\n${toSC(q)}\n\n> ${toSC('powered by storm cyber md')}` }, { quoted: m });
    } catch(e) {
      await sock.sendMessage(chatId, { image: { url: "https://picsum.photos/seed/mafia/1024/1024" }, caption: `✨ *${toSC('MAFIA')}*\n\n> ${toSC('powered by storm cyber md')}` }, { quoted: m });
    }
  }
};
