import fs from 'fs';
import path from 'path';
import { translateText  } from '../lib/translate.js';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


export default{
name:"self",
aliases:["selfmode","inbox","inboxmode","privateonly","onlyme"],
execute: async(sock,m)=>{
 const toSC = (s)=>{ const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}; return s.toLowerCase().split('').map(c=>mp[c]||c).join('') };
 try{
   let botNum=sock.user?.id?.split(":")[0]||"";
   let botId = m.botNumber || botNum.split("@")[0] || botNum;
   let t=async(txt)=>await translateText(txt,botNum);

   // OWNER ONLY - no sudo/admin
   if(m.sender.split("@")[0]!==botNum.split("@")[0] && m.sender!==sock.user.id){
     await sock.sendMessage(m.chat,{react:{text:"❌",key:m.key}});
     return await sock.sendMessage(m.chat,{text: await t(`**${toSC("owner only command")}**\n\n> ${toSC("powered by storm")} 𝐗`)},{quoted:m});
   }

   // Save SELF mode in the same database folder as PUBLIC and PRIVATE.
   botId = String(botId).replace(/[^0-9]/g, "");
   const databaseDir = path.join(process.cwd(), "database");
   const modePath = path.join(databaseDir, `mode_${botId}.json`);
   fs.mkdirSync(databaseDir, { recursive: true });
   fs.writeFileSync(modePath, JSON.stringify({ mode: "self" }, null, 2));

   await sock.sendMessage(m.chat,{react:{text:"👁️",key:m.key}});
   return await sock.sendMessage(m.chat,{text: await t(`**╭─❍ ${toSC("mode changed")} ❍─**\n**│**\n**│ 👁️ ${toSC("bot locked for you only")}**\n**│ 🚫 ${toSC("bot will not respond to any command")}**\n**│ 🔐 ${toSC("self mode activated")}**\n**│**\n**╰────────────────**\n\n> ${toSC("powered by storm")} 𝐗`)},{quoted:m});

 }catch(e){
   let botNum=sock.user?.id?.split(":")[0]||"";
   await sock.sendMessage(m.chat,{text:await translateText(`Error: ${e.message}`,botNum)},{quoted:m})
 }
}
}
