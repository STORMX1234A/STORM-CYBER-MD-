import { exec } from 'child_process'
const run = (cmd) => new Promise((res) => exec(cmd, { maxBuffer: 1024*1024*500, timeout: 120000 }, (e, stdout, stderr) => res({ ok: !e, out: stdout, err: stderr || '' })))
function toSmallCaps(t){ const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}; return t.toLowerCase().split('').map(c=>m[c]||c).join('') }
export default {
name:"youtube", alias:["ʏᴏᴜᴛᴜʙᴇ"],
execute: async(sock, m, args)=>{
 try{
  if(!m.isOwner &&!m.isCreator &&!m.key.fromMe){ return sock.sendMessage(m.chat,{text:`${toSmallCaps("only subbot owner")}`},{quoted:m}) }
  let query = args.join(" ")
  if(!query) return sock.sendMessage(m.chat,{text:`${toSmallCaps("usage:.youtube alan walker faded")}`},{quoted:m})
  await sock.sendMessage(m.chat,{text:`${toSmallCaps("searching youtube for")} ${query}...`},{quoted:m})
  const sr = await run(`yt-dlp --flat-playlist -J "ytsearch5:${query.replace(/"/g,'')}"`)
  let videos=[]; try{ const j=JSON.parse(sr.out); videos=(j.entries||[]).map(e=>({title:e.title,author:{name:e.uploader||''},timestamp:e.duration?`${Math.floor(e.duration/60)}:${String(Math.floor(e.duration%60)).padStart(2,'0')}`:'',views:e.view_count||0,ago:'',url:e.url||e.webpage_url,thumbnail:e.thumbnails?.[e.thumbnails.length-1]?.url})) }catch{}
  if(!videos.length) return sock.sendMessage(m.chat,{text:`${toSmallCaps("no results")}`},{quoted:m})
  for(let v of videos){
    let caption = `◈ ${v.title}\n${toSmallCaps("channel:")} ${v.author.name}\n${toSmallCaps("duration:")} ${v.timestamp} | ${toSmallCaps("views:")} ${v.views.toLocaleString()}\n${toSmallCaps("ago:")} ${v.ago}\n🔗 ${v.url}\n\n> sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ`
    await sock.sendMessage(m.chat,{ image:{url:v.thumbnail}, caption:caption },{quoted:m})
  }
 }catch(e){console.log(e)}
}
}
