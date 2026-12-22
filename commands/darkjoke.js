'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
const FALLBACK = [
  "My grandfather said my generation relies too much on technology. So I unplugged his life support.",
  "I told my wife she was drawing her eyebrows too high. She looked surprised.",
  "Why don't skeletons fight each other? They don't have the guts.",
  "My therapist said time heals all wounds. So I stabbed him. Now we wait.",
  "I have a joke about trickle-down economics, but 99% of you will never get it.",
  "What's the difference between a Lamborghini and a dead body? I don't have a Lamborghini in my garage.",
  "Dark humor is like food. Not everyone gets it.",
  "I used to think I was indecisive. Now I'm not so sure.",
  "My doctor told me I need to stop having intimate dinners for four. Unless there are three other people.",
  "Why did the orphan go to church? So someone would call him son.",
  "I visited my friend at his new house. He told me to make myself at home. So I threw him out. I hate having visitors.",
  "The graveyard looks overcrowded. People must be dying to get in.",
];
export default {
  name: "darkjoke",
  description: "Random dark joke + dark meme image",
  aliases: ["dark", "darkhumor", "djoke", "darkjokes"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      await react('💀');
      // 1. Joke - real API + fallback
      let joke = null;
      try {
        const r = await fetch('https://v2.jokeapi.dev/joke/Dark?blacklistFlags=racist,sexist,explicit&type=single');
        const j = await r.json();
        if(j.joke) joke = j.joke;
        else if(j.setup) joke = `${j.setup}\n\n${j.delivery}`;
      } catch(_){}
      if(!joke) joke = FALLBACK[Math.floor(Math.random()*FALLBACK.length)];

      // 2. Image - real dark meme from meme-api
      let imgUrl = null, imgTitle = '';
      const subs = ['darkhumor','DarkHumor','darkmemes','imgoingtohellforthis'];
      for(const sub of subs){
        try {
          const r = await fetch(`https://meme-api.com/gimme/${sub}`);
          const j = await r.json();
          if(j.url && !j.nsfw){ imgUrl = j.url; imgTitle = j.title || ''; break; }
        } catch(_){}
      }
      const caption = `💀 ${toSC("dark joke")}\n\n${joke}\n\n${imgTitle ? `🖼️ ${imgTitle}\n` : ''}${footer}`;
      if(imgUrl){
        // Download image to buffer so WhatsApp shows it properly
        const rb = await fetch(imgUrl);
        const buf = Buffer.from(await rb.arrayBuffer());
        await sock.sendMessage(chatId, { image: buf, caption }, { quoted: m });
      } else {
        await sock.sendMessage(chatId, { text: caption }, { quoted: m });
      }
      await react('✅');
    } catch(e){
      console.log('[darkjoke]', e);
      await sock.sendMessage(chatId, { text: `💀 ${toSC("dark joke")}\n\n${FALLBACK[Math.floor(Math.random()*FALLBACK.length)]}\n\n${footer}` }, { quoted: m });
    }
  }
};
