'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "dare",
  description: "Dare",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const sender = m.key.participant || m.key.remoteJid;
    const target = m.mentionedJid?.[0] || null;
    const mentions = target ? [sender, target] : [sender];
    const who = target ? `@${target.split('@')[0]}` : `@${sender.split('@')[0]}`;
    const dares = [
      "Send your last photo in gallery to this group",
      "Change your profile pic to a funny face for 1 hour",
      "Say 'I am the king of this group' in voice note",
      "Text your crush 'hi' right now and screenshot",
      "Do 10 pushups and send video proof",
      "Sing any song in voice note",
      "Call the last person you chatted and say you miss them",
      "Put 'I love STORM CYBER MD' in your status for 1 hour",
      "Send a selfie with a funny face",
      "Imitate your best friend in voice note",
      "Dance for 10 seconds and send video",
      "Let the group choose your next status",
      "Say the alphabet backwards in voice note",
      "Eat a spoon of sugar / lemon and send video",
      "Send a voice note speaking like a baby",
      "Text 'I won' to 3 contacts and screenshot their reply",
      "Do your best animal impression in voice note",
      "Wear socks on your hands for 5 minutes and send photo",
      "Say 3 nice things about the person above you",
      "Post 'I am addicted to this group' as your status"
    ];
    const dare = dares[Math.floor(Math.random() * dares.length)];
    const caption = `*${toSC("dare")}* 😈\n\n${who} ${toSC("your dare is")}:\n\n> ${toSC(dare)}\n\n${toSC("do it or lose")}`;
    const imgUrl = `https://picsum.photos/600/600?random=${Date.now()}${Math.floor(Math.random()*9999)}`;
    try {
      await sock.sendMessage(chatId, { image: { url: imgUrl }, caption, mentions }, { quoted: m });
    } catch(e) {
      await sock.sendMessage(chatId, { text: caption, mentions }, { quoted: m });
    }
  }
};
