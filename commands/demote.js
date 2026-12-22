function toSC(s){
 const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
 return s.toLowerCase().split('').map(c=>mp[c]||c).join('');
}

export default{
name:"demote",
aliases:["unadmin"],
execute: async(sock,m,args)=>{
 if(!m.isGroup) return await sock.sendMessage(m.chat,{text:`❌ ${toSC("group only")}`},{quoted:m});
 let meta=await sock.groupMetadata(m.chat);
 let isAdmin = m.isSenderAdmin;
 if(!m.isOwner &&!isAdmin) return await sock.sendMessage(m.chat,{text:`⛔ ${toSC("quantum clearance required, only admins are allowed to use this command")}`},{quoted:m});

 await sock.sendMessage(m.chat,{react:{text:"👇",key:m.key}});

 let botJid=sock.user.id.split(':')[0]+'@s.whatsapp.net';

 let target=null;
 if(m.quoted) target=m.quoted.sender;
 else if(m.mentionedJid && m.mentionedJid[0]) target=m.mentionedJid[0];
 else if(args[0]){
  let num=args[0].replace(/[^0-9]/g,'');
  if(num) target=num+'@s.whatsapp.net';
 }

 if(!target) return await sock.sendMessage(m.chat,{text:`${toSC("usage")}:\n.demote @user\n${toSC("or reply")}`},{quoted:m});

 let isTargetAdmin=meta.participants.find(p=>p.id===target)?.admin;
 if(!isTargetAdmin) return await sock.sendMessage(m.chat,{text:`❌ @${target.split('@')[0]} ${toSC("is not admin")}`, mentions:[target]},{quoted:m});

 try{
  await sock.groupParticipantsUpdate(m.chat,[target],"demote");
  await sock.sendMessage(m.chat,{text:`@${target.split('@')[0]} ${toSC("is nolonger an admin")}\n${toSC("among the local members now")}\n\n> ${toSC("powered by storm x")}`, mentions:[target]});
 }catch(e){
  await sock.sendMessage(m.chat,{text:`❌ ${e.message}`},{quoted:m});
 }
}
}
