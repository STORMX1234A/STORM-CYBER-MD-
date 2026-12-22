import { translateText  } from '../lib/translate.js';
import config from '../config.js';

export default{
name:"tagadmin",
aliases:["tagadmins","admintag"],
execute: async(sock,m)=>{
 const toSC = (s)=>{ const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}; return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('') };
 try{
   let botNum=sock.user?.id?.split(":")[0]||"";
   let t=async(txt)=>await translateText(txt,botNum);

   if(!m.chat.endsWith("@g.us")){
     return await sock.sendMessage(m.chat,{text: await t(`${toSC("group only command")}`)},{quoted:m});
   }

   let sender=m.sender.split("@")[0];
   let botId=botNum.split("@")[0];
   let isOwner=sender===botId;
   let isSudo=config.SUDO?config.SUDO.includes(sender):false;

   let metadata=await sock.groupMetadata(m.chat);
   let participants=metadata.participants;
   let senderParticipant=participants.find(p=>p.id===m.sender);
   let isSenderAdmin=senderParticipant?.admin!==null && senderParticipant?.admin!==undefined;

   if(!isSenderAdmin &&!isOwner &&!isSudo &&!m.isSubBot){
     await sock.sendMessage(m.chat,{react:{text:"❌",key:m.key}});
     return await sock.sendMessage(m.chat,{text: await t(`${toSC("admin only")}\n${toSC("only group admins, bot owner or sudo can use this")}`)},{quoted:m});
   }

   let admins=participants.filter(p=>p.admin!==null).map(p=>p.id);
   if(admins.length===0) return await sock.sendMessage(m.chat,{text: await t(`${toSC("no admins found")}`)},{quoted:m});

   let customText=m.text?m.text.replace(/^.tagadmin\s*/i,"").trim():"";
   if(!customText) customText=`${toSC("attention all admins")}`;

   let text=`${toSC("tagging admins")}\n\n${customText}\n\n`;
   admins.forEach((jid,i)=>{
     text+=`${i+1}. @${jid.split("@")[0]}\n`;
   });
   text+=`\n${toSC("total")}: ${admins.length}`;

   await sock.sendMessage(m.chat,{text: await t(text), mentions:admins},{quoted:m});
   await sock.sendMessage(m.chat,{react:{text:"👑",key:m.key}});

 }catch(e){
   let botNum=sock.user?.id?.split(":")[0]||"";
   await sock.sendMessage(m.chat,{text:await translateText(`Error: ${e.message}`,botNum)},{quoted:m})
 }
}
}
