'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "roast",
  description: "Roast",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const sender = m.key.participant || m.key.remoteJid;
    const target = m.mentionedJid?.[0] || null;
    const mentions = target ? [sender, target] : [sender];
    const who = target ? `@${target.split('@')[0]}` : `@${sender.split('@')[0]}`;
    const roasts = [
      "Your WiFi is faster than your brain",
      "You have the personality of a loading screen",
      "You are the reason group chats go silent",
      "Your jokes are like your battery - always dying",
      "If lazy was a job, you would be CEO",
      "You talk so much, even your phone needs a break",
      "Your brain has only one tab open and it keeps crashing",
      "You are proof that evolution can go backwards",
      "Your selfies need a warning label",
      "You bring nothing to the table except noise",
      "Your IQ and your phone battery have one thing in common - both low",
      "You are like a cloud, when you leave the day gets better",
      "If you were a notification, everyone would mute you",
      "Your confidence is the only thing bigger than your ego",
      "You type like you are fighting the keyboard",
      "You are the human version of 'please wait'",
      "Your aura is just bad network",
      "You have the same energy as a dead group chat",
      "Your ideas are like your data - finished",
      "Even Google cannot find a reason you are here"
    ];
    const roast = roasts[Math.floor(Math.random() * roasts.length)];
    const caption = `*${toSC("roast")}* 🔥\n\n${who}\n\n> ${toSC(roast)}`;
    try {
      await sock.sendMessage(chatId, { text: caption, mentions }, { quoted: m });
    } catch(e) {}
  }
};
