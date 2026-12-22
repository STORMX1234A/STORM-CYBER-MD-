'use strict'
function toSC(s){
const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('');
}
// Baileys returns name/desc as {id, text, update_time} - unwrap .text
const txt = (v)=>{ if(!v) return ''; if(typeof v==='object') return v.text||v.name||''; return String(v); };
const fmtDate = (t)=>{ const n=Number(t); if(!n) return ''; const d=new Date(n<1e12?n*1000:n); return isNaN(d)?'':d.toISOString().slice(0,10); };

export default{
name:"channelinfo",
aliases:["cinfo","chinfo","newsletterinfo"],
execute: async(sock,m,args)=>{
 try{
  const isSudo = m.isSudo || m.isOwner || global.owner?.some(o=>m.sender.includes(o));
  const isBotItself = m.sender.includes(sock.user.id.split(':')[0]);
  if(!isSudo &&!isBotItself){
   return await sock.sendMessage(m.chat,{text:`${toSC("quantum clearance required, owner only")}`},{quoted:m});
  }
  if(!args[0]){
   return await sock.sendMessage(m.chat,{text:`${toSC("usage")}: .channelinfo ${toSC("channel link or id")}`},{quoted:m});
  }
  await sock.sendMessage(m.chat,{react:{text:"🔍",key:m.key}}).catch(()=>{});

  let id = args[0].split('/').pop().split('?')[0];
  let meta;
  try{ meta = await sock.newsletterMetadata("jid", id).catch(async()=> await sock.newsletterMetadata("invite", id)); }
  catch{ meta = await sock.newsletterMetadata("invite", id); }
  if(!meta){
   return await sock.sendMessage(m.chat,{text:`${toSC("failed to fetch channel")}`},{quoted:m});
  }

  const tm = meta.thread_metadata || {};
  const name = txt(tm.name) || '-';
  const desc = txt(tm.description) || '-';
  const subs = tm.subscribers_count ?? '-';
  const state = tm.state?.type || meta.state?.type || toSC('active');
  const verified = String(tm.verification||'').toUpperCase().includes('VERIFIED') && !String(tm.verification||'').toUpperCase().includes('UNVERIFIED') ? toSC('yes') : toSC('no');
  const created = fmtDate(tm.creation_time);
  const invite = tm.invite ? `https://whatsapp.com/channel/${tm.invite}` : '-';
  const handle = tm.handle ? `@${tm.handle}` : '-';

  // WhatsApp does NOT expose owner/admins in newsletterMetadata (see cdebug KEYS)
  const notExposed = toSC('not exposed by whatsapp');

  let out = `${toSC("channel info")}\n\n`+
  `${toSC("name")}: ${name}\n\n`+
  `${toSC("id")}: ${meta.id||id}\n\n`+
  `${toSC("followers")}: ${subs}\n\n`+
  `${toSC("state")}: ${state}\n\n`+
  `${toSC("verified")}: ${verified}\n\n`+
  `${toSC("owner")}: ${notExposed}\n\n`+
  `${toSC("admins")}: ${notExposed}\n\n`+
  `${toSC("handle")}: ${handle}\n\n`+
  `${toSC("created")}: ${created||'-'}\n\n`+
  `${toSC("invite")}: ${invite}\n\n`+
  `${toSC("desc")}: ${desc.slice(0,300)}`;

  await sock.sendMessage(m.chat,{text:out},{quoted:m});
  await sock.sendMessage(m.chat,{react:{text:"✅",key:m.key}}).catch(()=>{});
 }catch(e){
  await sock.sendMessage(m.chat,{text:`${toSC("error")}: ${String(e.message||'').slice(0,100)}`},{quoted:m});
 }
}
}
