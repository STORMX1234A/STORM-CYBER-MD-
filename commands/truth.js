'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "truth",
  description: "Truth",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const sender = m.key.participant || m.key.remoteJid;
    const target = m.mentionedJid?.[0] || null;
    const mentions = target ? [sender, target] : [sender];
    const who = target ? `@${target.split('@')[0]}` : `@${sender.split('@')[0]}`;
    const truths = [
      "Who is your crush in this group?",
      "What is your biggest secret no one knows?",
      "Have you ever liked someone here?",
      "What is the most embarrassing thing you ever did?",
      "Who was your first love?",
      "Have you ever stalked your ex?",
      "What lie did you tell your parents recently?",
      "Who do you text the most?",
      "Have you ever cheated in an exam?",
      "What is one thing you regret doing?",
      "Who is the most annoying person in this group?",
      "Have you ever cried because of love?",
      "What is your biggest fear?",
      "Have you ever pretended to be sick to skip school / work?",
      "Who would you marry in this group if you had to?",
      "What is your most searched thing on your phone?",
      "Have you ever had a dream about someone here?",
      "What is the worst gift you ever received?",
      "Have you ever lied to your best friend?",
      "What is one thing you would change about yourself?"
    ];
    const truth = truths[Math.floor(Math.random() * truths.length)];
    const caption = `*${toSC("truth")}* 🤫\n\n${who} ${toSC("tell the truth")}:\n\n> ${toSC(truth)}\n\n${toSC("no lying")}`;
    const imgUrl = `https://picsum.photos/600/600?random=${Date.now()}${Math.floor(Math.random()*9999)}`;
    try {
      await sock.sendMessage(chatId, { image: { url: imgUrl }, caption, mentions }, { quoted: m });
    } catch(e) {
      await sock.sendMessage(chatId, { text: caption, mentions }, { quoted: m });
    }
  }
};
