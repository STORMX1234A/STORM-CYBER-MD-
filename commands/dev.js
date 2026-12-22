'use strict'
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}

async function getOwnerNumber(){
  try{
    const g = global.owner;
    if(Array.isArray(g) && g.length) return String(g[0]).replace(/\D/g,'');
    if(typeof g === 'string' && g) return g.replace(/\D/g,'');
  }catch(e){}
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.join(here,'../../owner.js'),
    path.join(here,'../owner.js'),
    path.join(here,'owner.js'),
    path.join(process.cwd(),'owner.js'),
    path.join(process.cwd(),'config/owner.js'),
    path.join(process.cwd(),'src/owner.js'),
  ];
  for(const p of candidates){
    try{
      const txt = await fs.readFile(p,'utf8');
      const nums = [...txt.matchAll(/\+?(\d{9,15})/g)].map(x=>x[1]).filter(n=>n.length>=9);
      if(nums.length) return nums[0];
    }catch(e){}
  }
  return '';
}

export default {
  name: "dev",
  description: "dev",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    try {
      const ownerNum = await getOwnerNumber();
      const contact = ownerNum ? `wa.me/${ownerNum}` : toSC('not set');
      const txt =
`⚡ ${toSC('dev')}\n` +
`${toSC('storm x')}\n` +
`${contact}`;
      await sock.sendMessage(chatId, { text: txt }, { quoted: m });
    } catch(e) {
      await sock.sendMessage(chatId, { text: `⚡ ${toSC('dev')}` }, { quoted: m });
    }
  }
};
