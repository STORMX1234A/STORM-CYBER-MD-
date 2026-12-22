'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "yourmom",
  description: "Your Mom Joke",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const sender = m.key.participant || m.key.remoteJid;
    const target = m.mentionedJid?.[0] || null;
    const mentions = target ? [sender, target] : [sender];
    const who = target ? `@${target.split('@')[0]}` : `@${sender.split('@')[0]}`;
    const jokes = [
      "Your mom is so funny, she makes comedians quit",
      "Your mom is so sweet, sugar gets jealous",
      "Your mom is so strong, she carries the whole family",
      "Your mom is so smart, Google asks her questions",
      "Your mom is so cool, ice gets insecure",
      "Your mom is so famous, even your crush knows her",
      "Your mom is so fast, she finishes your sentences",
      "Your mom is so rich in love, billionaires are broke",
      "Your mom is so loud, the neighbours know your results before you",
      "Your mom is so caring, she texts you before you even arrive",
      "Your mom is so powerful, WiFi connects by itself for her",
      "Your mom is so beautiful, filters feel useless",
      "Your mom is so legendary, stories about her never end",
      "Your mom is so busy, she has 48 hours in a day",
      "Your mom is so good at cooking, restaurants close early",
      "Your mom is so brave, horror movies watch her",
      "Your mom is so talented, she can find anything you lost",
      "Your mom is so kind, even strangers call her mama",
      "Your mom is so strict, your phone gets scared",
      "Your mom is so iconic, the group chat talks about her"
    ];
    const joke = jokes[Math.floor(Math.random() * jokes.length)];
    const caption = `*${toSC("your mom")}* 😂\n\n${who}\n\n> ${toSC(joke)}`;
    try {
      await sock.sendMessage(chatId, { text: caption, mentions }, { quoted: m });
    } catch(e) {}
  }
};
