import { VOICE_RULES } from '../voice-rules.js';
import axios from 'axios'

function toSmallCaps(t){
 const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
 return t.toLowerCase().split('').map(c=>m[c]||c).join('')
}

export default {
name:"aivoice",
alias:["aivoicenote","askvoice","voicereply"],
execute: async(sock, m, args)=>{
 try{
  if(!m.isOwner && !m.isSubBotOwner){
   return sock.sendMessage(m.chat,{text:`${toSmallCaps("restricted")}\n\n${toSmallCaps("quantum clearance required, owner only")}`},{quoted:m})
  }
  let q = args.join(' ')
  if(!q){
   return sock.sendMessage(m.chat,{text:`${toSmallCaps("ask something for voice reply")}\n\n${toSmallCaps("example: xaivoice what is ai")}`},{quoted:m})
  }

  let answer = null
  const GROQ = process.env.GROQ_API_KEY
  const GEMINI = process.env.GEMINI_API_KEY || process.env.GEMINI_KEY

  // TRY 1 - GROQ (fastest for voice)
  if(!answer && GROQ){
    try{
      let r = await axios.post('https://api.groq.com/openai/v1/chat/completions', {
        model: 'llama-3.3-70b-versatile',
        messages: [{role:'system', content: VOICE_RULES}, {role:'user', content: q}],
        temperature: 0.7,
        max_tokens: 400
      }, { headers:{ Authorization:`Bearer ${GROQ}`, 'Content-Type':'application/json' }, timeout: 25000 })
      answer = r.data?.choices?.[0]?.message?.content
    }catch(e){ console.log('aivoice groq fail', e.response?.data?.error?.message || e.message) }
  }

  // TRY 2 - GEMINI
  if(!answer && GEMINI){
    try{
      let r = await axios.post(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI}`, {
        system_instruction:{ parts:[{text: VOICE_RULES}] },
        contents:[{ parts:[{text: q}] }]
      }, { timeout: 25000 })
      answer = r.data?.candidates?.[0]?.content?.parts?.[0]?.text
    }catch(e){ console.log('aivoice gemini fail', e.response?.data?.error?.message || e.message) }
  }

  // TRY 3 - Pollinations fallback (no key)
  if(!answer){
    try{
      let r = await axios.get(`https://text.pollinations.ai/${encodeURIComponent(VOICE_RULES + '\n\nUser: ' + q)}?model=openai`, { timeout: 30000 })
      if(r.data && typeof r.data === 'string' && r.data.length > 5) answer = r.data
    }catch(e){ console.log('aivoice pollinations fail', e.message) }
  }

  if(!answer) answer = `Sorry, my voice engine is busy right now. Try again in a few seconds.`
  answer = String(answer).replace(/ChatGPT|OpenAI|GPT-4/gi, 'Dark Nova AI').replace(/[*#_>`]/g, '').slice(0, 350)

  // TTS
  let audioBuffer = null
  try{
    let { data } = await axios.get(`https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q=${encodeURIComponent(answer)}`, { responseType:'arraybuffer', headers:{'User-Agent':'Mozilla/5.0'} })
    if(data && data.length > 1000) audioBuffer = Buffer.from(data)
  }catch(e){ console.log('tts google fail', e.message) }

  if(audioBuffer){
    await sock.sendMessage(m.chat, { audio: audioBuffer, mimetype:'audio/mpeg', fileName:'dark-nova-voice.mp3', ptt:false }, {quoted:m})
  } else {
    await sock.sendMessage(m.chat,{text:`${toSmallCaps("voice engine error, here text:")}\n\n${answer}`},{quoted:m})
  }

 }catch(e){ console.log(e) }
}
}
