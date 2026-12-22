'use strict'
import { RULES } from '../rules.js';
import axios from 'axios';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "ai",
  aliases: ["gpt","stormai","chat"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let q = args.join(" ") || m.quoted?.text || "";
      // also try quoted message
      if (!q) {
        const ctx = m.message?.extendedTextMessage?.contextInfo;
        q = ctx?.quotedMessage?.conversation || ctx?.quotedMessage?.extendedTextMessage?.text || "";
      }
      if (!q) {
        return sock.sendMessage(chatId, { text: `╭══〘 🤖 𝐀𝐈 〙══⊷❍\n┃ ${toSC("ask anything")}\n┃ ${toSC("example: .ai who is storm x")}\n╰═══════════════════⊷❍\n${footer}` }, { quoted: m });
      }
      await sock.sendMessage(chatId, { react: { text: "🤖", key: m.key } }).catch(()=>{});

      let reply = null;

      // TRY 1 - POLLINATIONS - FREE, WORKING 2026
      if (!reply) {
        try {
          let r1 = await axios.get(`https://text.pollinations.ai/${encodeURIComponent(RULES + '\n\nUser: ' + q)}?model=openai`, { timeout: 30000 });
          if (r1.data && typeof r1.data === 'string' && r1.data.length > 5) reply = r1.data;
        } catch(e){ console.log('ai pollinations fail', e.message) }
      }

      // TRY 2 - DAVIDCYRILTECH
      if (!reply) {
        try {
          let r2 = await axios.get(`https://api.davidcyriltech.my.id/ai/chatbot?query=${encodeURIComponent(q)}`, { timeout: 20000 });
          let d = r2.data?.result || r2.data?.response || r2.data?.answer;
          if (d) reply = d;
        } catch(e){ console.log('ai david fail', e.message) }
      }

      // TRY 3 - GIFTED TECH
      if (!reply) {
        try {
          let r3 = await axios.get(`https://api.giftedtech.web.id/api/ai/gpt4?apikey=gifted&prompt=${encodeURIComponent(q)}`, { timeout: 20000 });
          let d = r3.data?.result || r3.data?.response || r3.data?.answer;
          if (d) reply = d;
        } catch(e){ console.log('ai gifted fail', e.message) }
      }

      // TRY 4 - DREADED SITE
      if (!reply) {
        try {
          let r4 = await axios.get(`https://api.dreaded.site/api/chatgpt?text=${encodeURIComponent(q)}`, { timeout: 20000 });
          if (r4.data?.result?.response) reply = r4.data.result.response;
          else if (r4.data?.response) reply = r4.data.response;
        } catch(e){ console.log('ai dreaded fail', e.message) }
      }

      // TRY 5 - POLLINATIONS BACKUP MODEL
      if (!reply) {
        try {
          let r5 = await axios.post(`https://text.pollinations.ai/openai`, { messages: [{role:"system", content: RULES}, {role:"user", content: q}], model:"openai" }, { timeout: 30000 });
          if (r5.data?.choices?.[0]?.message?.content) reply = r5.data.choices[0].message.content;
        } catch(e){ console.log('ai pollinations2 fail', e.message) }
      }

      if (!reply) reply = `Sorry, all AI servers are busy right now. Try again in 10 seconds.\n\nYour question was: "${q}"`;

      reply = String(reply).slice(0, 3500);
      reply = reply.replace(/I am ChatGPT|I'm ChatGPT|As an AI language model|As ChatGPT|developed by OpenAI|I am an AI/gi, 'I am Dark Nova AI');
      reply = reply.replace(/ChatGPT|OpenAI|GPT-4|GPT 4/gi, 'Dark Nova AI');
      let txt = `╭══〘 🤖 𝐒𝐓𝐎𝐑𝐌 𝐀𝐈 〙══⊷❍\n┃ ${toSC("question")}: ${q.slice(0,100)}\n┃\n┃ ${reply}\n┃\n╰═══════════════════⊷❍\n${footer}`;
      await sock.sendMessage(chatId, { text: txt.trim() }, { quoted: m });
      await sock.sendMessage(chatId, { react: { text: "✅", key: m.key } }).catch(()=>{});
    } catch(e){
      console.log('ai error', e);
      await sock.sendMessage(chatId, { text: "AI error, try again" }, { quoted: m });
    }
  }
};
