'use strict'
import fs from 'fs';
import axios from 'axios';
import { exec } from 'child_process';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
const run = (cmd) => new Promise((res) => exec(cmd, { maxBuffer: 1024*1024*50, timeout: 60000 }, (e, stdout, stderr) => res({ ok: !e, out: stdout, err: stderr || '' })));
const file = './data/search2.json';
const load = () => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
const save = (d) => { if(!fs.existsSync('./data')) fs.mkdirSync('./data',{recursive:true}); fs.writeFileSync(file, JSON.stringify(d)); };
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };

export default {
  name: "search2",
  aliases: ["find2", "s2", "ytsearch2"],
  execute: async (sock, m, args) => {
    const chat = m.chat;
    const query = args.join(' ').trim();
    if(!query) return await sock.sendMessage(chat, { text: `> ${toSC("usage")}: .search2 <song / video name>\n> ${toSC("example")}: .search2 fefe bussing chameleon` }, { quoted: m });
    try { await sock.sendMessage(chat, { react: { text: "🔍", key: m.key } }); } catch{}
    await sock.sendMessage(chat, { text: `> ${toSC("searching")} : ${query}\n> ${toSC("checking")} youtube + tiktok + web...\n> ${toSC("please wait")}...` }, { quoted: m });

    let list = [];
    const q = encodeURIComponent(query);

    // TRY 1: yt-dlp ytsearch
    if(!list.length){
      try{
        const r = await run(`yt-dlp --flat-playlist -J "ytsearch10:${query.replace(/"/g,'')}"`);
        const entries = JSON.parse(r.out)?.entries || [];
        list = entries.slice(0,10).map(e => ({ title: e.title||'Unknown', author: e.uploader||e.channel||'Unknown', url: e.url?.startsWith('http') ? e.url : `https://www.youtube.com/watch?v=${e.id}`, id: e.id, src: 'youtube' }));
        console.log('[search2] yt-dlp:', list.length);
      }catch(e){ console.log('[search2] yt-dlp fail', e.message); }
    }

    // TRY 2: Invidious API (YouTube mirror, no block)
    if(!list.length){
      const mirrors = ['https://vid.puffyan.us','https://invidious.privacyredirect.com','https://inv.nadeko.net','https://iv.datura.network'];
      for(const base of mirrors){
        try{
          const r = await axios.get(`${base}/api/v1/search?q=${q}&type=video`, { headers: UA, timeout: 15000 });
          if(Array.isArray(r.data) && r.data.length){
            list = r.data.slice(0,10).map(v => ({ title: v.title, author: v.author, url: `https://www.youtube.com/watch?v=${v.videoId}`, id: v.videoId, src: 'youtube' }));
            console.log('[search2] invidious:', base, list.length); break;
          }
        }catch(e){ console.log('[search2] invidious fail', base, e.message); }
      }
    }

    // TRY 3: Piped API (YouTube mirror 2)
    if(!list.length){
      try{
        const r = await axios.get(`https://piped.video/api/search?q=${q}&filter=videos`, { headers: UA, timeout: 15000 });
        const items = r.data?.items || r.data || [];
        if(items.length) list = items.slice(0,10).map(v => ({ title: v.title, author: v.uploaderName || v.uploader, url: `https://www.youtube.com/watch?v=${v.url?.split('v=')[1] || v.id}`, id: v.id, src: 'youtube' }));
        console.log('[search2] piped:', list.length);
      }catch(e){ console.log('[search2] piped fail', e.message); }
    }

    // TRY 4: TikTok search - tikwm feed search
    if(!list.length){
      try{
        const r = await axios.get(`https://www.tikwm.com/api/feed/search?keywords=${q}&count=10`, { headers: UA, timeout: 15000 });
        const items = r.data?.data?.videos || r.data?.data || [];
        if(items.length) list = items.slice(0,10).map(v => ({ title: v.title || v.desc || 'TikTok Video', author: v.author?.nickname || v.author?.unique_id || 'TikTok', url: v.play ? `https://www.tiktok.com/@${v.author?.unique_id}/video/${v.id}` : '', id: v.id, src: 'tiktok', direct: v.play || v.wmplay }));
        console.log('[search2] tiktok:', list.length);
      }catch(e){ console.log('[search2] tiktok fail', e.message); }
    }

    // TRY 5: DavidCyril YouTube search API
    if(!list.length){
      try{
        const r = await axios.get(`https://api.davidcyriltech.my.id/search/youtube?query=${q}`, { headers: UA, timeout: 15000 });
        const items = r.data?.result || r.data?.results || r.data?.data || [];
        if(items.length) list = items.slice(0,10).map(v => ({ title: v.title, author: v.author || v.channel || 'Unknown', url: v.url || `https://www.youtube.com/watch?v=${v.videoId || v.id}`, id: v.videoId || v.id, src: 'youtube' }));
        console.log('[search2] davidcyril:', list.length);
      }catch(e){ console.log('[search2] davidcyril fail', e.message); }
    }

    // filter empty urls, dedupe
    list = list.filter(x => x.url).filter((v,i,a) => a.findIndex(t => t.url === v.url) === i).slice(0,10);

    if(!list.length){
      return await sock.sendMessage(chat, { text: `> ${toSC("no results")} ${toSC("for")} : ${query}\n> ${toSC("try shorter name")} - .search2 fefe bussing\n> ${toSC("powered by storm x")}` }, { quoted: m });
    }

    const key = chat + '_' + (m.sender || m.key?.participant || '');
    const d = load(); d[key] = list; save(d);

    let txt = `> 🔍 ${toSC("search results")} : ${query}\n`;
    list.forEach((it, i) => {
      txt += `> ${i+1} -- ${it.title.slice(0,70)}\n> ${toSC("by")} : ${String(it.author).slice(0,30)} | ${it.src}\n`;
    });
    txt += `> ${toSC("reply with any number to start downloading")}\n> ${toSC("example")} : reply 2\n> ${toSC("powered by storm x")}`;
    await sock.sendMessage(chat, { text: txt }, { quoted: m });
  }
};
