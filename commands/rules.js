'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "rules",
  description: "Bot rules",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const newsletterJid = "120363414065055650@newsletter";
    const newsletterName = toSC("storm cyber md");
    try {
      const R = toSC;
      const body = `*${R("storm cyber md - bot rules")}* ⚡\n\n${R("these are bot rules, not group rules. read before using bot. by using bot, you agree to all below.")}\n\n*${R("1. bot usage")}*\n1. ${R("use prefix . before every command - example .menu, .play, .ai")}\n2. ${R("send one command at a time, wait for reply before sending next")}\n3. ${R("do not spam commands - spamming = auto ban")}\n4. ${R("do not flood bot with play / download / imagine in a row")}\n5. ${R("if bot is slow, wait 30 seconds. do not spam same command 10 times")}\n\n*${R("2. forbidden with bot")}*\n6. ${R("do not use bot to insult, bully, stalk or harass anyone")}\n7. ${R("do not use bot to make porn, nudes, 18+ images or sex content")}\n8. ${R("do not use bot to scam, hack, steal or spread fake news")}\n9. ${R("do not use bot to promote other bots without owner permission")}\n10. ${R("do not try to crash, bug, hack or clone bot")}\n11. ${R("do not try to get bot session, owner number or private code")}\n\n*${R("3. downloads & ai")}*\n12. ${R("downloads are for personal use only - respect creators")}\n13. ${R("do not download copyrighted content and claim as yours")}\n14. ${R("ai answers may be wrong - verify important info yourself")}\n15. ${R("do not ask ai for passwords, otp, hacking or illegal stuff")}\n\n*${R("4. owner & admins")}*\n16. ${R("owner commands are for owner only - do not try them")}\n17. ${R("admin commands are for admins only in groups")}\n18. ${R("owner decisions are final - no arguing in group")}\n19. ${R("if bot makes mistake, report with .bug-report, do not insult bot")}\n\n*${R("5. privacy")}*\n20. ${R("do not send otp, password, bank info or private pin to bot")}\n21. ${R("bot does not ask for your password - if someone asks, its scam")}\n\n*${R("punishment")}*\n${R("1st time = warning")}\n${R("2nd time = bot will ignore you")}\n${R("3rd time = ban from bot")}\n${R("serious offence = instant ban, no warning")}\n\n${R("need help?")} .help | .tos | .owner`;
      const txt = "```\n" + body + "\n```\n> " + R("powered by storm cyber md") + "\n> " + R("build in silence, launch in thunder");
      const ctx = { forwardedNewsletterMessageInfo: { newsletterJid, newsletterName, serverMessageId: 1 }, isForwarded: true, forwardingScore: 999 };
      await sock.sendMessage(chatId, { image: { url: 'https://files.catbox.moe/pznw3z.jpg' }, caption: txt, contextInfo: ctx }, { quoted: m });
    } catch(e) { console.log('[rules ERROR]', e); await sock.sendMessage(chatId, { text: `ERROR: ${e.message}` }, { quoted: m }); }
  }
};
