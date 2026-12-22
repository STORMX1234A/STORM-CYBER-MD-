'use strict'
import 'dotenv/config';
import { RULES } from '../rules.js';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name:"simi",
  description:"Simi chatbot",
  aliases:["simsimi"],
  execute: async (sock,m,args)=>{
    const chatId=m.chat||m.key?.remoteJid
    const footer=`> ${toSC("powered by storm x")}`
    const q=args.join(' ')
    if(!q) return sock.sendMessage(chatId,{text:`💬 ${toSC("use")}: xsimi hello\n${footer}`},{quoted:m})
    const GROQ = process.env.GROQ_API_KEY
    const GEMINI = process.env.GEMINI_API_KEY
    let answer = null
    if(!answer && GROQ){
      try{
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method:'POST',
          headers:{ Authorization:`Bearer ${GROQ}`, 'Content-Type':'application/json' },
          body: JSON.stringify({
            model:'openai/gpt-oss-120b',
            messages:[{role:'system', content: RULES},{role:'user', content: q}],
            temperature:0.8,
            max_tokens:800
          })
        })
        const j = await res.json()
        if(j.error) console.log('[simi groq]', JSON.stringify(j.error))
        answer = j?.choices?.[0]?.message?.content
      }catch(e){ console.log('[simi groq fail]', e.message) }
    }
    if(!answer && GEMINI){
      try{
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${GEMINI}`, {
          method:'POST',
          headers:{'Content-Type':'application/json'},
          body: JSON.stringify({
            system_instruction:{ parts:[{text: RULES}] },
            contents:[{ parts:[{text: q}] }]
          })
        })
        const j = await res.json()
        if(j.error) console.log('[simi gemini]', JSON.stringify(j.error))
        answer = j?.candidates?.[0]?.content?.parts?.[0]?.text
      }catch(e){ console.log('[simi gemini fail]', e.message) }
    }
    if(!answer){
      return sock.sendMessage(chatId,{text:`❌ ${toSC("simi down, check groq / gemini key in .env")}\n${footer}`},{quoted:m})
    }
    answer = String(answer).replace(/ChatGPT|OpenAI|GPT-4/gi, 'Dark Nova AI')
    await sock.sendMessage(chatId,{text:`🤖 ${answer}\n${footer}`},{quoted:m})
  }
}
