'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "help",
  description: "Help menu",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const newsletterJid = "120363414065055650@newsletter";
    const newsletterName = toSC("storm cyber md");
    try {
      const R = toSC;
      const body = `*${R("storm cyber md - help")}*\n\n${R("welcome. here is how to use storm cyber md.")}\n\n*${R("main menus")}*\n.menu - ${R("main menu")}\n.menu2 - ${R("menu 2")}\n.menu3 - ${R("menu 3")}\n.menu4 - ${R("menu 4 new cmds")}\n.allcmds - ${R("check all commands")}\n\n*${R("popular commands")}*\n.play - ${R("play music")}\n.video - ${R("download video")}\n.sticker - ${R("reply to photo to make sticker")}\n.ai - ${R("ask ai")}\n.imagine - ${R("generate image")}\n.weather - ${R("check weather")}\n.avatar - ${R("generate avatar image")}\n.king - ${R("kingdom images")}\n\n*${R("group help")}*\n.tagall - ${R("tag all members")}\n.kick - ${R("kick user admin only")}\n.promote - ${R("make admin")}\n.rules - ${R("bot rules")}\n.tos - ${R("terms of service")}\n\n*${R("bot not replying?")}*\n${R("1. check prefix is dot")}\n${R("2. wait 10 seconds, dont spam")}\n${R("3. try .ping to check if bot alive")}\n${R("4. if still down, contact owner")}\n\n*${R("contact")}*\n.owner - ${R("owner number")}\n.support - ${R("support menu")}\n.bug-report - ${R("report bug")}`;
      const txt = "```\n" + body + "\n```\n> " + R("powered by storm cyber md") + "\n> " + R("build in silence, launch in thunder");
      const ctx = { forwardedNewsletterMessageInfo: { newsletterJid, newsletterName, serverMessageId: 1 }, isForwarded: true, forwardingScore: 999 };
      await sock.sendMessage(chatId, { image: { url: 'https://files.catbox.moe/pznw3z.jpg' }, caption: txt, contextInfo: ctx }, { quoted: m });
    } catch(e) { console.log('[help ERROR]', e); await sock.sendMessage(chatId, { text: `ERROR: ${e.message}` }, { quoted: m }); }
  }
};
