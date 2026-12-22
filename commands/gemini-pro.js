'use strict'
import { RULES } from '../rules.js';
export default {
  name: "gemini",
  aliases: ["gemini-pro", "geminipro", "bard"],
  description: "Ask Gemini",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    try {
      let input = args.join(' ').trim();
      if (!input) {
        await sock.sendMessage(chatId, { text: `Ask Dark Nova anything\nExample: .gemini explain black hole` }, { quoted: m });
        return;
      }
      await sock.sendMessage(chatId, { text: `Thinking...` }, { quoted: m });
      const system = RULES;
      let answer = null;
      const GEMINI_KEY = process.env.GEMINI_API_KEY;
      const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY;
      const GROQ_KEY = process.env.GROQ_API_KEY;
      if (GEMINI_KEY && !answer) {
        for (const model of ["gemini-2.0-flash", "gemini-1.5-flash", "gemini-2.0-flash-lite"]) {
          if (answer) break;
          try {
            const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_KEY}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                system_instruction: { parts: [{ text: system }] },
                contents: [{ parts: [{ text: input }] }]
              })
            });
            if (r.ok) {
              const j = await r.json();
              answer = j?.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || null;
            }
          } catch (e) {}
        }
      }
      if (OPENROUTER_KEY && !answer) {
        for (const model of ["meta-llama/llama-3.3-70b-instruct:free", "openai/gpt-oss-120b", "google/gemini-2.0-flash-exp:free"]) {
          if (answer) break;
          try {
            const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Authorization": `Bearer ${OPENROUTER_KEY}` },
              body: JSON.stringify({
                model: model,
                messages: [{ role: "system", content: system }, { role: "user", content: input }],
                temperature: 0.7,
                max_tokens: 3500
              })
            });
            if (r.ok) {
              const j = await r.json();
              answer = j?.choices?.[0]?.message?.content || null;
            }
          } catch (e) {}
        }
      }
      if (GROQ_KEY && !answer) {
        for (const model of ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "llama-3.1-8b-instant"]) {
          if (answer) break;
          try {
            const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Authorization": `Bearer ${GROQ_KEY}` },
              body: JSON.stringify({
                model: model,
                messages: [{ role: "system", content: system }, { role: "user", content: input }],
                temperature: 0.7,
                max_tokens: 3500
              })
            });
            if (r.ok) {
              const j = await r.json();
              answer = j?.choices?.[0]?.message?.content || null;
            }
          } catch (e) {}
        }
      }
      if (!answer) throw new Error("Dark Nova not responding - try again");
      await sock.sendMessage(chatId, { text: `${String(answer).slice(0, 4000)}` }, { quoted: m });
    } catch (e) {
      await sock.sendMessage(chatId, { text: `Dark Nova failed\n${e.message}` }, { quoted: m });
    }
  }
};
