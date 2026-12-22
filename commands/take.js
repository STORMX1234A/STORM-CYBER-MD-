'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function baseNum(jid){ return String(jid||'').split('@')[0].split(':')[0].replace(/[^0-9]/g,''); }
function allIdsOf(p){ return [p?.id, p?.jid, p?.lid, p?.phoneNumber].filter(Boolean).map(x=>String(x)); }
function variants(p){
  const nums = new Set(allIdsOf(p).map(baseNum));
  const out = [];
  for(const n of nums){ if(n) out.push(`${n}@s.whatsapp.net`, `${n}@lid`, `${n}@c.us`); }
  allIdsOf(p).forEach(x=>out.push(String(x)));
  return [...new Set(out)];
}
const sleep = (ms) => new Promise(r=>setTimeout(r, ms));
export default {
  name: "take",
  description: "Take over - shows if bot is not admin",
  aliases: ["takeover", "takeadmin", "claim"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      if(!chatId.endsWith('@g.us')) return await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}\n${footer}` }, { quoted: m });
      await react('👑');
      const senderCandidates = new Set([m.sender, m.key?.participant, m.key?.participantAlt, m.participant, m.senderAlt].filter(Boolean).map(x=>String(x)));
      const senderNums = new Set([...senderCandidates].map(baseNum).filter(Boolean));
      const isMe = (p) => { const ids=allIdsOf(p); return ids.some(id=>senderCandidates.has(id)) || ids.some(id=>senderNums.has(baseNum(id)) && baseNum(id)); };
      const botJid = sock.user?.id || "";
      const botCandidates = new Set([botJid, sock.user?.lid].filter(Boolean));
      const botNums = new Set([...botCandidates].map(baseNum).filter(Boolean));
      const isBot = (p) => { const ids=allIdsOf(p); return ids.some(id=>botCandidates.has(id)) || ids.some(id=>botNums.has(baseNum(id)) && baseNum(id)); };
      let meta = await sock.groupMetadata(chatId);
      // CHECK BOT ADMIN FIRST - if bot is not admin, STOP, show it, don't fake tries
      const botEntry = meta.participants.find(p=>isBot(p));
      const botIsAdmin = !!botEntry?.admin;
      if(!botIsAdmin){
        await react('❌');
        console.log('[take] BOT NOT ADMIN | bot:', botJid, '| botEntry:', botEntry);
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}\n\n🤖 ${toSC("bot not admin")}\n\n${footer}`, mentions: [] }, { quoted: m });
      }
      const creator = meta.participants.find(p=>p.admin==='superadmin');
      const myEntry = meta.participants.find(p=>isMe(p));
      const myRealId = myEntry?.id || [...senderCandidates][0];
      await react('🔍');
      try { await sock.groupParticipantsUpdate(chatId, [myRealId], 'promote'); } catch(e){ console.log('[take] promote you failed:', e.message); }
      await sleep(800);
      // Demote all others
      await react('⚡');
      let lastErr = '';
      for(let round=1; round<=3; round++){
        meta = await sock.groupMetadata(chatId);
        const left = meta.participants.filter(p=>p.admin && !isMe(p) && !isBot(p));
        if(!left.length) break;
        for(const p of left){
          for(const id of variants(p)){
            try { await sock.groupParticipantsUpdate(chatId, [id], 'demote'); break; } catch(e){ lastErr = e.message || String(e); console.log('[take] demote failed', id, lastErr); }
          }
          await sleep(400);
        }
        await sleep(1000);
      }
      // Force kick NEZHA superadmin
      await react('👊');
      for(let round=1; round<=10; round++){
        meta = await sock.groupMetadata(chatId);
        const superadmin = meta.participants.find(p=>p.admin==='superadmin');
        if(!superadmin || isMe(superadmin) || isBot(superadmin)) break;
        for(const id of variants(superadmin)){
          try { await sock.groupParticipantsUpdate(chatId, [id], 'remove'); break; } catch(e){ lastErr = e.message || String(e); console.log('[take] remove failed', id, lastErr); }
          await sleep(300);
        }
        await sleep(800);
        meta = await sock.groupMetadata(chatId);
        if(!meta.participants.find(p=>p.admin==='superadmin' && !isMe(p) && !isBot(p))) break;
        for(const id of variants(superadmin)){
          try { await sock.groupParticipantsUpdate(chatId, [id], 'demote'); await sleep(500); await sock.groupParticipantsUpdate(chatId, [id], 'remove'); break; } catch(e){ lastErr = e.message || String(e); console.log('[take] demote+remove failed', id, lastErr); }
        }
        await sleep(800);
        meta = await sock.groupMetadata(chatId);
        if(!meta.participants.find(p=>p.admin==='superadmin' && !isMe(p) && !isBot(p))) break;
        try { await sock.groupParticipantsUpdate(chatId, variants(superadmin), 'remove'); } catch(e){ lastErr = e.message || String(e); console.log('[take] bulk remove failed', lastErr); }
        await sleep(1200);
      }
      // Lock + mute + revoke + only admins add + desc
      await react('🔒');
      try { await sock.groupSettingUpdate(chatId, 'announcement'); } catch(e){ lastErr = e.message; }
      try { await sock.groupSettingUpdate(chatId, 'locked'); } catch(e){ lastErr = e.message; }
      try { if(sock.groupMemberAddMode) await sock.groupMemberAddMode(chatId, 'admin_add'); } catch(e){}
      try { await sock.groupRevokeInvite(chatId); } catch(e){ console.log('[take] revoke failed:', e.message); }
      try { await sock.groupUpdateDescription(chatId, `👑 ${toSC("taken")} 👑\n${toSC("powered by storm x")}`); } catch(e){}
      await sleep(800);
      // Verify - SHORT
      meta = await sock.groupMetadata(chatId);
      const botNow = meta.participants.find(p=>isBot(p));
      const stillSuper = meta.participants.find(p=>p.admin==='superadmin' && !isMe(p) && !isBot(p));
      const stillAdmin = meta.participants.filter(p=>p.admin && !isMe(p) && !isBot(p));
      if(!stillAdmin.length && !stillSuper){
        await react('✅');
        await sock.sendMessage(chatId, { text: `✅ ${toSC("taken")}\n${footer}` }, { quoted: m });
      } else {
        await react('❌');
        const who = stillSuper ? stillSuper.id : stillAdmin[0]?.id;
        // Show bot admin status + last error so we SEE why it failed
        await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}\n\n👑 ${toSC("superadmin")}: @${baseNum(who)}\n🤖 ${toSC("bot admin")}: ${botNow?.admin ? toSC("yes") : toSC("no")}\n⚠️ ${toSC("error")}: ${lastErr ? lastErr.slice(0,120) : toSC("whatsapp blocked")}\n\n${footer}`, mentions: [who] }, { quoted: m });
      }
    } catch(e){
      console.log('[take]', e);
      try { await sock.sendMessage(chatId, { react: { text: '❌', key: m.key } }); } catch(_){}
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}\n\n⚠️ ${String(e.message||e).slice(0,120)}\n\n${footer}` }, { quoted: m });
    }
  }
};
