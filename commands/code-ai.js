'use strict'
import { RULES } from '../rules.js';

let lastPollinations = 0;
let polliQueue = Promise.resolve();
let lastOVH = 0;

export default {
  name: "code-ai",
  aliases: ["codeai", "code", "codeme"],
  description: "AI code helper - free no-key APIs only",
  execute: async (sock, m, args, ctx) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid || m.from;
    const footer = `> ${toSC("powered by storm x")}`;
    const send = async (text) => {
      try { await sock.sendMessage(chatId, { text }, { quoted: m }); return; } catch {}
      try { await sock.sendMessage(chatId, { text }); } catch (e) { console.log('[code-ai] send fail:', e.message); }
    };
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch {} };

    try {
      let input = "";
      if (Array.isArray(args)) input = args.join(' ').trim();
      else if (typeof args === 'string') input = args.trim();
      else if (args && Array.isArray(args.args)) input = args.args.join(' ').trim();
      else if (args && typeof args.text === 'string') input = args.text.trim();
      if (!input && ctx && Array.isArray(ctx.args)) input = ctx.args.join(' ').trim();
      if (!input && ctx && typeof ctx.text === 'string') input = ctx.text.trim();
      if (!input) {
        let body = m?.body || m?.text || m?.msg?.body || m?.message?.conversation || m?.message?.extendedTextMessage?.text || "";
        input = String(body).replace(/^[./!]\s*(code-ai|codeai|codeme|code)\s*/i, "").trim();
      }
      if (!input) { await send(`${toSC("ask for code")}\n${toSC("example: .code-ai make login page in html")}\n${footer}`); return; }

      await react("💻");
      await send(`💻 ${toSC("working on your code")}...`);
      const prompt = `You are an expert coding assistant. Give clean, working, complete code with short explanation. No extra talk. User request: ${input}`;
      let ans = "";

      const fetchTimeout = async (url, opts, ms=30000) => {
        const c = new AbortController();
        const t = setTimeout(()=>c.abort(), ms);
        try { return await fetch(url, { ...opts, signal: c.signal }); }
        finally { clearTimeout(t); }
      };
      const parseOpenAI = async (r) => {
        const d = await r.json();
        return d?.choices?.[0]?.message?.content || d?.result || "";
      };

      // 1 - LLM7 CODESTRAL - BEST FOR CODE, no key
      if (!ans) {
        try {
          console.log('[code-ai] trying llm7-codestral...');
          const r = await fetchTimeout("https://api.llm7.io/v1/chat/completions", {
            method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer unused" },
            body: JSON.stringify({ model: "codestral-latest", messages: [{ role: "user", content: prompt }], temperature: 0.2 })
          });
          console.log('[code-ai] llm7-codestral status:', r.status);
          if (r.ok) { ans = await parseOpenAI(r); }
        } catch(e){ console.log('[code-ai] llm7-codestral fail:', e.message); }
      }

      // 2 - LLM7 GPT-OSS 20B - backup
      if (!ans) {
        try {
          console.log('[code-ai] trying llm7-gpt-oss...');
          const r = await fetchTimeout("https://api.llm7.io/v1/chat/completions", {
            method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer unused" },
            body: JSON.stringify({ model: "gpt-oss:20b", messages: [{ role: "user", content: prompt }], temperature: 0.2 })
          });
          console.log('[code-ai] llm7-gpt-oss status:', r.status);
          if (r.ok) { ans = await parseOpenAI(r); }
        } catch(e){ console.log('[code-ai] llm7-gpt-oss fail:', e.message); }
      }

      // 3 - OVH QWEN3-CODER - built for code, 2/min, no key
      if (!ans) {
        try {
          const wait = 30000 - (Date.now() - lastOVH);
          if (wait > 0) await new Promise(r=>setTimeout(r, wait));
          lastOVH = Date.now();
          console.log('[code-ai] trying ovh-qwen-coder...');
          const r = await fetchTimeout("https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model: "Qwen3-Coder-30B-A3B-Instruct", messages: [{ role: "user", content: prompt }], temperature: 0.2, max_tokens: 2000 })
          });
          console.log('[code-ai] ovh status:', r.status);
          if (r.ok) { ans = await parseOpenAI(r); }
        } catch(e){ console.log('[code-ai] ovh fail:', e.message); }
      }

      // 4 - OVH QWEN 27B - backup model
      if (!ans) {
        try {
          console.log('[code-ai] trying ovh-qwen27b...');
          const r = await fetchTimeout("https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model: "Qwen3-27B", messages: [{ role: "user", content: prompt }], temperature: 0.2, max_tokens: 2000 })
          });
          console.log('[code-ai] ovh27b status:', r.status);
          if (r.ok) { ans = await parseOpenAI(r); }
        } catch(e){ console.log('[code-ai] ovh27b fail:', e.message); }
      }

      // 5 - KILO GATEWAY free - 200/hr, no key
      if (!ans) {
        try {
          console.log('[code-ai] trying kilo...');
          const r = await fetchTimeout("https://ai-gateway.kilo.ai/api/v1/chat/completions", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model: "qwen3-coder:free", messages: [{ role: "user", content: prompt }], temperature: 0.2 })
          });
          console.log('[code-ai] kilo status:', r.status);
          if (r.ok) { ans = await parseOpenAI(r); }
        } catch(e){ console.log('[code-ai] kilo fail:', e.message); }
      }

      // 6 - POLLINATIONS POST - queued 50s, last resort
      if (!ans) {
        try {
          console.log('[code-ai] trying pollinations (queued)...');
          const job = polliQueue.then(async () => {
            const wait = 50000 - (Date.now() - lastPollinations);
            if (wait > 0) { console.log(`[code-ai] pollinations wait ${Math.ceil(wait/1000)}s`); await new Promise(r=>setTimeout(r, wait)); }
            lastPollinations = Date.now();
            const r = await fetchTimeout("https://text.pollinations.ai/", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ messages: [{ role: "user", content: prompt }], model: "openai" })
            }, 30000);
            console.log('[code-ai] pollinations status:', r.status);
            if (!r.ok) return "";
            return await r.text();
          });
          polliQueue = job.catch(()=>{});
          const res = await job;
          if (res && res.length > 10) ans = res.trim();
        } catch(e){ console.log('[code-ai] pollinations fail:', e.message); }
      }

      if (!ans) {
        await send(`❌ ${toSC("code-ai failed")}\nAll free APIs are rate-limited right now.\nWait 1 min, send ONCE only. Don't spam.\n${footer}`);
        await react("❌"); return;
      }

      const text = `💻 ${toSC("code ai")}\n\n${ans}\n\n${footer}`;
      if (text.length > 4000) { for (let i=0;i<text.length;i+=3800) await send(text.slice(i,i+3800)); }
      else await send(text);
      await react("✔️");
    } catch(e) {
      console.log('[code-ai] FATAL:', e.message);
      await react("❌");
      await send(`${toSC("code-ai failed")}\n${e.message}\n${footer}`);
    }
  }
};
