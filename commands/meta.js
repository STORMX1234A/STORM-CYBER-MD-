'use strict'
import { RULES } from '../rules.js';

function toSC(s) {
  const mp = {
    a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',
    h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',
    o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',
    v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'
  }
  return String(s || '').toLowerCase().split('').map(c => mp[c] || c).join('')
}

export default {
  name: 'meta',
  aliases: ['askmeta', 'meta-ai'],
  category: 'general',
  desc: 'ᴍᴇᴛᴀ ᴀɪ',
  usage: 'xmeta who is alan walker',

  execute: async (sock, m, args, ctx = {}) => {
    const chatId = m.chat || ctx.from || m.key?.remoteJid
    const quotedMsg = m.key ? m : undefined
    const reply = async (text) => {
      try { return await sock.sendMessage(chatId, { text }, { quoted: quotedMsg }) }
      catch (e) { try { return await sock.sendMessage(chatId, { text }) } catch {} }
    }
    const react = async (emoji) => {
      try { if (m.key) await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }) } catch {}
    }

    try {
      const query = (args || []).join(' ').trim()
      if (!query) {
        await react('❓')
        return await reply(`*ᴍᴇᴛᴀ ᴀɪ*\n\n${toSC('ask anything')}\n${toSC('example: xmeta who is alan walker')}`)
      }

      await react('🤖')

      let answer = null
      const GROQ = process.env.GROQ_API_KEY
      const GEMINI = process.env.GEMINI_API_KEY || process.env.GEMINI_KEY

      // 1. GROQ
      if (!answer && GROQ) {
        try {
          const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: { Authorization: `Bearer ${GROQ}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: 'llama-3.3-70b-versatile',
              messages: [{ role: 'system', content: RULES }, { role: 'user', content: query }],
              temperature: 0.7,
              max_tokens: 1200
            })
          })
          const j = await res.json()
          answer = j?.choices?.[0]?.message?.content
        } catch (e) { console.log('[meta groq fail]', e.message) }
      }

      // 2. GEMINI
      if (!answer && GEMINI) {
        try {
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: RULES }] },
              contents: [{ parts: [{ text: query }] }]
            })
          })
          const j = await res.json()
          answer = j?.candidates?.[0]?.content?.parts?.[0]?.text
        } catch (e) { console.log('[meta gemini fail]', e.message) }
      }

      // 3. Pollinations fallback - no key needed
      if (!answer) {
        try {
          const res = await fetch(`https://text.pollinations.ai/${encodeURIComponent(RULES + '\n\nUser: ' + query)}?model=openai`)
          const t = await res.text()
          if (t && t.length > 5) answer = t
        } catch (e) { console.log('[meta pollinations fail]', e.message) }
      }

      if (!answer) {
        await react('❌')
        return await reply(`*ᴍᴇᴛᴀ ᴀɪ*\n\n${toSC('sorry all ai servers are busy, try again in 10 seconds')}`)
      }

      answer = String(answer).replace(/ChatGPT|OpenAI|GPT-4/gi, 'Dark Nova AI')
      if (answer.length > 3000) answer = answer.slice(0, 3000)

      await react('✔️')
      return await reply(`*ᴍᴇᴛᴀ ᴀɪ*\n\n${toSC('question')}: ${query}\n\n${answer}\n\n> ${toSC('powered by storm x')}`)

    } catch (e) {
      console.log('[ᴍᴇᴛᴀ ᴇʀʀᴏʀ]', e?.message || e)
      try { await react('❌') } catch {}
      return await reply(`*ᴍᴇᴛᴀ ᴀɪ*\n\n${toSC('failed, check your internet and try again')}`)
    }
  }
}
