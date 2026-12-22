'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "kiss",
  description: "Kiss",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const sender = m.key.participant || m.key.remoteJid;
    const target = m.mentionedJid?.[0] || null;
    const senderName = sender.split('@')[0];
    const targetName = target ? target.split('@')[0] : null;
    const backup = [
      'https://files.catbox.moe/k8q9l1.mp4',
      'https://files.catbox.moe/uku7e8.mp4'
    ];
    const caption = target
      ? `*${toSC("kiss")}* 😘\n\n@${senderName} ${toSC("kissed")} @${targetName}`
      : `*${toSC("kiss")}* 😘\n\n@${senderName} ${toSC("sent a kiss")}`;
    const mentions = target ? [sender, target] : [sender];
    let gifUrl = null;
    // 1. try live sources - new gifs every time
    const sources = [
      'https://api.waifu.pics/sfw/kiss',
      'https://api.nekos.fun/v1/kiss',
      'https://nekos.life/api/v2/img/kiss'
    ];
    for (const url of sources) {
      try {
        const r = await fetch(url);
        const j = await r.json();
        const u = j.url || j.image || j.result || null;
        if (u) { gifUrl = u; break; }
      } catch(e) {}
    }
    // 2. backup - your links only if live fails
    if (!gifUrl) gifUrl = backup[Math.floor(Math.random() * backup.length)];
    try {
      await sock.sendMessage(chatId, { video: { url: gifUrl }, gifPlayback: true, caption, mentions }, { quoted: m });
    } catch(e) {
      try {
        const b2 = backup[Math.floor(Math.random() * backup.length)];
        await sock.sendMessage(chatId, { video: { url: b2 }, gifPlayback: true, caption, mentions }, { quoted: m });
      } catch(e2) {
        await sock.sendMessage(chatId, { text: caption, mentions }, { quoted: m });
      }
    }
  }
};
