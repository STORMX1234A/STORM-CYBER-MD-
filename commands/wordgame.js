'use strict'
import fs from 'node:fs'
function toSC(s){const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('')}

function getDB(chat){ let p=`./database/word_${chat.replace(/[^0-9a-z]/gi,'_')}.json`; if(fs.existsSync(p)) try{ return JSON.parse(fs.readFileSync(p)) }catch{ return null } return null }
function saveDB(chat,d){ fs.mkdirSync("./database",{recursive:true}); fs.writeFileSync(`./database/word_${chat.replace(/[^0-9a-z]/gi,'_')}.json`,JSON.stringify(d)) }

const WORDS={
 easy:["apple","mango","house","water","light","happy","storm","music","pizza","tiger","phone","smile","beach","dream","magic"],
 medium:["planet","garden","bridge","shadow","candle","thunder","journey","freedom","horizon","diamond","kitchen","library","voltage","monster","factory"],
 hard:["labyrinth","conundrum","epiphany","paradox","quixotic","serendipity","ubiquitous","eloquent","nostalgia","melancholy","ambiguous","catalyst","dichotomy","ephemeral","maverick"]
}
function shuffle(w){ let a=w.split(""); for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]] } return a.join("") }
function hintWord(w, tries){
 if(tries===0) return toSC(w[0])+"_".repeat(w.length-1)+` (${w.length} ${toSC('letters')})`
 if(tries===1) return toSC(w[0])+ "_".repeat(w.length-2)+toSC(w.slice(-1))+` (${w.length})`
 return toSC(w.slice(0,2))+"_".repeat(w.length-3)+toSC(w.slice(-1))
}
function gen(level){
 let list=WORDS[level]||WORDS.easy
 let word=list[Math.floor(Math.random()*list.length)]
 let scrambled=shuffle(word)
 while(scrambled===word) scrambled=shuffle(word)
 return {word, scrambled}
}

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
            header: { title: toSC("word game"), subtitle: "", hasMediaAttachment: false },
            nativeFlowMessage: { buttons, messageParamsJson: "" }
          }
        }
      }
    }, { quoted: m })
  } catch(e) {
    // Fallback: text + commands if WhatsApp rejects buttons
    const fallback = text + "\n\n" + btns.map(b => `${b.label} : ${b.id}`).join("\n")
    return await sock.sendMessage(chat, { text: fallback }, { quoted: m })
  }
}

const BTN_MAIN = [
  { id: ".wordgame hint", label: `💡 ${toSC("hint")}` },
  { id: ".wordgame flip", label: `🔄 ${toSC("flip level")}` },
  { id: ".wordgame next", label: `⏭️ ${toSC("next")}` },
]
const BTN_HINT = [
  { id: ".wordgame answer", label: `👁️ ${toSC("answer")}` },
  { id: ".wordgame flip", label: `🔄 ${toSC("flip")}` },
  { id: ".wordgame next", label: `⏭️ ${toSC("skip")}` },
]

export default{
name:"wordgame",
aliases:["word","anagram","scramble"],
execute: async(sock,m,args)=>{
 try{
  await sock.sendMessage(m.chat,{react:{text:"🔤",key:m.key}}).catch(()=>{})
  let chat=m.chat
  let data=getDB(chat)
  let sub=(args[0]?.toLowerCase() || "start").trim()

  if(!data && !["start","next","new","flip","rotate","hint","board","answer"].includes(sub)){
    return await sock.sendMessage(chat,{text:`${toSC('no game running. starting one now')} 👇\n${toSC('use')} .wordgame start`},{quoted:m})
  }

  if(!data || sub==="start" || sub==="next" || sub==="new"){
   let level=data?.level||"easy"
   let {word,scrambled}=gen(level)
   data={word,scrambled,level,tries:0}
   saveDB(chat,data)
   return await sendBtns(sock, chat, `╭─❍ ${toSC("word game")} [${toSC(level)}] ❍─\n│ 🔤 ${toSC(scrambled)}\n│ ${toSC("unscramble it")}\n│\n│ ✏️ .wordgame <word>\n╰────────────────\n\n> ${toSC("powered by storm")} 𝐗`, toSC("unscramble"), BTN_MAIN, m)
  }

  if(sub==="flip" || sub==="rotate"){
   let levels=["easy","medium","hard"]
   let next=levels[(levels.indexOf(data.level)+1)%levels.length]
   let {word,scrambled}=gen(next)
   data={word,scrambled,level:next,tries:0}
   saveDB(chat,data)
   return await sendBtns(sock, chat, `🔄 ${toSC("flipped to")} ${toSC(next)}\n\n🔤 ${toSC(scrambled)}\n${toSC("unscramble")}\n\n> ${toSC("powered by storm")} 𝐗`, toSC(`level ${next}`), BTN_MAIN, m)
  }

  if(sub==="board" || sub==="hint"){
   let h=hintWord(data.word, data.tries)
   return await sendBtns(sock, chat, `💡 ${toSC("hint")}: ${h}\n\n🔤 ${toSC(data.scrambled)}`, toSC("hint"), BTN_HINT, m)
  }

  if(sub==="answer"){
   let old=data.word
   let {word,scrambled}=gen(data.level)
   data={word,scrambled,level:data.level,tries:0}
   saveDB(chat,data)
   return await sendBtns(sock, chat, `👁️ ${toSC("answer")}: ${toSC(old)}\n\n⏭️ ${toSC("next")}: ${toSC(scrambled)}\n\n> ${toSC("powered by storm")} 𝐗`, toSC("revealed"), BTN_MAIN, m)
  }

  let guess=args.join("").toLowerCase().replace(/[^a-z]/g,'')
  if(!guess) return await sock.sendMessage(chat,{text:`✏️ ${toSC("guess")}: .wordgame <word>`},{quoted:m})
  data.tries++; saveDB(chat,data)
  if(guess===data.word){
   let tries=data.tries
   let {word,scrambled}=gen(data.level)
   data={word,scrambled,level:data.level,tries:0}
   saveDB(chat,data)
   return await sendBtns(sock, chat, `🎉 ${toSC("correct!")} ${toSC(guess)}\n🏆 ${toSC("in")} ${tries} ${toSC("tries")}\n\n⏭️ ${toSC("next")}: ${toSC(scrambled)}\n\n> ${toSC("powered by storm")} 𝐗`, toSC("you won"), BTN_MAIN, m)
  } else {
   return await sendBtns(sock, chat, `❌ ${toSC("wrong!")} ${toSC(guess)}\n\n🔤 ${toSC(data.scrambled)} [${toSC("try")} ${data.tries}]`, toSC("try again"), BTN_HINT, m)
  }
 }catch(e){ await sock.sendMessage(m.chat,{text:`${toSC('error')}: ${toSC(e.message||'failed')}`},{quoted:m}) }
}
}
