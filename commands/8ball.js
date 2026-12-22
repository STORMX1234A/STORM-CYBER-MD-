'use strict'
function toSC(s){const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('')}

const ANSWERS=[
"Yes, definitely","It is certain","Without a doubt","Yes","Most likely",
"Outlook good","Signs point to yes","Ask again later","Cannot predict now","Don't count on it",
"My reply is no","My sources say no","Very doubtful","No","Outlook not so good",
"Absolutely!","No way!","Maybe","100% yes","Never","Go for it!","Chances are high"
]

// FIXED BUTTONS - Baileys v6+ interactiveMessage, not old buttons:[]
async function sendBtns(sock, chat, text, footer, btns, m){
  const buttons = btns.map(b => ({
    name: "quick_reply",
    buttonParamsJson: JSON.stringify({ display_text: b.label, id: b.id })
  }))
  try {
    return await sock.sendMessage(chat, {
      viewOnceMessage: {
        message: {
          interactiveMessage: {
            body: { text },
            footer: { text: footer },
            header: { title: toSC("magic 8ball"), subtitle: "", hasMediaAttachment: false },
            nativeFlowMessage: { buttons, messageParamsJson: "" }
          }
        }
      }
    }, { quoted: m })
  } catch(e) {
    const fallback = text + "\n\n" + btns.map(b => `${b.label} : ${b.id}`).join("\n")
    return await sock.sendMessage(chat, { text: fallback }, { quoted: m })
  }
}

export default{
name:"8ball",
aliases:["8b","magicball"],
execute: async(sock,m,args)=>{
 try{
  await sock.sendMessage(m.chat,{react:{text:"🎱",key:m.key}}).catch(()=>{})
  let q=args.join(" ").trim()
  if(!q) return await sock.sendMessage(m.chat,{text:`🎱 ${toSC("ask a question")}\n${toSC("example")}: .8ball ${toSC("will i win?")}`},{quoted:m})

  let isFlip = /\bflip\b|\brotate\b/i.test(q)
  // Remove flip/rotate word from question so it doesn't show in question
  q = q.replace(/\b(flip|rotate)\b/gi,'').replace(/\s+/g,' ').trim() || q
  let ans=ANSWERS[Math.floor(Math.random()*ANSWERS.length)]
  let flip=isFlip ? "🔄" : "🎱"

  let txt=`╭─❍ ${toSC("magic 8ball")} ❍─\n`
  txt+=`│ ❓ ${toSC("question")}: ${toSC(q)}\n`
  txt+=`│\n`
  txt+=`│ ${flip} ${toSC("answer")}: ${toSC(ans)}\n`
  txt+=`╰────────────────\n\n> ${toSC("powered by storm")} 𝐗`

  await sendBtns(sock, m.chat, txt, toSC("8ball controls"), [
    { id: `.8ball ${q}`, label: `🔁 ${toSC("shake again")}` },
    { id: `.8ball flip ${q}`, label: `🔄 ${toSC("flip rotate")}` },
    { id: `.8ball ${toSC("will i be rich?")}`, label: `🎲 ${toSC("random q")}` },
  ], m)
 }catch(e){ await sock.sendMessage(m.chat,{text:`${toSC('error')}: ${toSC(e.message||'failed')}`},{quoted:m}) }
}
}
