function toSmallCaps(t){
 const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
 return t.toLowerCase().split('').map(c=>m[c]||c).join('')
}

export default {
name:"sniffer",
alias:["sniff","packetsim"],
execute: async(sock, m, args)=>{
 try{
  if(!m.isOwner &&!m.isSubBotOwner){
   await sock.sendMessage(m.chat,{react:{text:"🚫",key:m.key}}).catch(()=>{})
   return sock.sendMessage(m.chat,{
    text:`╭━━━〘 🔐 〙━━━╮
┃ ${toSmallCaps("quantum clearance required")}
┃ ${toSmallCaps("owner only")}
╰━━━━━━━━━━━━╯`
   },{quoted:m})
  }

  await sock.sendMessage(m.chat,{react:{text:"📡",key:m.key}}).catch(()=>{})

  let packets = Math.floor(Math.random() * 900) + 100;
  let iface = "wlan0";

  await new Promise(r=>setTimeout(r,800))
  await sock.sendMessage(m.chat,{
   text:`${toSmallCaps("starting sniff [sim]")}...\n${toSmallCaps(packets + " packets real")}`
  },{quoted:m})

  await new Promise(r=>setTimeout(r,1200))

  let txt=`
╭══〘 📡 𝐒𝐍𝐈𝐅𝐅𝐄𝐑 𝐒𝐈𝐌 〙══⊷❍
┃ ${toSmallCaps("interface: " + iface + " [sim]")}
┃ ${toSmallCaps("packets: " + packets + " real - sim only")}
┃ ${toSmallCaps("filter: unblocked")}
┃ ${toSmallCaps("status: simulation complete")}
┃
┃ ${toSmallCaps(" sniffing - ui only")}
╰═══════════════════⊷❍
> ${toSmallCaps("STORM CYBER MD")}
`

  await sock.sendMessage(m.chat,{text:txt.trim()},{quoted:m})
  await sock.sendMessage(m.chat,{react:{text:"☠️",key:m.key}}).catch(()=>{})
 }catch(e){console.log(e)}
}
};
