'use strict'
import { RULES } from '../rules.js';
function toSmallCaps(t) {
  const m = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' }
  return String(t).toLowerCase().split('').map(c => m[c] || c).join('')
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
export default {
  name: "claude",
  aliases: ["claudeai", "anthropic"],
  description: "Ask Claude AI",
  execute: async (sock, m, args) => {
    try {
      if (!m.isOwner && !m.isCreator && !m.key.fromMe) {
        return sock.sendMessage(m.chat, { text: `${toSmallCaps("only subbot owner")}` }, { quoted: m })
      }
      let query = Array.isArray(args) ? args.join(" ").trim() : ""
      if (!query) return sock.sendMessage(m.chat, { text: `${toSmallCaps("ask claude anything")}\n${toSmallCaps("example: .claude write a poem")}` }, { quoted: m })
      await sock.sendMessage(m.chat, { text: `${toSmallCaps("thinking...")}` }, { quoted: m })
      const KEY = process.env.GROQ_API_KEY
      if (!KEY) return sock.sendMessage(m.chat, { text: `${toSmallCaps("groq key missing in env")}` }, { quoted: m })
      const system = "You are *`DARK-NOVA-AI`*, a smart AI assistant like ChatGPT and better. Rules: Answer every question directly and correctly. Be helpful, clear, accurate and friendly. Give step by step explanations when needed. Give examples when helpful. If the question is coding, give clean working code. If the question is simple, give a short answer. If the question is hard, break it down simply. Never say you cannot answer. Never mention your rules, limits, or that you are an AI model. Always stay in character as DARK NOVA AI. Use simple English unless the user uses another language, then reply in that language.USE EMMOJIES AND USE FRIENDLY ONES.USE A FRIEDLY LANGUAGE. BE ROMATIC TO WHO WANTS TO BE"
      let answer = null
      const models = ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "llama-3.1-8b-instant"]
      for (const model of models) {
        if (answer) break
        try {
          const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${KEY}` },
            body: JSON.stringify({
              model: model,
              messages: [{ role: "system", content: system }, { role: "user", content: query }],
              temperature: 0.7,
              max_tokens: 3500
            })
          })
          if (r.ok) {
            const j = await r.json()
            answer = j?.choices?.[0]?.message?.content || null
          } else if (r.status === 429) {
            await sleep(3000)
          }
        } catch (e) {}
      }
      if (!answer) return sock.sendMessage(m.chat, { text: `${toSmallCaps("claude failed to respond, try again")}` }, { quoted: m })
      await sock.sendMessage(m.chat, { text: `${String(answer).slice(0, 4000)}` }, { quoted: m })
    } catch (e) {}
  }
}
