'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "hornycard",
  description: "Horny Card",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const sender = m.key.participant || m.key.remoteJid;
    const target = m.mentionedJid?.[0] || null;
    const mentions = target ? [sender, target] : [sender];
    const who = target ? `@${target.split('@')[0]}` : `@${sender.split('@')[0]}`;
    const pct = Math.floor(Math.random() * 101);
    let level = pct >= 90 ? "CERTIFIED SIMP 😈🔥" : pct >= 70 ? "DANGEROUS 😏" : pct >= 50 ? "MIDDLE LEVEL 😌" : pct >= 30 ? "INNOCENT LOOKING 😇" : "PURE ANGEL 😇";
    let bar = "▓".repeat(Math.floor(pct/10)) + "░".repeat(10 - Math.floor(pct/10));
    const caption = `*${toSC("horny card")}* 🥵\n\n${who}\n\n${toSC("horny level")}: *${pct}%*\n${bar}\n\n> ${toSC(level)}`;
    const imgUrl = `https://picsum.photos/600/600?random=${Date.now()}${Math.floor(Math.random()*9999)}`;
    try {
      await sock.sendMessage(chatId, { image: { url: imgUrl }, caption, mentions }, { quoted: m });
    } catch(e) {
      await sock.sendMessage(chatId, { text: caption, mentions }, { quoted: m });
    }
  }
};
