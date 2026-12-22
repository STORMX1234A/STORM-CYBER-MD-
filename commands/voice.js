'use strict'

function toSC(s){
  const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
  return String(s||'').toLowerCase().split('').map(c=>mp[c]||c).join('');
}

global.voicePending = global.voicePending || new Map();

export default{
  name:"voice",
  aliases:["voicegirl","voiceboy"],
  execute: async(sock,m,args)=>{
    try{
      const chatId = m.chat
      const sender = m.sender || m.key?.participant || m.key?.remoteJid
      const body = (m.body || m.text || "").trim().toLowerCase()

      // ============ STEP 2: USER REPLIED 1 OR 2 ============
      if((body === "1" || body === "2") && global.voicePending.has(sender)){
        let pending = global.voicePending.get(sender)
        let gender = body === "1" ? "girl" : "boy"
        global.voicePending.delete(sender)

        try{ await sock.sendMessage(chatId,{react:{text: gender==="girl"?"🎀":"🧢",key:m.key}}) }catch{}

        // GET AI ANSWER
        let apiKey = process.env.GROQ_API_KEY
        let res = await fetch("https://api.groq.com/openai/v1/chat/completions",{
          method:"POST",
          headers:{ "Authorization":`Bearer ${apiKey}`, "Content-Type":"application/json" },
          body: JSON.stringify({
            model:"llama-3.3-70b-versatile",
            messages:[
              {role:"system",content:"You are Storm Cyber MD voice assistant. Answer short, clear, under 100 words for voice. No markdown, no *, no #. Plain text only."},
              {role:"user",content:pending}
            ],
            max_tokens:400
          })
        })
        let data = await res.json()
        let answer = data.choices?.[0]?.message?.content || "voice search failed"
        answer = answer.replace(/[*#_>]/g,"").slice(0,900)

        // SEND ONLY VOICE - NO TEXT
        let voiceName = gender === "girl" ? "Emma" : "Brian"
        let ttsUrl = `https://api.streamelements.com/kappa/v2/speech?voice=${voiceName}&text=${encodeURIComponent(answer)}`

        await sock.sendMessage(chatId,{
          audio:{url:ttsUrl},
          mimetype:'audio/mpeg',
          ptt:true
        },{quoted:m})
        return
      }

      // ============ DIRECT: .voicegirl / .voiceboy ============
      let cmd = (m.command || "").toLowerCase()
      if(cmd === "voicegirl" || cmd === "voiceboy"){
        if(!args[0]) return await sock.sendMessage(chatId,{text: toSC("usage: .voicegirl what is storm")},{quoted:m})
        let prompt = args.join(" ")
        let gender = cmd === "voicegirl" ? "girl" : "boy"
        // save and reuse same flow
        global.voicePending.set(sender, prompt)
        // fake it as if user replied
        m.body = gender === "girl" ? "1" : "2"
        // call again via manual trigger
        let fakeBody = gender === "girl" ? "1" : "2"
        // just run generation directly
        global.voicePending.delete(sender)
        try{ await sock.sendMessage(chatId,{react:{text: gender==="girl"?"🎀":"🧢",key:m.key}}) }catch{}
        let apiKey = process.env.GROQ_API_KEY
        let res = await fetch("https://api.groq.com/openai/v1/chat/completions",{
          method:"POST",
          headers:{ "Authorization":`Bearer ${apiKey}`, "Content-Type":"application/json" },
          body: JSON.stringify({
            model:"llama-3.3-70b-versatile",
            messages:[
              {role:"system",content:"You are Storm Cyber MD voice assistant. Answer short, clear, under 100 words for voice. No markdown, no *, no #. Plain text only."},
              {role:"user",content:prompt}
            ],
            max_tokens:400
          })
        })
        let data = await res.json()
        let answer = (data.choices?.[0]?.message?.content || "voice search failed").replace(/[*#_>]/g,"").slice(0,900)
        let voiceName = gender === "girl" ? "Emma" : "Brian"
        let ttsUrl = `https://api.streamelements.com/kappa/v2/speech?voice=${voiceName}&text=${encodeURIComponent(answer)}`
        await sock.sendMessage(chatId,{ audio:{url:ttsUrl}, mimetype:'audio/mpeg', ptt:true },{quoted:m})
        return
      }

      // ============ STEP 1: .voice <prompt> ============
      if(!args[0]){
        return await sock.sendMessage(chatId,{text: toSC("usage: .voice what is storm md")},{quoted:m})
      }

      let prompt = args.join(" ")
      global.voicePending.set(sender, prompt)
      setTimeout(()=>{ if(global.voicePending.get(sender)===prompt) global.voicePending.delete(sender) }, 60000)

      try{ await sock.sendMessage(chatId,{react:{text:"🔊",key:m.key}}) }catch{}

      // ONLY THIS TEXT - NO ANSWER YET
      let txt =
        `🔊 ${toSC("voice pro")}\n\n` +
        `${toSC("choose voice")}\n\n` +
        `1️⃣ 🎀 ${toSC("girl voice")}\n` +
        `2️⃣ 🧢 ${toSC("boy voice")}\n\n` +
        `> ${toSC("reply 1 or 2")}`

      await sock.sendMessage(chatId,{text: txt},{quoted:m})

    }catch(e){
      console.log('[VOICE ERROR]', e?.message || e)
      await sock.sendMessage(m.chat,{text: toSC("voice error")},{quoted:m})
    }
  }
}
