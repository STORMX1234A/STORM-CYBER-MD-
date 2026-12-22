'use strict'
import { RULES } from '../rules.js';
function toSC(s){
  const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
  return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('');
}
async function safeJson(res){
  try {
    const txt = await res.text();
    if (!txt || txt.trim().startsWith("<")) { console.log('[MJ] got HTML not JSON'); return null; }
    return JSON.parse(txt);
  } catch(e){ console.log('[MJ] safeJson fail:', e.message); return null; }
}
export default{
  name:"midjourney",
  aliases:["mj","midj"],
  execute: async(sock,m,args)=>{
    const chatId = m.chat || m.key?.remoteJid || m.from
    try{
      let prompt = Array.isArray(args) ? args.join(' ').trim() : "";
      if(!prompt){
        let body = m?.body || m?.text || m?.message?.conversation || m?.message?.extendedTextMessage?.text || "";
        prompt = String(body).replace(/^[./!]\s*(midjourney|mj|midj)\s*/i, "").trim();
      }
      if(!prompt) return await sock.sendMessage(chatId, { text: `${toSC("usage:.midjourney superman cinematic")}` }, { quoted: m });
      await sock.sendMessage(chatId, { react: { text: "🎨", key: m.key } });
      await sock.sendMessage(chatId, { text: `🎨 ${toSC("generating image")}...` }, { quoted: m });
      const full = `${prompt}, ultra detailed, cinematic lighting`;
      const c1 = new AbortController(); setTimeout(()=>c1.abort(), 30000);
      const r = await fetch("https://stablehorde.net/api/v2/generate/async", { method: "POST", headers: { "Content-Type": "application/json", "apikey": "0000000000" }, body: JSON.stringify({ prompt: full, params: { width: 512, height: 512, steps: 15, n: 1 }, nsfw: false, models: ["DreamShaper"] }), signal: c1.signal });
      if (!r.ok) return await sock.sendMessage(chatId, { text: `❌ ${toSC("midjourney failed")} - horde busy, try again` }, { quoted: m });
      const d = await safeJson(r) || {};
      const id = d?.id;
      if (!id) return await sock.sendMessage(chatId, { text: `❌ ${toSC("midjourney failed")} - horde returned HTML, try again` }, { quoted: m });
      let buf = null;
      for (let i=0; i<36; i++) {
        await new Promise(x=>setTimeout(x, 5000));
        const check = await fetch(`https://stablehorde.net/api/v2/generate/check/${id}`);
        const cd = await safeJson(check) || {};
        if (cd?.done === undefined) continue;
        if (cd?.done) {
          const st = await fetch(`https://stablehorde.net/api/v2/generate/status/${id}`);
          const sd = await safeJson(st) || {};
          const img = sd?.generations?.[0]?.img;
          if (img) { buf = img.startsWith("http") ? Buffer.from(await (await fetch(img)).arrayBuffer()) : Buffer.from(img, "base64"); }
          break;
        }
      }
      if (!buf) return await sock.sendMessage(chatId, { text: `❌ ${toSC("midjourney failed")} - horde busy` }, { quoted: m });
      await sock.sendMessage(chatId, { image: buf, caption: `*${toSC("midjourney")}* 🎨\n\n*${toSC("prompt")}:* ${prompt}\n\n> ${toSC("powered by storm cyber md")}` }, { quoted: m });
      await sock.sendMessage(chatId, { react: { text: "✅", key: m.key } });
    }catch(e){ console.log('[MJ]', e); }
  }
}
