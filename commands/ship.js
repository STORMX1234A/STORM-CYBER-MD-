'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "ship",
  description: "Ship two people",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const sender = m.key.participant || m.key.remoteJid;
    const mentioned = m.mentionedJid || [];
    const p1 = mentioned[0] || sender;
    const p2 = mentioned[1] || sender;
    const mentions = [p1, p2];
    const pct = Math.floor(Math.random() * 101);
    let msg = pct >= 90 ? "PERFECT MATCH 💍" : pct >= 70 ? "STRONG LOVE ❤️" : pct >= 50 ? "MAYBE... 👀" : pct >= 30 ? "FRIENDZONE 😅" : "NO HOPE 💔";
    let bar = "❤️".repeat(Math.floor(pct/20)) + "🤍".repeat(5 - Math.floor(pct/20));
    const caption = `*${toSC("ship")}* 💘\n\n@${p1.split('@')[0]} ❤️ @${p2.split('@')[0]}\n\n${toSC("compatibility")}: *${pct}%*\n${bar}\n\n> ${toSC(msg)}`;
    const imgUrl = `https://picsum.photos/600/600?random=${Date.now()}${Math.floor(Math.random()*9999)}`;
    try {
      await sock.sendMessage(chatId, { image: { url: imgUrl }, caption, mentions }, { quoted: m });
    } catch(e) {
      await sock.sendMessage(chatId, { text: caption, mentions }, { quoted: m });
    }
  }
};
