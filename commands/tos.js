'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "tos",
  description: "Terms of service",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const newsletterJid = "120363414065055650@newsletter";
    const newsletterName = toSC("storm cyber md");
    try {
      const R = toSC;
      const body = `*${R("storm cyber md - terms of service")}*\n\n${R("by using this bot, you agree to all terms below. if you do not agree, stop using bot.")}\n\n*${R("1. about bot")}*\n${R("storm cyber md is a whatsapp bot for fun, music, downloads, games and group management. owner is storm x.")}\n\n*${R("2. fair use")}*\n${R("use bot fairly. do not spam commands. one command at a time, wait for reply.")}\n\n*${R("3. no illegal use")}*\n${R("do not use bot for scamming, hacking, stealing, porn, hate or illegal activity.")}\n\n*${R("4. no abuse")}*\n${R("do not try to crash, bug, hack, copy or clone bot. instant ban.")}\n\n*${R("5. privacy")}*\n${R("bot may save group id and user id to work. never send otp, password or bank info to bot.")}\n\n*${R("6. downloads")}*\n${R("downloads are for personal use only. respect creators. bot is not responsible for copyright.")}\n\n*${R("7. availability")}*\n${R("bot may go offline for update or restart. owner will try to keep it online.")}\n\n*${R("8. bans")}*\n${R("owner can warn, mute, kick or ban any user without warning if they break rules.")}\n\n*${R("9. changes")}*\n${R("owner can change tos anytime. new tos applies immediately.")}\n\n${R("questions? use .support or .owner or .rules")}`;
      const txt = "```\n" + body + "\n```\n> " + R("powered by storm cyber md") + "\n> " + R("build in silence, launch in thunder");
      const ctx = { forwardedNewsletterMessageInfo: { newsletterJid, newsletterName, serverMessageId: 1 }, isForwarded: true, forwardingScore: 999 };
      await sock.sendMessage(chatId, { image: { url: 'https://files.catbox.moe/pznw3z.jpg' }, caption: txt, contextInfo: ctx }, { quoted: m });
    } catch(e) { console.log('[tos ERROR]', e); await sock.sendMessage(chatId, { text: `ERROR: ${e.message}` }, { quoted: m }); }
  }
};
