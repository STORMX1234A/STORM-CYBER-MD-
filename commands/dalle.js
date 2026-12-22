'use strict'
import { RULES } from '../rules.js';
function toSC(s){
  const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
  return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('');
}
const sleep = (ms) => new Promise(r=>setTimeout(r, ms));
async function fetchBuf(url, opts={}, ms=30000){
  const c = new AbortController(); const t = setTimeout(()=>c.abort(), ms);
  try { const r = await fetch(url, { ...opts, signal: c.signal }); return r; } finally { clearTimeout(t); }
}
// FIX: if API returns HTML "<!doctype", don't crash, return null
async function safeJson(res){
  try {
    const txt = await res.text();
    if (!txt || txt.trim().startsWith("<")) { console.log('[DALLE] got HTML not JSON, api down / cloudflare'); return null; }
    return JSON.parse(txt);
  } catch(e){ console.log('[DALLE] safeJson fail:', e.message); return null; }
}
export default{
  name:"dalle",
  aliases:["dall","dalle2","openaiimg"],
  execute: async(sock,m,args,ctx)=>{
    const chatId = m.chat || m.key?.remoteJid || m.from
    const send = async (text) => { try { await sock.sendMessage(chatId, { text }, { quoted: m }); } catch { try { await sock.sendMessage(chatId, { text }); } catch {} } };
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch {} };
    try{
      let prompt = "";
      if (Array.isArray(args)) prompt = args.join(' ').trim();
      else if (typeof args === 'string') prompt = args.trim();
      else if (args && Array.isArray(args.args)) prompt = args.args.join(' ').trim();
      if (!prompt && ctx && Array.isArray(ctx.args)) prompt = ctx.args.join(' ').trim();
      if (!prompt) {
        let body = m?.body || m?.text || m?.msg?.body || m?.message?.conversation || m?.message?.extendedTextMessage?.text || "";
        prompt = String(body).replace(/^[./!]\s*(dalle|dall|dalle2|openaiimg)\s*/i, "").trim();
      }
      if(!prompt) { await send(`${toSC("usage:.dalle a futuristic city")}`); return; }
      await react("🎨");
      await send(`🎨 ${toSC("generating image")}...`);
      let imgBuf = null;
      try {
        console.log('[DALLE] horde free mode...');
        const r = await fetchBuf("https://stablehorde.net/api/v2/generate/async", {
          method: "POST", headers: { "Content-Type": "application/json", "apikey": "0000000000" },
          body: JSON.stringify({ prompt: prompt, params: { width: 512, height: 512, steps: 15, n: 1, sampler_name: "k_euler", cfg_scale: 7 }, nsfw: false, censor_nsfw: true, models: ["DreamShaper"] })
        }, 30000);
        console.log('[DALLE] horde submit:', r.status);
        if (r.ok) {
          const d = await safeJson(r);
          const id = d?.id;
          if (id) {
            for (let i=0; i<36; i++) {
              await sleep(5000);
              const check = await fetchBuf(`https://stablehorde.net/api/v2/generate/check/${id}`, {}, 20000);
              const cd = await safeJson(check) || {};
              console.log(`[DALLE] horde ${i+1}/36 done=${cd?.done} waiting=${cd?.waiting}`);
              if (!cd || cd?.done === undefined) { console.log('[DALLE] horde returned HTML, retrying...'); continue; }
              if (cd?.done) {
                const st = await fetchBuf(`https://stablehorde.net/api/v2/generate/status/${id}`, {}, 20000);
                const sd = await safeJson(st) || {};
                const img = sd?.generations?.[0]?.img;
                if (img) {
                  if (img.startsWith("http")) { const ir = await fetchBuf(img, {}, 40000); imgBuf = Buffer.from(await ir.arrayBuffer()); }
                  else { imgBuf = Buffer.from(img, "base64"); }
                  break;
                }
                break;
              }
            }
          }
        }
      } catch(e){ console.log('[DALLE] horde fail:', e.message); }
      if (!imgBuf || imgBuf.length < 5000) {
        await send(`❌ ${toSC("dalle failed")}\nHorde busy / returned HTML. Wait 2 mins, send ONCE.`);
        await react("❌"); return;
      }
      await sock.sendMessage(chatId, { image: imgBuf, caption: `*${toSC("dalle pro")}* 🤖🎨\n\n*${toSC("prompt")}:* ${prompt}\n\n> ${toSC("powered by storm cyber md")}` }, { quoted: m });
      await react("✅");
    }catch(e){ console.log('[DALLE]', e); await send(`${toSC("dalle error")}`); }
  }
}
