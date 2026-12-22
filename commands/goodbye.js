import fs from 'fs';
import path from 'path';
import { getWelcomeImage, forwardedContext } from '../whatsapp/welcome.js';

function toSC(s){
 const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
 return s.toLowerCase().split('').map(c=>mp[c]||c).join('');
}

const DIR='./database';
const FILE_B='goodbye.json';
function ensureDir(){ if(!fs.existsSync(DIR)) fs.mkdirSync(DIR,{recursive:true}); }
function load(file){
 ensureDir();
 let p=path.join(DIR,file);
 if(!fs.existsSync(p)) return {};
 try{ return JSON.parse(fs.readFileSync(p)); }catch{ return {}; }
}
function save(file,data){
 ensureDir();
 fs.writeFileSync(path.join(DIR,file), JSON.stringify(data,null,2));
}


export default{
name:"goodbye",
aliases:["bye","leave"],
execute: async(sock,m,args)=>{
 if(!m.isGroup) return await sock.sendMessage(m.chat,{text:`❌ ${toSC("group only")}`},{quoted:m});
 let meta=await sock.groupMetadata(m.chat);
 let isAdmin=meta.participants.find(p=>p.id===m.sender)?.admin;
 if(!m.isOwner &&!isAdmin) return await sock.sendMessage(m.chat,{text:`⛔ ${toSC("quantum clearance required, only admins are allowed to use this command")}`},{quoted:m});

 let action=(args[0]||'').toLowerCase();
 let db=load(FILE_B);
 if(!db[m.chat]) db[m.chat]={enabled:false};

 if(action==='on' || action==='enable'){
  db[m.chat].enabled=true;
  save(FILE_B,db);
  await sock.sendMessage(m.chat,{react:{text:"✅",key:m.key}});
  return await sock.sendMessage(m.chat,{text:`✅ ${toSC("goodbye enabled")}\n\n> ${toSC("powered by storm cyber md")}`},{quoted:m});
 }
 if(action==='off' || action==='disable'){
  db[m.chat].enabled=false;
  save(FILE_B,db);
  await sock.sendMessage(m.chat,{react:{text:"✅",key:m.key}});
  return await sock.sendMessage(m.chat,{text:`❌ ${toSC("goodbye disabled")}\n\n> ${toSC("powered by storm cyber md")}`},{quoted:m});
 }

 let status=db[m.chat].enabled? 'ON':'OFF';
 return await sock.sendMessage(m.chat,{text:`HEY @${m.sender.split('@')[0]}\n\nGOODBYE IS ${status}\nUSE:.goodbye on / off\n\n> ${toSC("powered by storm cyber md")}`, mentions:[m.sender]});
},

handleGoodbye: async(sock, update) => {
 try {
  const { id, participants, action } = update;

  if (action !== 'remove') return;
  if (!id?.endsWith('@g.us') || !Array.isArray(participants)) return;

  const db = load(FILE_B);
  if (!db[id]?.enabled) return;

  const meta = await sock.groupMetadata(id).catch(() => ({
   subject: 'GROUP',
   participants: []
  }));

  const memCount = meta.participants?.length || 0;

  const messages = [
`GOODBYE @{{NUM}} 👋

YOU HAVE LEFT {{GROUP}}.
THANK YOU FOR BEING PART OF THIS COMMUNITY. EVERY CHAT, EVERY LAUGH AND EVERY MOMENT HELPED MAKE THIS GROUP SPECIAL.

WE WISH YOU HAPPINESS, SUCCESS AND GOOD THINGS IN YOUR NEXT JOURNEY. YOU WILL ALWAYS BE WELCOME BACK.

MEMBERS REMAINING: {{COUNT}}

> POWERED BY STORM CYBER MD`,

`FAREWELL @{{NUM}} ❤️

OUR GROUP HAS ONE LESS MEMBER TODAY.
IT WAS A PLEASURE HAVING YOU HERE. THANK YOU FOR THE TIME YOU SPENT WITH US AND THE MEMORIES YOU LEFT BEHIND.

WHEREVER LIFE TAKES YOU, KEEP GROWING, KEEP SMILING AND NEVER STOP MOVING FORWARD.

TAKE CARE. OUR DOOR IS ALWAYS OPEN IF YOU RETURN.

MEMBERS REMAINING: {{COUNT}}

> POWERED BY STORM CYBER MD`,

`SEE YOU AGAIN @{{NUM}} 🌹

YOU HAVE LEFT {{GROUP}}, BUT THE GOOD MOMENTS WE SHARED WILL STILL BE REMEMBERED.

THANK YOU FOR BEING PART OF OUR COMMUNITY. MAY YOUR NEXT CHAPTER BRING NEW OPPORTUNITIES, PEACE AND SUCCESS.

STAY SAFE. YOU ARE ALWAYS WELCOME HERE.

MEMBERS REMAINING: {{COUNT}}

> POWERED BY STORM CYBER MD`,

`UNTIL NEXT TIME @{{NUM}} 👋

TODAY WE SAY GOODBYE, BUT WE HOPE THIS IS NOT THE LAST TIME WE SEE YOU.

THANK YOU FOR JOINING OUR GROUP, SHARING YOUR TIME AND BEING PART OF THE COMMUNITY. YOUR PRESENCE MADE A DIFFERENCE.

WISHING YOU THE VERY BEST IN EVERYTHING AHEAD.

MEMBERS REMAINING: {{COUNT}}

> POWERED BY STORM CYBER MD`,

`GOOD LUCK ON YOUR JOURNEY @{{NUM}} ✨

WE APPRECIATE THE TIME YOU SPENT WITH US.

MAY YOUR DAYS BE FILLED WITH NEW EXPERIENCES, GREAT OPPORTUNITIES AND WONDERFUL PEOPLE.

THANK YOU FOR BEING ONE OF US. YOU ARE WELCOME BACK ANYTIME.

MEMBERS REMAINING: {{COUNT}}

> POWERED BY STORM CYBER MD`,

`A BIG FAREWELL @{{NUM}} 💫

THANK YOU FOR EVERY CONTRIBUTION, CONVERSATION AND MOMENT YOU SHARED HERE.

WE HOPE YOU KEEP ACHIEVING GREAT THINGS. STAY STRONG, STAY SAFE AND KEEP MAKING YOUR DREAMS REAL.

OUR COMMUNITY WISHES YOU THE BEST.

MEMBERS REMAINING: {{COUNT}}

> POWERED BY STORM CYBER MD`,

`TAKE CARE @{{NUM}} 🤍

YOU HAVE MOVED ON FROM {{GROUP}}.
WE APPRECIATE THE TIME YOU SPENT WITH US AND HOPE YOU ENJOYED BEING PART OF THIS COMMUNITY.

MAY THE ROAD AHEAD BRING YOU SUCCESS, GOOD FRIENDSHIPS AND MANY REASONS TO SMILE.

YOU WILL ALWAYS BE WELCOME BACK.

MEMBERS REMAINING: {{COUNT}}

> POWERED BY STORM CYBER MD`,

`UNTIL WE MEET AGAIN @{{NUM}} 🌟

THANK YOU FOR BEING PART OF OUR GROUP.
EVERY MEMBER ADDS SOMETHING DIFFERENT TO A COMMUNITY, AND WE APPRECIATE THE TIME YOU SHARED WITH US.

KEEP LEARNING, KEEP GROWING AND KEEP AIMING HIGH. WE WISH YOU NOTHING BUT THE BEST.

OUR GROUP WILL BE HERE IF YOU RETURN.

MEMBERS REMAINING: {{COUNT}}

> POWERED BY STORM CYBER MD`
  ];

  for (const user of participants) {
   const userJid = typeof user === 'string'
    ? user
    : user?.id || user?.jid || user?.phoneNumber;

   if (typeof userJid !== 'string' || !userJid.includes('@')) continue;

   const num = userJid.split('@')[0];
   const chosen = messages[Math.floor(Math.random() * messages.length)];

   const rawCaption = chosen
    .replaceAll('{{NUM}}', num)
    .replaceAll('{{GROUP}}', meta.subject || 'OUR GROUP')
    .replaceAll('{{COUNT}}', String(memCount));

   const caption = toSC(rawCaption);
   const contextInfo = {
    ...forwardedContext(),
    mentionedJid: [userJid]
   };

   const image = await getWelcomeImage(sock, userJid).catch(() => null);

   if (image) {
    await sock.sendMessage(id, {
     image,
     caption,
     mentions: [userJid],
     contextInfo
    });
   } else {
    await sock.sendMessage(id, {
     text: caption,
     mentions: [userJid],
     contextInfo
    });
   }
  }
 } catch (e) {
  console.log('goodbye error:', e.message);
 }
}
}
