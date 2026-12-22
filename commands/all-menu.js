'use strict'
import fs from 'fs'
import path from 'path'
import os from 'os'
let cachedImg=null,cachedImgTime=0,isLoadingImg=false,menuQueue=[],processingQueue=false
const userCooldown=new Map()
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
function getLocalImage(){const t=['./assets/menuthumb.jpg','./assets/menu.jpg','./assets/menuthumb.png','./assets/menu.png'];for(const p of t){try{if(fs.existsSync(p)){const s=fs.statSync(p);if(s.size>0&&s.size<800*1024)return fs.readFileSync(p)}}catch{}}return null}
async function preloadImage(){if(cachedImg)return cachedImg;if(isLoadingImg)return cachedImg;isLoadingImg=true;try{const l=getLocalImage();if(l){cachedImg=l;cachedImgTime=Date.now();isLoadingImg=false;return cachedImg}const c=new AbortController();const tt=setTimeout(()=>c.abort(),4000);const r=await fetch("https://files.catbox.moe/pznw3z.jpg",{signal:c.signal});clearTimeout(tt);if(r.ok){const b=Buffer.from(await r.arrayBuffer());if(b.length>0&&b.length<800*1024){cachedImg=b;cachedImgTime=Date.now()}}}catch{}isLoadingImg=false;return cachedImg}
preloadImage()
async function getMenuImage(){if(cachedImg&&(Date.now()-cachedImgTime)<3600000)return cachedImg;return await preloadImage()}
function getRealPrefix(ctx,m){if(ctx?.prefix)return ctx.prefix;if(m?.prefix)return m.prefix;try{const b=m?.message?.conversation||m?.message?.extendedTextMessage?.text||"";if(b){const mt=b.trim().match(/^(.)(menu|help|list)/i);if(mt)return mt[1]}}catch{}return global.prefix||global.botPrefix||"."}
function getRealMode(n){try{const f=[path.resolve(process.cwd(),"database",`mode_${n}.json`),path.resolve(process.cwd(),"database","settings.json")];for(const ff of f){if(fs.existsSync(ff)){const j=JSON.parse(fs.readFileSync(ff,"utf8"));const mm=j.mode||j.data?.mode||j.botMode;if(mm&&["public","private","self"].includes(String(mm).toLowerCase()))return String(mm).toUpperCase()}}}catch{}return global.botMode||global.mode||"PUBLIC"}
export default{name:"all-menu",alias:["all-menu","all","amenu"],execute:async(sock,m,ctx)=>{
const chatId=m.chat||m.key?.remoteJid||m.from;const senderId=m.sender||m.key?.participant||chatId;const incoming=ctx?.msg||m;const quotedMsg=incoming?.key?incoming:(m.key?m:undefined);const jid="120363414065055650@newsletter";
const now=Date.now();const last=userCooldown.get(senderId)||0;if(now-last<2000)return;userCooldown.set(senderId,now);setTimeout(()=>userCooldown.delete(senderId),5000);
return new Promise((resolve)=>{menuQueue.push(async()=>{try{await runMenu()}catch{}finally{resolve()}});processQueue()});
async function processQueue(){if(processingQueue)return;processingQueue=true;while(menuQueue.length>0){const job=menuQueue.shift();try{await job()}catch{};await sleep(150)}processingQueue=false}
async function runMenu(){try{
let botNum=(sock.user?.id?.split(":")[0]?.split("@")[0]||"").replace(/[^0-9]/g,"");let prefix=getRealPrefix(ctx,m);let pushuser="";let mode=getRealMode(botNum);let modeDisplay=mode==="PUBLIC"?"🌎 Public":mode==="PRIVATE"?"🔒 Private":mode==="SELF"?"👤 Self":mode;let ramUsed=(process.memoryUsage().heapUsed/1024/1024).toFixed(2);let ramTotal=(os.totalmem()/1024/1024/1024).toFixed(0);let d=new Date();let dateStr=`${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`;let dayName=d.toLocaleDateString('en-US',{weekday:'long'});let up=process.uptime();let days=Math.floor(up/86400),hrs=Math.floor((up%86400)/3600),mins=Math.floor((up%3600)/60),secs=Math.floor(up%60);
let menu=`> ╭══〘 *sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ* 〙 ══⊷❍
> ┃✯╭──────────────
> ┃✯│➣ *ᴏᴡɴᴇʀ:* *sᴛᴏʀᴍ x*
> ┃✯│➣ *ᴍᴏᴅᴇ:* ${modeDisplay}
> ┃✯│➣ *ʀᴀᴍ:* ${ramUsed} ᴍʙ ᴏғ ${ramTotal} ɢʙ
> ┃✯│➣ *ᴄᴏᴍᴍᴀɴᴅs:* 700+
> ┃✯│➣ *ᴠᴇʀsɪᴏɴ:* 3.0.0
> ┃✯│➣ *ᴅᴀᴛᴇ:* ${dateStr}
> ┃✯│➣ *ᴜᴘᴛɪᴍᴇ:* ${days}d ${hrs}h ${mins}m ${secs}s
> ┃✯│➣ *ᴘʀᴇғɪx:* ${prefix}
> ┃✯│➣ *ᴅᴀʏ:* ${dayName}
> ┃✯╰───────────────
> ╰═══════════════════⊷❍

> ╭════〘 *ᴍᴀɪɴ ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`ᴄᴏʀᴇ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ᴀʟʟᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ᴀʟʟᴄᴍᴅs*
> ┃✯│➣ ${prefix} *ᴏᴡɴᴇʀ*
> ┃✯│➣ ${prefix} *ᴘɪɴɢ*
> ┃✯│➣ ${prefix} *ᴘɪɴɢ2*
> ┃✯│➣ ${prefix} *ᴘɪɴɢ3*
> ┃✯│➣ ${prefix} *ᴘɪɴɢ4*
> ┃✯│➣ ${prefix} *sᴛᴏʀᴍ-ᴘɪɴɢ*
> ┃✯│➣ ${prefix} *ᴀʟɪᴠᴇ*
> ┃✯│➣ ${prefix} *ᴀʟɪᴠᴇ2*
> ┃✯│➣ ${prefix} *ᴛᴇsᴛᴀʟɪᴠᴇ*
> ┃✯│➣ ${prefix} *ʀᴜɴᴛɪᴍᴇ*
> ┃✯│➣ ${prefix} *ʀᴜɴᴛɪᴍᴇ2*
> ┃✯│➣ ${prefix} *ᴜᴘᴛɪᴍᴇ*
> ┃✯│➣ ${prefix} *ᴜᴘᴛɪᴍᴇ2*
> ┃✯│➣ ${prefix} *ᴊɪᴅ*
> ┃✯│➣ ${prefix} *ʜᴇʟᴘ*
> ┃✯│➣ ${prefix} *ʙᴏᴛ*
> ┃✯│➣ ${prefix} *ʙᴏᴛɪɴғᴏ*
> ┃✯│➣ ${prefix} *ʙᴏᴛsᴛᴀᴛᴜs*
> ┃✯│➣ ${prefix} *ʙᴏᴛ-ʜᴜʙ*
> ┃✯│➣ ${prefix} *ʙᴏᴛ-ɪɴғᴏ-ʜᴜʙ*
> ┃✯│➣ ${prefix} *sᴜᴘᴘᴏʀᴛ*
> ┃✯│➣ ${prefix} *sᴜᴘᴘᴏʀᴛ2*
> ┃✯│➣ ${prefix} *ғᴇᴇᴅʙᴀᴄᴋ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ᴀɪ ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`ᴀɪ ᴀssɪsᴛᴀɴᴛs\`*
> ┃✯│➣ ${prefix} *ᴀɪ*
> ┃✯│➣ ${prefix} *ᴀɪᴠᴏɪᴄᴇ*
> ┃✯│➣ ${prefix} *ᴄʜᴀᴛʙᴏᴛ*
> ┃✯│➣ ${prefix} *ᴄʜᴀᴛɢᴘᴛ*
> ┃✯│➣ ${prefix} *ᴄʟᴀᴜᴅᴇ*
> ┃✯│➣ ${prefix} *ᴄᴏᴘɪʟᴏᴛ*
> ┃✯│➣ ${prefix} *ɢᴇᴍɪɴɪ*
> ┃✯│➣ ${prefix} *ɢᴘᴛ*
> ┃✯│➣ ${prefix} *ɢᴘᴛ4*
> ┃✯│➣ ${prefix} *ᴍᴇᴛᴀ*
> ┃✯│➣ ${prefix} *sɪᴍɪ*
> ┃✯│➣ ${prefix} *sɪᴍɪ2*
> ┃✯│➣ ${prefix} *sᴛᴏʀᴍᴀɪ*
> ┃✯│➣ ${prefix} *ᴠᴏɪᴄᴇ-ᴀɪ*
> ┃✯│➣ ${prefix} *ᴄʜᴀʀᴀᴄᴛᴇʀ*
> ┃✯│➣ ${prefix} *ʙɪɴɢ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴀɪ ᴍᴏᴅᴇʟs\`*
> ┃✯│➣ ${prefix} *ᴀɪ-ᴘʀᴏ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ɢᴇᴍɪɴɪ-ᴘʀᴏ*
> ┃✯│➣ ${prefix} *ᴍᴇᴛᴀ-ᴀɪ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴀɪ sᴘᴇᴄɪᴀʟs\`*
> ┃✯│➣ ${prefix} *ᴄᴏᴅᴇ-ᴀɪ*
> ┃✯│➣ ${prefix} *ᴅᴀʟʟᴇ*
> ┃✯│➣ ${prefix} *ɪᴍᴀɢɪɴᴇ*
> ┃✯│➣ ${prefix} *ɪᴍᴀɢɪɴᴇ2*
> ┃✯│➣ ${prefix} *ɪᴍᴀɢᴇᴍᴀᴋᴇʀ*
> ┃✯│➣ ${prefix} *ᴍɪᴅᴊᴏᴜʀɴᴇʏ*
> ┃✯│➣ ${prefix} *sᴛᴀʙʟᴇᴅɪғғ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ɢʀᴏᴜᴘ ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`ɢʀᴏᴜᴘ ᴄᴏɴᴛʀᴏʟ\`*
> ┃✯│➣ ${prefix} *ᴀᴅᴅ*
> ┃✯│➣ ${prefix} *ᴄʟᴏsᴇ*
> ┃✯│➣ ${prefix} *ᴏᴘᴇɴ*
> ┃✯│➣ ${prefix} *ᴄʀᴇᴀᴛᴇɢʀᴏᴜᴘ*
> ┃✯│➣ ${prefix} *ᴅᴇᴍᴏᴛᴇ*
> ┃✯│➣ ${prefix} *ᴅᴇᴍᴏᴛᴇ2*
> ┃✯│➣ ${prefix} *ᴅᴇᴍᴏᴛᴇᴀʟʟ*
> ┃✯│➣ ${prefix} *ᴘʀᴏᴍᴏᴛᴇ*
> ┃✯│➣ ${prefix} *ᴘʀᴏᴍᴏᴛᴇ2*
> ┃✯│➣ ${prefix} *ᴘʀᴏᴍᴏᴛᴇᴀʟʟ*
> ┃✯│➣ ${prefix} *ʟɪɴᴋ*
> ┃✯│➣ ${prefix} *ʀᴇᴠᴏᴋᴇ*
> ┃✯│➣ ${prefix} *ɢᴄɪᴅ*
> ┃✯│➣ ${prefix} *ɢᴅᴇsᴄ*
> ┃✯│➣ ${prefix} *ɢᴄ-ɪᴄᴏɴ*
> ┃✯│➣ ${prefix} *sᴇᴛᴘᴘɢʀᴏᴜᴘ*
> ┃✯│➣ ${prefix} *ʟᴇᴀᴠᴇ2*
> ┃✯│➣ ${prefix} *ᴊᴏɪɴ*
> ┃✯│➣ ${prefix} *ᴏᴜᴛ*
> ┃✯│➣ ${prefix} *ғʀᴇᴇᴢᴇɢᴄ*
> ┃✯│➣ ${prefix} *ɴᴜᴋᴇɢᴄ*
> ┃✯│➣ ${prefix} *ᴛᴀᴋᴇɢᴄᴏᴡɴᴇʀ*
> ┃✯│➣ ${prefix} *ᴛʀᴀᴄᴋɢᴄᴏᴡɴᴇʀ*
> ┃✯│➣ ${prefix} *ᴛᴀᴋᴇ-ɢᴄ*
> ┃✯│➣ ${prefix} *ɢʀᴏᴜᴘɪɴғᴏ*
> ┃✯│➣ ${prefix} *ɢʀᴏᴜᴘsᴛᴀᴛs*
> ┃✯│➣ ${prefix} *sᴇᴛʀᴜʟᴇs*
> ┃✯│➣ ${prefix} *ɢᴇᴛʀᴜʟᴇs*
> ┃✯│➣ ${prefix} *ʟɪsᴛᴀᴅᴍɪɴs*
> ┃✯│➣ ${prefix} *ᴀᴅᴍɪɴs*
> ┃✯│➣ ${prefix} *ɪɴᴠɪᴛᴇ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴋɪᴄᴋ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ᴋɪᴄᴋ*
> ┃✯│➣ ${prefix} *ᴋɪᴄᴋᴀʟʟ*
> ┃✯│➣ ${prefix} *ᴋɪᴄᴋᴀᴅᴍɪɴ*
> ┃✯│➣ ${prefix} *ᴋɪᴄᴋɪɴᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *ʀᴇᴍᴏᴠᴇɪɴᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *sᴘᴇᴇᴅᴋɪᴄᴋ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴛᴀɢ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ᴛᴀɢ*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴀᴅᴍɪɴ*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴀʟʟ*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴀʟʟ2*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴀʟʟ3*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴏɴʟɪɴᴇ*
> ┃✯│➣ ${prefix} *ᴛᴀɢɪɴᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴀʟʟᴀᴅᴍɪɴ*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴍᴇᴍʙᴇʀs*
> ┃✯│➣ ${prefix} *ʜɪᴅᴇᴛᴀɢ*
> ┃✯│➣ ${prefix} *ʜɪᴅᴇᴛᴀɢ2*
> ┃✯│➣ ${prefix} *ᴍᴇɴᴛɪᴏɴ*
> ┃✯│┇ │
> ┃✯│→ *\`ɢʀᴏᴜᴘ ɪɴғᴏ\`*
> ┃✯│➣ ${prefix} *ɢʀᴏᴜᴘ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ɢʀᴏᴜᴘs*
> ┃✯│➣ ${prefix} *ɢsᴛᴀᴛᴜs*
> ┃✯│➣ ${prefix} *ʟɪsᴛᴏɴʟɪɴᴇ*
> ┃✯│➣ ${prefix} *ʟɪsᴛɪɴᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *ʟɪsᴛ-ᴜsᴇʀs*
> ┃✯│➣ ${prefix} *ɪɴᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *ᴍᴀʀᴋᴜsᴇʀ*
> ┃✯│➣ ${prefix} *ᴛᴏᴘᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *ᴀᴄᴛɪᴠᴇʟɪsᴛ*
> ┃✯│➣ ${prefix} *ᴛᴏᴘᴍᴇᴍʙᴇʀs*
> ┃✯│➣ ${prefix} *ᴍsɢs*
> ┃✯│➣ ${prefix} *ᴍsɢs2*
> ┃✯│➣ ${prefix} *ᴄʜᴇᴄᴋᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *ᴜsᴇʀ-ɪᴅ*
> ┃✯│➣ ${prefix} *ᴜsᴇʀɪᴅ*
> ┃✯│➣ ${prefix} *ᴜsᴇʀs*
> ┃✯│┇ │
> ┃✯│→ *\`sᴇᴛᴛɪɴɢs\`*
> ┃✯│➣ ${prefix} *sᴇᴛᴡᴇʟᴄᴏᴍᴇ*
> ┃✯│➣ ${prefix} *sᴇᴛɢᴏᴏᴅʙʏᴇ*
> ┃✯│➣ ${prefix} *sᴇᴛᴡᴀʀɴʟɪᴍɪᴛ*
> ┃✯│➣ ${prefix} *ᴡᴇʟᴄᴏᴍᴇ*
> ┃✯│➣ ${prefix} *ɢᴏᴏᴅʙʏᴇ*
> ┃✯│➣ ${prefix} *ʀᴜʟᴇs*
> ┃✯│➣ ${prefix} *sᴇᴛᴅᴇsᴄ*
> ┃✯│➣ ${prefix} *sᴇᴛɢɴᴀᴍᴇ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴀɴᴛɪ sᴇᴛᴛɪɴɢs\`*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪʙᴏᴛ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪʙᴜɢ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴄᴀʟʟ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴅᴇʟᴇᴛᴇ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴅᴇᴍᴏᴛᴇ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪɢʀᴏᴜᴘᴍᴇɴᴛɪᴏɴ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪɢʀᴏᴜᴘsᴛᴀᴛᴜs*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪʟɪɴᴋ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪʟɪɴᴋ2*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪʟɪɴᴋ3*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴘʀᴏᴍᴏᴛᴇ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴡᴏʀᴅ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪғᴀᴋᴇ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪsᴘᴀᴍ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪsᴛɪᴄᴋᴇʀ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴀᴜᴅɪᴏ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴠɪᴇᴡᴏɴᴄᴇ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪsʜᴀʀᴇ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪғʟᴏᴏᴅ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪʙᴀᴅᴡᴏʀᴅ*
> ┃✯│➣ ${prefix} *ɴᴏᴛᴇɴᴜᴋᴇ*
> ┃✯│➣ ${prefix} *sʜɪᴇʟᴅ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴀᴜᴛᴏ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴀᴘᴘʀᴏᴠᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴀᴘᴘʀᴏᴠᴇ2*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴋɪᴄᴋʙᴏᴛ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴍᴜᴛᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴜɴᴍᴜᴛᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏʀᴇᴘʟʏ*
> ┃✯│➣ ${prefix} *ᴀᴄᴄᴇᴘᴛᴀʟʟ*
> ┃✯│➣ ${prefix} *ʀᴇᴊᴇᴄᴛᴀʟʟ*
> ┃✯│➣ ${prefix} *ʀᴇǫᴜᴇsᴛs*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏʟɪᴋᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏʀᴇᴀᴄᴛ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴛʏᴘɪɴɢ*
> ┃✯│➣ ${prefix} *ᴀᴅᴍɪɴᴛʀᴀᴄᴋᴇʀ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴅᴇʟᴇᴛᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴀɴᴛɪʟɪɴᴋ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴡᴇʟᴄᴏᴍᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏɢᴏᴏᴅʙʏᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏsᴇᴛɴᴀᴍᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏʀᴇᴀᴅ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏsᴛᴀᴛᴜs*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏsᴛᴀᴛᴜs2*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴠɪᴇᴡ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴍᴜᴛᴇ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ᴍᴜᴛᴇ*
> ┃✯│➣ ${prefix} *ᴍᴜᴛᴇ2*
> ┃✯│➣ ${prefix} *ᴜɴᴍᴜᴛᴇ*
> ┃✯│➣ ${prefix} *ᴜɴᴍᴜᴛᴇ2*
> ┃✯│┇ │
> ┃✯│→ *\`ᴡᴀʀɴ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ᴡᴀʀɴ*
> ┃✯│➣ ${prefix} *ᴡᴀʀɴɪɴɢs*
> ┃✯│➣ ${prefix} *ᴡᴀʀɴʟɪsᴛ*
> ┃✯│➣ ${prefix} *ᴡᴀʀɴsᴛᴀᴛᴜs*
> ┃✯│➣ ${prefix} *ᴡᴀʀɴʟɪᴍɪᴛ*
> ┃✯│➣ ${prefix} *ʀᴇsᴇᴛᴡᴀʀɴ*
> ┃✯│┇ │
> ┃✯│→ *\`ʙᴀɴ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ʙᴀɴ*
> ┃✯│➣ ${prefix} *ʙᴀɴ2*
> ┃✯│➣ ${prefix} *ᴜɴʙᴀɴ*
> ┃✯│➣ ${prefix} *ᴜɴʙᴀɴ2*
> ┃✯│➣ ${prefix} *ʙʟᴏᴄᴋ*
> ┃✯│➣ ${prefix} *ʙʟᴏᴄᴋ2*
> ┃✯│➣ ${prefix} *ᴜɴʙʟᴏᴄᴋ*
> ┃✯│┇ │
> ┃✯│→ *\`ʟᴏᴄᴋ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ʟᴏᴄᴋ2*
> ┃✯│➣ ${prefix} *ʟᴏᴄᴋ*
> ┃✯│➣ ${prefix} *ᴜɴʟᴏᴄᴋ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ᴏᴡɴᴇʀ ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`ᴀᴜᴛᴏ sᴇᴛᴛɪɴɢs\`*
> ┃✯│➣ ${prefix} *ᴀᴅᴅsᴜᴅᴏ*
> ┃✯│➣ ${prefix} *ᴅᴇʟsᴜᴅᴏ*
> ┃✯│➣ ${prefix} *ʟɪsᴛsᴜᴅᴏ*
> ┃✯│➣ ${prefix} *sᴇᴛsᴜᴅᴏ*
> ┃✯│➣ ${prefix} *ɢʀᴀɴᴛsᴜᴅᴏᴀᴄᴄᴇss*
> ┃✯│┇ │
> ┃✯│→ *\`ʙᴏᴛ ᴄᴏɴᴛʀᴏʟ\`*
> ┃✯│➣ ${prefix} *sᴇᴛᴘʀᴇғɪx*
> ┃✯│➣ ${prefix} *sᴇᴛᴘᴘʙᴏᴛ*
> ┃✯│➣ ${prefix} *ᴘᴜʙʟɪᴄ*
> ┃✯│➣ ${prefix} *ᴘʀɪᴠᴀᴛᴇ*
> ┃✯│➣ ${prefix} *sᴇʟғ*
> ┃✯│➣ ${prefix} *ᴍᴏᴅᴇ*
> ┃✯│➣ ${prefix} *ᴍᴏᴅᴇ-ʟɪsᴛ*
> ┃✯│➣ ${prefix} *sᴇᴛᴍᴏᴅᴇ*
> ┃✯│➣ ${prefix} *sᴇᴛɴᴀᴍᴇ*
> ┃✯│➣ ${prefix} *sᴇᴛᴏᴡɴᴇʀ*
> ┃✯│➣ ${prefix} *sᴇᴛᴛɪɴɢs*
> ┃✯│➣ ${prefix} *sᴇᴛᴛɪɴɢs-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ᴏᴡɴᴇʀ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ᴏᴡɴᴇʀɪɴғᴏ*
> ┃✯│➣ ${prefix} *ᴅᴇᴘʟᴏʏ*
> ┃✯│➣ ${prefix} *ʀᴇʙᴏᴏᴛ*
> ┃✯│➣ ${prefix} *ʀᴇʙᴏᴛ*
> ┃✯│➣ ${prefix} *ʀᴇsᴛᴀʀᴛ*
> ┃✯│➣ ${prefix} *ʀᴇsᴛᴀʀᴛ2*
> ┃✯│➣ ${prefix} *sʜᴜᴛᴅᴏᴡɴ*
> ┃✯│➣ ${prefix} *ᴜᴘᴅᴀᴛᴇ*
> ┃✯│➣ ${prefix} *ᴜᴘᴅᴀᴛᴇ2*
> ┃✯│➣ ${prefix} *ʀᴇʟᴏᴀᴅ*
> ┃✯│➣ ${prefix} *ᴘʟᴜɢɪɴ*
> ┃✯│➣ ${prefix} *ɪɴsᴛᴀʟʟ*
> ┃✯│➣ ${prefix} *ᴇᴠᴀʟ*
> ┃✯│➣ ${prefix} *ᴅᴇᴠ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴠᴀʀs\`*
> ┃✯│➣ ${prefix} *ɢᴇᴛᴠᴀʀ*
> ┃✯│➣ ${prefix} *sᴇᴛᴠᴀʀ*
> ┃✯│➣ ${prefix} *ᴅᴇʟᴠᴀʀ*
> ┃✯│➣ ${prefix} *ᴀʟʟᴠᴀʀ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴘʀᴇᴍɪᴜᴍ\`*
> ┃✯│➣ ${prefix} *ʙᴜʏᴘʀᴇᴍ*
> ┃✯│➣ ${prefix} *ʙᴜʏᴘʀᴇᴍ2*
> ┃✯│➣ ${prefix} *ᴘʀᴇᴍɪᴜᴍ*
> ┃✯│➣ ${prefix} *ᴘʀᴇᴍɪᴜᴍ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ᴘʀᴇᴍʟɪsᴛ*
> ┃✯│➣ ${prefix} *ᴠɪᴘ*
> ┃✯│➣ ${prefix} *ᴠɪᴘ2*
> ┃✯│┇ │
> ┃✯│→ *\`ᴏᴛʜᴇʀ\`*
> ┃✯│➣ ${prefix} *ʙʀᴏᴀᴅᴄᴀsᴛ*
> ┃✯│➣ ${prefix} *sᴇɴᴅ*
> ┃✯│➣ ${prefix} *ʙᴀᴄᴋᴜᴘ*
> ┃✯│➣ ${prefix} *ʀᴇsᴛᴏʀᴇ*
> ┃✯│➣ ${prefix} *ᴄʟᴇᴀʀ-ᴅʙ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭═══〘 *ᴅᴏᴡɴʟᴏᴀᴅ ᴍᴇɴᴜ* 〙═══⊷❍
> ┃✯│→ *\`sᴏᴄɪᴀʟ ᴍᴇᴅɪᴀ\`*
> ┃✯│➣ ${prefix} *ᴛɪᴋᴛᴏᴋ*
> ┃✯│➣ ${prefix} *ᴛɪᴋᴛᴏᴋ3*
> ┃✯│➣ ${prefix} *ɪɢ*
> ┃✯│➣ ${prefix} *ɪɢ2*
> ┃✯│➣ ${prefix} *ɪɢ3*
> ┃✯│➣ ${prefix} *ɪɢ-ʀᴇᴇʟ*
> ┃✯│➣ ${prefix} *ɪɢ-sᴛᴏʀʏ*
> ┃✯│➣ ${prefix} *ғʙ*
> ┃✯│➣ ${prefix} *ғʙ2*
> ┃✯│➣ ${prefix} *ғʙ3*
> ┃✯│➣ ${prefix} *ғʙ-ʀᴇᴇʟ*
> ┃✯│➣ ${prefix} *ᴛᴡɪᴛᴛᴇʀ2*
> ┃✯│➣ ${prefix} *ᴛᴡɪᴛ-ᴠɪᴅ*
> ┃✯│➣ ${prefix} *ᴋᴡᴀɪ*
> ┃✯│➣ ${prefix} *ʟɪᴋᴇᴇ*
> ┃✯│┇ │
> ┃✯│→ *\`ғɪʟᴇ ᴅᴏᴡɴʟᴏᴀᴅ\`*
> ┃✯│➣ ${prefix} *ᴛᴇʀᴀʙᴏx*
> ┃✯│➣ ${prefix} *ᴛᴇʀᴀʙᴏx2*
> ┃✯│➣ ${prefix} *ᴍᴇᴅɪᴀғɪʀᴇ2*
> ┃✯│➣ ${prefix} *ᴍᴇᴅɪᴀғɪʀᴇ3*
> ┃✯│➣ ${prefix} *ɢᴅʀɪᴠᴇ2*
> ┃✯│➣ ${prefix} *ᴘᴅғ-ᴅʟ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴍᴇᴅɪᴀ ᴛᴏᴏʟs\`*
> ┃✯│➣ ${prefix} *ᴘʟᴀʏ*
> ┃✯│➣ ${prefix} *ᴘʟᴀʏ2*
> ┃✯│➣ ${prefix} *ᴘʟᴀʏ3*
> ┃✯│➣ ${prefix} *ᴘʟᴀʏ4*
> ┃✯│➣ ${prefix} *ᴘʟᴀʏ5*
> ┃✯│➣ ${prefix} *sᴏɴɢ*
> ┃✯│➣ ${prefix} *sᴏɴɢ2*
> ┃✯│➣ ${prefix} *sᴏɴɢ3*
> ┃✯│➣ ${prefix} *ᴠɪᴅᴇᴏ*
> ┃✯│➣ ${prefix} *ᴠɪᴅᴇᴏ3*
> ┃✯│➣ ${prefix} *ᴠɪᴅᴇᴏ4*
> ┃✯│➣ ${prefix} *ʏᴛᴍᴘ3*
> ┃✯│➣ ${prefix} *ʏᴛᴍᴘ4*
> ┃✯│➣ ${prefix} *ʏᴛs*
> ┃✯│➣ ${prefix} *ʏᴛs2*
> ┃✯│➣ ${prefix} *ʏᴛ-ᴘʟᴀʏʟɪsᴛ*
> ┃✯│➣ ${prefix} *ʏᴛsʜᴏʀᴛs*
> ┃✯│➣ ${prefix} *ʏᴛᴠ*
> ┃✯│➣ ${prefix} *ʏᴏᴜᴛᴜʙᴇ*
> ┃✯│➣ ${prefix} *sᴘᴏᴛɪғʏ*
> ┃✯│➣ ${prefix} *sᴘᴏᴛɪғʏ3*
> ┃✯│➣ ${prefix} *sᴘᴏᴛɪғʏ-ᴀʟʙᴜᴍ*
> ┃✯│➣ ${prefix} *sᴏᴜɴᴅᴄʟᴏᴜᴅ2*
> ┃✯│➣ ${prefix} *sʜᴀᴢᴀᴍ*
> ┃✯│➣ ${prefix} *ʟʏʀɪᴄs*
> ┃✯│➣ ${prefix} *ʟʏʀɪᴄs2*
> ┃✯│➣ ${prefix} *ᴋᴀʀᴀᴏᴋᴇ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴏᴛʜᴇʀ sᴇʀᴠɪᴄᴇs\`*
> ┃✯│➣ ${prefix} *ᴘɪɴᴛᴇʀᴇsᴛ*
> ┃✯│➣ ${prefix} *ᴘɪɴᴛᴇʀᴇsᴛ-ᴅʟ*
> ┃✯│➣ ${prefix} *ᴘɪɴᴛᴇʀᴇsᴛ2*
> ┃✯│➣ ${prefix} *ᴄᴀᴘᴄᴜᴛ*
> ┃✯│➣ ${prefix} *ᴄᴀᴘᴄᴜᴛᴘʟᴀʏ*
> ┃✯│➣ ${prefix} *ᴠɪᴍᴇᴏ*
> ┃✯│➣ ${prefix} *ᴛᴡɪᴛᴄʜ-ᴄʟɪᴘ*
> ┃✯│➣ ${prefix} *ʀᴇᴇʟs*
> ┃✯│➣ ${prefix} *ᴅᴏᴡɴʟᴏᴀᴅ*
> ┃✯│➣ ${prefix} *ᴅᴏᴡɴʟᴏᴀᴅ-ᴍᴇɴᴜ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭═══〘 *ʙᴜɢ/ᴄʏʙᴇʀ ᴍᴇɴᴜ* 〙══⊷❍
> ┃✯│→ *\`ʙᴜɢ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ʙᴜɢ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ɪᴏs-ʙᴜɢ*
> ┃✯│➣ ${prefix} *ᴀɴᴅʀᴏ-ʙᴜɢ*
> ┃✯│➣ ${prefix} *ɢʀᴏᴜᴘ-ʙᴜɢ*
> ┃✯│➣ ${prefix} *ᴠɪʀᴜsʙᴜɢ*
> ┃✯│➣ ${prefix} *ᴠɪʀᴜs*
> ┃✯│┇ │
> ┃✯│→ *\`ᴅᴇᴀᴛʜɴᴏᴛᴇ\`*
> ┃✯│➣ ${prefix} *ᴄʏʙᴇʀ-ᴅᴇᴀᴛʜɴᴏᴛᴇ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ᴋɪʀᴀ*
> ┃✯│➣ ${prefix} *ᴋɪʀᴀᴊᴜᴅɢᴇ*
> ┃✯│➣ ${prefix} *ᴍɪsᴀ*
> ┃✯│➣ ${prefix} *ʀʏᴜᴋ*
> ┃✯│➣ ${prefix} *ʀʏᴜᴋᴄʀᴀsʜ*
> ┃✯│➣ ${prefix} *sʜɪɴɪɢᴀᴍɪʏᴜɢ*
> ┃✯│➣ ${prefix} *ᴅᴇᴀᴛʜʙᴏᴍʙ*
> ┃✯│➣ ${prefix} *ᴅᴇᴀᴛʜᴡʀɪᴛᴇ*
> ┃✯│➣ ${prefix} *ᴅᴀʀᴋ*
> ┃✯│➣ ${prefix} *ᴅᴀʀᴋʟᴀᴡ*
> ┃✯│➣ ${prefix} *ᴅᴇᴍᴏɴ*
> ┃✯│➣ ${prefix} *ᴅᴇᴠɪʟ*
> ┃✯│➣ ${prefix} *ʀɪᴘ*
> ┃✯│➣ ${prefix} *ᴡᴀsᴛᴇᴅ*
> ┃✯│➣ ${prefix} *ᴡᴀsᴛᴇᴅ2*
> ┃✯│➣ ${prefix} *ᴄʏʙᴇʀᴋɪʀᴀ*
> ┃✯│➣ ${prefix} *ᴄʏʙᴇʀᴋɪʟʟ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴄʏʙᴇʀ sᴛʀɪᴋᴇ\`*
> ┃✯│➣ ${prefix} *ᴄʏʙᴇʀ-sᴛʀɪᴋᴇ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ʜᴀᴄᴋ*
> ┃✯│➣ ${prefix} *ʜᴀᴄᴋᴛᴏᴏʟ*
> ┃✯│➣ ${prefix} *ɢʜᴏsᴛʜᴀᴄᴋ*
> ┃✯│➣ ${prefix} *ᴅᴅᴏs*
> ┃✯│➣ ${prefix} *ᴅᴅᴏsᴀᴛᴛᴀᴄᴋ*
> ┃✯│➣ ${prefix} *ᴅᴇsᴛʀᴏʏ*
> ┃✯│➣ ${prefix} *sᴘᴀᴍ*
> ┃✯│➣ ${prefix} *sᴘᴀᴍ2*
> ┃✯│➣ ${prefix} *sᴘᴀᴍʏᴜɢ*
> ┃✯│➣ ${prefix} *ᴅᴇғᴀᴄᴇ*
> ┃✯│➣ ${prefix} *ᴇxᴘʟᴏɪᴛ*
> ┃✯│➣ ${prefix} *ᴇxᴘʟᴏɪᴛᴅʙ*
> ┃✯│➣ ${prefix} *ᴘᴀʏʟᴏᴀᴅ*
> ┃✯│➣ ${prefix} *ᴘʜɪsʜɢᴇɴ*
> ┃✯│➣ ${prefix} *ᴘʜɪsʜ-ᴄʜᴇᴄᴋ*
> ┃✯│➣ ${prefix} *ᴘʜɪsʜ-sᴄᴀɴ*
> ┃✯│➣ ${prefix} *sǫʟɪɴᴊᴇᴄᴛ*
> ┃✯│➣ ${prefix} *xssᴀᴛᴛᴀᴄᴋ*
> ┃✯│➣ ${prefix} *ʙʀᴜᴛᴇғᴏʀᴄᴇ*
> ┃✯│➣ ${prefix} *ᴋᴇʏʟᴏɢ*
> ┃✯│➣ ${prefix} *sɴɪғғᴇʀ*
> ┃✯│➣ ${prefix} *sᴘᴏᴏғ*
> ┃✯│➣ ${prefix} *ʀᴀᴛɢᴇɴ*
> ┃✯│➣ ${prefix} *ᴄʀᴀᴄᴋᴇʀ*
> ┃✯│➣ ${prefix} *ʜɪᴊᴀᴄᴋ*
> ┃✯│➣ ${prefix} *ᴡɪғɪʜᴀᴄᴋ*
> ┃✯│➣ ${prefix} *ɢᴏᴅᴍᴏᴅᴇ*
> ┃✯│➣ ${prefix} *ʙᴏᴛɴᴇᴛ*
> ┃✯│➣ ${prefix} *ᴄʏʙᴇʀ-ᴠᴘɴ*
> ┃✯│➣ ${prefix} *ᴠᴘɴ-ʟɪsᴛ*
> ┃✯│➣ ${prefix} *ᴘʀᴏxʏ*
> ┃✯│➣ ${prefix} *ʟᴇᴀᴋ-ᴄʜᴇᴄᴋ*
> ┃✯│➣ ${prefix} *ᴠᴜʟɴ-ᴄʜᴇᴄᴋ*
> ┃✯│➣ ${prefix} *ᴠᴜʟɴsᴄᴀɴ*
> ┃✯│➣ ${prefix} *ᴘᴀssᴡᴏʀᴅ-ᴀᴜᴅɪᴛ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ғᴜɴ ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`ᴊᴏᴋᴇs & ғᴀᴄᴛs\`*
> ┃✯│➣ ${prefix} *ᴊᴏᴋᴇ*
> ┃✯│➣ ${prefix} *ᴊᴏᴋᴇ2*
> ┃✯│➣ ${prefix} *ᴅᴀʀᴋᴊᴏᴋᴇ*
> ┃✯│➣ ${prefix} *ғᴀᴄᴛ*
> ┃✯│➣ ${prefix} *ᴅᴀɪʟʏ-ᴅᴏsᴇ*
> ┃✯│➣ ${prefix} *ᴛʀᴜᴛʜ*
> ┃✯│➣ ${prefix} *ᴛʀᴜᴛʜ2*
> ┃✯│➣ ${prefix} *ᴅᴀʀᴇ*
> ┃✯│➣ ${prefix} *ᴅᴀʀᴇ2*
> ┃✯│┇ │
> ┃✯│→ *\`ǫᴜᴏᴛᴇs & ᴀᴅᴠɪᴄᴇ\`*
> ┃✯│➣ ${prefix} *ǫᴜᴏᴛᴇ*
> ┃✯│➣ ${prefix} *ǫᴜᴏᴛᴇ2*
> ┃✯│➣ ${prefix} *ᴘʀᴏᴠᴇʀʙ*
> ┃✯│➣ ${prefix} *ᴡɪsᴅᴏᴍ*
> ┃✯│➣ ${prefix} *ᴄᴏᴍᴘʟɪᴍᴇɴᴛ*
> ┃✯│➣ ${prefix} *ᴄᴏᴍᴘʟɪᴍᴇɴᴛ2*
> ┃✯│┇ │
> ┃✯│→ *\`ғᴜɴ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ᴍᴇᴍᴇ*
> ┃✯│➣ ${prefix} *ᴍᴇᴍᴇ2*
> ┃✯│➣ ${prefix} *8ʙᴀʟʟ2*
> ┃✯│➣ ${prefix} *ᴄᴏғғᴇᴇ*
> ┃✯│➣ ${prefix} *sɴᴀᴄᴋ*
> ┃✯│➣ ${prefix} *sʟᴀᴘ*
> ┃✯│➣ ${prefix} *ʜᴜɢ*
> ┃✯│➣ ${prefix} *ᴋɪss*
> ┃✯│➣ ${prefix} *ᴄᴜᴅᴅʟᴇ*
> ┃✯│➣ ${prefix} *ᴘᴀᴛ*
> ┃✯│➣ ${prefix} *ᴄᴏɴғᴇss*
> ┃✯│➣ ${prefix} *ᴄʀᴜsʜ*
> ┃✯│➣ ${prefix} *ʟᴏᴠᴇ*
> ┃✯│➣ ${prefix} *ʟᴏᴠᴇ-ᴄᴀʟᴄ*
> ┃✯│➣ ${prefix} *sʜɪᴘ*
> ┃✯│➣ ${prefix} *sʜɪᴘ2*
> ┃✯│➣ ${prefix} *ᴄᴏᴜᴘʟᴇ*
> ┃✯│➣ ${prefix} *ʀᴏᴀsᴛ*
> ┃✯│➣ ${prefix} *ʀᴏᴀsᴛ2*
> ┃✯│➣ ${prefix} *ʏᴏᴜʀᴍᴏᴍ*
> ┃✯│➣ ${prefix} *ɢᴀʏ*
> ┃✯│➣ ${prefix} *ʜᴏʀɴʏᴄᴀʀᴅ*
> ┃✯│➣ ${prefix} *ғᴜɴ-ᴍᴇɴᴜ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ɢᴀᴍᴇs ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`ᴄᴀsᴜᴀʟ ɢᴀᴍᴇs\`*
> ┃✯│➣ ${prefix} *ᴄᴏɪɴ2*
> ┃✯│➣ ${prefix} *ᴄᴏɪɴғʟɪᴘ*
> ┃✯│➣ ${prefix} *ᴅɪᴄᴇ*
> ┃✯│➣ ${prefix} *ᴅɪᴄᴇ2*
> ┃✯│➣ ${prefix} *ɢᴜᴇss*
> ┃✯│➣ ${prefix} *ғʟɪᴘᴄᴏɪɴ*
> ┃✯│➣ ${prefix} *ғʟɪᴘ*
> ┃✯│┇ │
> ┃✯│→ *\`ʙᴀᴛᴛʟᴇ ɢᴀᴍᴇs\`*
> ┃✯│➣ ${prefix} *ᴄʜᴇss*
> ┃✯│➣ ${prefix} *ᴛɪᴄᴛᴀᴄᴛᴏᴇ*
> ┃✯│➣ ${prefix} *ʜᴀɴɢᴍᴀɴ*
> ┃✯│➣ ${prefix} *sʟᴏᴛ*
> ┃✯│➣ ${prefix} *ɢᴀᴍᴇʀ*
> ┃✯│➣ ${prefix} *ɢᴀᴍᴇʀs*
> ┃✯│➣ ${prefix} *ɢᴀᴍᴇs*
> ┃✯│➣ ${prefix} *ᴍᴀғɪᴀ*
> ┃✯│➣ ${prefix} *ᴊᴀɪʟ*
> ┃✯│┇ │
> ┃✯│→ *\`ǫᴜɪᴢ ɢᴀᴍᴇs\`*
> ┃✯│➣ ${prefix} *ǫᴜɪᴢ*
> ┃✯│➣ ${prefix} *ʀɪᴅᴅʟᴇ*
> ┃✯│➣ ${prefix} *ᴛʀɪᴠɪᴀ*
> ┃✯│➣ ${prefix} *ʀᴇsᴇᴛɢᴀᴍᴇ*
> ┃✯│➣ ${prefix} *ʀᴇsᴛɢᴀᴍᴇs*
> ┃✯│➣ ${prefix} *ᴄᴏᴜɴᴛᴅᴏᴡɴ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ᴀɴɪᴍᴇ ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`ᴀɴɪᴍᴇ\`*
> ┃✯│➣ ${prefix} *ᴀɴɪᴍᴇ*
> ┃✯│➣ ${prefix} *ᴀɴɪᴍᴇ2*
> ┃✯│➣ ${prefix} *ᴀɴɪᴍᴇ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ᴀɴɪᴍᴇǫᴜᴏᴛᴇ*
> ┃✯│➣ ${prefix} *ᴡᴀʟᴀᴀɴɪᴍᴇ*
> ┃✯│➣ ${prefix} *ᴡᴀɪғᴜ*
> ┃✯│➣ ${prefix} *ɴᴇᴋᴏ*
> ┃✯│➣ ${prefix} *ɴᴇᴋᴏ2*
> ┃✯│➣ ${prefix} *ʜᴜsʙᴀɴᴅᴏ*
> ┃✯│➣ ${prefix} *ᴄᴏsᴘʟᴀʏ*
> ┃✯│➣ ${prefix} *ᴍᴇɢᴜᴍɪɴ*
> ┃✯│➣ ${prefix} *sʜɪɴᴏʙᴜ*
> ┃✯│➣ ${prefix} *ᴋɪᴛsᴜɴᴇ*
> ┃✯│➣ ${prefix} *ᴀᴋɪʀᴀ*
> ┃✯│➣ ${prefix} *ʟᴏʟɪ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ᴛᴏᴏʟs ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`ᴄᴏᴅᴇ ᴛᴏᴏʟs\`*
> ┃✯│➣ ${prefix} *ʙɪɴᴀʀʏ*
> ┃✯│➣ ${prefix} *ʙᴀsᴇ64*
> ┃✯│➣ ${prefix} *ᴍᴅ5*
> ┃✯│➣ ${prefix} *sʜᴀ256*
> ┃✯│➣ ${prefix} *ʜᴀsʜ*
> ┃✯│➣ ${prefix} *ʜᴀsʜ-ɢᴇɴ*
> ┃✯│➣ ${prefix} *ʜᴇx2ᴛᴇxᴛ*
> ┃✯│➣ ${prefix} *ᴇɴᴄʀʏᴘᴛ*
> ┃✯│➣ ${prefix} *ᴅᴇᴄʀʏᴘᴛ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴡᴇʙ ᴛᴏᴏʟs\`*
> ┃✯│➣ ${prefix} *ǫʀ*
> ┃✯│➣ ${prefix} *ǫʀ2*
> ┃✯│➣ ${prefix} *ǫʀsᴄᴀɴ*
> ┃✯│➣ ${prefix} *sʜᴏʀᴛᴇɴ*
> ┃✯│➣ ${prefix} *sʜᴏʀᴛ2*
> ┃✯│➣ ${prefix} *ᴜɴsʜᴏʀᴛ*
> ┃✯│➣ ${prefix} *ᴜʀʟ*
> ┃✯│➣ ${prefix} *ᴛᴏᴜʀʟ*
> ┃✯│➣ ${prefix} *sᴄʀᴇᴇɴsʜᴏᴛ*
> ┃✯│➣ ${prefix} *ᴘᴀss-ɢᴇɴ*
> ┃✯│➣ ${prefix} *ᴘᴀss-sᴛʀᴇɴɢᴛʜ*
> ┃✯│➣ ${prefix} *ʟɪɴᴋ-sᴄᴀɴ*
> ┃✯│┇ │
> ┃✯│→ *\`ɪɴғᴏ\`*
> ┃✯│➣ ${prefix} *ᴛʀᴀɴsʟᴀᴛᴇ*
> ┃✯│➣ ${prefix} *ᴛʀᴀɴsʟᴀᴛᴇ2*
> ┃✯│➣ ${prefix} *ᴛʀᴀɴsʟᴀᴛᴇ3*
> ┃✯│➣ ${prefix} *ᴡɪᴋɪ*
> ┃✯│➣ ${prefix} *ᴡɪᴋɪ2*
> ┃✯│➣ ${prefix} *ɴᴇᴡs2*
> ┃✯│➣ ${prefix} *ᴄʏʙᴇʀɴᴇᴡs*
> ┃✯│➣ ${prefix} *ᴛᴇᴍᴘᴍᴀɪʟ*
> ┃✯│➣ ${prefix} *ᴛᴇᴍᴘᴍᴀɪʟ2*
> ┃✯│➣ ${prefix} *ɢᴏᴏɢʟᴇ*
> ┃✯│➣ ${prefix} *ɢᴏᴏɢʟᴇ2*
> ┃✯│┇ │
> ┃✯│→ *\`ɴᴇᴛᴡᴏʀᴋ\`*
> ┃✯│┇ │
> ┃✯│→ *\`sʏsᴛᴇᴍ\`*
> ┃✯│➣ ${prefix} *ʙᴀᴛᴛᴇʀʏ*
> ┃✯│➣ ${prefix} *ᴄᴘᴜ*
> ┃✯│➣ ${prefix} *ᴅɪsᴋ*
> ┃✯│➣ ${prefix} *ᴅɪsᴋɪɴғᴏ*
> ┃✯│➣ ${prefix} *ᴘʟᴀᴛғᴏʀᴍ*
> ┃✯│➣ ${prefix} *sᴇʀᴠᴇʀ*
> ┃✯│➣ ${prefix} *ʜᴏsᴛ*
> ┃✯│➣ ${prefix} *ᴅᴇᴠɪᴄᴇ*
> ┃✯│➣ ${prefix} *sᴘᴇᴇᴅ*
> ┃✯│➣ ${prefix} *sᴘᴇᴇᴅᴛᴇsᴛ*
> ┃✯│➣ ${prefix} *ʟᴀɢ*
> ┃✯│➣ ${prefix} *ɪᴘ-ɪɴғᴏ*
> ┃✯│➣ ${prefix} *ɪᴘʟᴏᴏᴋᴜᴘ*
> ┃✯│➣ ${prefix} *ᴛʀᴀᴄᴋɪᴘ*
> ┃✯│➣ ${prefix} *ᴡʜᴏɪs*
> ┃✯│➣ ${prefix} *ᴡʜᴏɪs2*
> ┃✯│➣ ${prefix} *ᴅɴs-ʟᴏᴏᴋᴜᴘ*
> ┃✯│➣ ${prefix} *ᴘᴏʀᴛsᴄᴀɴ*
> ┃✯│➣ ${prefix} *ᴘᴏʀᴛsᴄᴀɴ2*
> ┃✯│➣ ${prefix} *ᴘᴏᴛsᴄᴀɴ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ᴛᴇxᴛ ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`sᴛʏʟᴇs\`*
> ┃✯│➣ ${prefix} *ғᴀɴᴄʏ*
> ┃✯│➣ ${prefix} *sᴛʏʟᴇ*
> ┃✯│➣ ${prefix} *sᴛʏʟᴇᴛᴇxᴛ*
> ┃✯│➣ ${prefix} *ᴛᴇxᴛᴍᴀᴋᴇʀ*
> ┃✯│➣ ${prefix} *ᴛᴇxᴛ-ɢʟᴏᴡ*
> ┃✯│➣ ${prefix} *ɴᴇᴏɴ-ᴛᴇxᴛ*
> ┃✯│➣ ${prefix} *ɴᴇᴏɴ-ʙɪᴏ*
> ┃✯│➣ ${prefix} *ᴢᴀʟɢᴏ*
> ┃✯│➣ ${prefix} *ᴀᴇsᴛʜᴇᴛɪᴄ*
> ┃✯│➣ ${prefix} *ᴇᴘʜᴏᴛᴏ*
> ┃✯│➣ ${prefix} *ʟᴏɢᴏ*
> ┃✯│➣ ${prefix} *ʟᴏɢᴏ2*
> ┃✯│➣ ${prefix} *ᴀᴛᴛᴘ*
> ┃✯│➣ ${prefix} *ᴀᴛᴛᴘ2*
> ┃✯│➣ ${prefix} *ᴄᴀʀʙᴏɴ*
> ┃✯│➣ ${prefix} *ɢʜᴏsᴛᴛᴇxᴛ*
> ┃✯│➣ ${prefix} *ɪɴᴠɪs*
> ┃✯│➣ ${prefix} *ɪɴᴠɪsɪʙʟᴇ-ᴛᴇxᴛ*
> ┃✯│➣ ${prefix} *ᴜᴘsɪᴅᴇᴅᴏᴡɴ*
> ┃✯│➣ ${prefix} *ʀᴇᴀᴅᴍᴏʀᴇ*
> ┃✯│➣ ${prefix} *ᴡʀɪᴛᴇ*
> ┃✯│➣ ${prefix} *ᴡʀɪᴛᴇ2*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *sᴛᴀʟᴋ ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`sᴛᴀʟᴋ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ɢʜsᴛᴀʟᴋ*
> ┃✯│➣ ${prefix} *ɢɪᴛsᴛᴀʟᴋ*
> ┃✯│➣ ${prefix} *ɪɢsᴛᴀʟᴋ*
> ┃✯│➣ ${prefix} *ɪɴsᴛᴀsᴛᴀʟᴋ*
> ┃✯│➣ ${prefix} *ɴᴘᴍsᴛᴀʟᴋ*
> ┃✯│➣ ${prefix} *ʏᴛsᴛᴀʟᴋ*
> ┃✯│➣ ${prefix} *ᴛᴛsᴛᴀʟᴋ*
> ┃✯│➣ ${prefix} *ɢɪᴛʜᴜʙ-sᴇᴀʀᴄʜ*
> ┃✯│➣ ${prefix} *ɢɪᴛʜᴜʙ*
> ┃✯│➣ ${prefix} *ɢɪᴛʀᴇᴘᴏ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭═══〘 *ᴄᴏɴᴠᴇʀᴛ ᴍᴇɴᴜ* 〙═══⊷❍
> ┃✯│→ *\`ᴄᴏɴᴠᴇʀᴛ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ᴛᴏɪᴍᴀɢᴇ*
> ┃✯│➣ ${prefix} *ᴛᴏɪᴍɢ*
> ┃✯│➣ ${prefix} *ᴛᴏᴀᴜᴅɪᴏ*
> ┃✯│➣ ${prefix} *ᴛᴏᴀᴜᴅɪᴏs*
> ┃✯│➣ ${prefix} *ᴛᴏᴍᴘ3-2*
> ┃✯│➣ ${prefix} *ᴛᴏᴘᴅғ*
> ┃✯│➣ ${prefix} *sᴛɪᴄᴋᴇʀ*
> ┃✯│➣ ${prefix} *sᴛɪᴄᴋᴇʀ2*
> ┃✯│➣ ${prefix} *ʀᴇᴍᴏᴠᴇʙɢ*
> ┃✯│➣ ${prefix} *ʀᴇᴍᴏᴠᴇʙɢ2*
> ┃✯│➣ ${prefix} *ᴜᴘsᴄᴀʟᴇ*
> ┃✯│➣ ${prefix} *ʀᴇᴍɪɴɪ2*
> ┃✯│➣ ${prefix} *ᴄᴏᴍᴘʀᴇss*
> ┃✯│➣ ${prefix} *ʀᴇsɪᴢᴇ*
> ┃✯│➣ ${prefix} *ʀᴏᴛᴀᴛᴇ*
> ┃✯│➣ ${prefix} *ᴛʀɪᴍ*
> ┃✯│➣ ${prefix} *sʟᴏᴡᴍᴏ*
> ┃✯│➣ ${prefix} *ʀᴇᴠᴇʀʙ*
> ┃✯│➣ ${prefix} *ʙᴀss*
> ┃✯│➣ ${prefix} *ᴛʀᴇʙʟᴇ*
> ┃✯│➣ ${prefix} *sʟᴏᴡ*
> ┃✯│➣ ${prefix} *ғᴀsᴛ*
> ┃✯│➣ ${prefix} *ғᴀsᴛ2*
> ┃✯│➣ ${prefix} *ɴɪɢʜᴛᴄᴏʀᴇ*
> ┃✯│➣ ${prefix} *ʟᴏғɪ*
> ┃✯│➣ ${prefix} *ᴇᴀʀʀᴀᴘᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴅɪᴏғɪx*
> ┃✯│➣ ${prefix} *ᴄᴏɴᴠᴇʀᴛᴇʀs-ᴍᴇɴᴜ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ᴄʜᴇᴄᴋ ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`ᴄʜᴇᴄᴋ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ᴄʜᴇᴄᴋ*
> ┃✯│➣ ${prefix} *ɪɴғᴏ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭═══〘 *ᴘғᴘ/ᴇᴅɪᴛ ᴍᴇɴᴜ* 〙═══⊷❍
> ┃✯│→ *\`ᴘғᴘ\`*
> ┃✯│➣ ${prefix} *ᴍᴏᴏᴅ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ᴘᴘ*
> ┃✯│➣ ${prefix} *ᴘᴘ-ʙᴏᴛ*
> ┃✯│➣ ${prefix} *ᴘᴘᴄᴏᴜᴘʟᴇ*
> ┃✯│➣ ${prefix} *ᴘғᴘ-ɢᴇɴ*
> ┃✯│➣ ${prefix} *ɢᴇᴛᴘᴘ*
> ┃✯│➣ ${prefix} *sᴇᴛᴘᴘ*
> ┃✯│➣ ${prefix} *ᴄᴏᴏʟ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ᴅᴀʀᴋ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ғɪʀᴇ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ɢʜᴏsᴛ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ɢʟᴏᴡ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ɢᴏʟᴅ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ɢʀɪɴᴅ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ʜᴜsᴛʟᴇ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ᴋɪɴɢ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ᴋɪɴɢ-ᴅᴘ*
> ┃✯│➣ ${prefix} *ᴄʀᴏᴡɴ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ᴏᴄᴇᴀɴ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *sʜᴀᴅᴏᴡ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *sɪɢᴍᴀ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *sᴛᴏʀᴍ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *sᴜɴsᴇᴛ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ᴛʜᴜɢ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ᴛʜᴜɴᴅᴇʀ-ᴘᴘ*
> ┃✯│➣ ${prefix} *ᴠɪʙᴇ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ᴡɪɴ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ʟᴏɴᴇ-ᴘғᴘ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴇᴅɪᴛ\`*
> ┃✯│➣ ${prefix} *ᴅʀᴇᴀᴍʏ*
> ┃✯│➣ ${prefix} *ᴅʀᴇᴀᴍ*
> ┃✯│➣ ${prefix} *ᴇᴅɪᴛ*
> ┃✯│➣ ${prefix} *ᴇᴅɪᴛ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ʙʟᴜʀ*
> ┃✯│➣ ${prefix} *ʙʟᴜʀ2*
> ┃✯│➣ ${prefix} *ʙʟᴜʀʀʏ*
> ┃✯│➣ ${prefix} *ʙᴇᴀᴜᴛɪғᴜʟ*
> ┃✯│➣ ${prefix} *ᴄᴀʀᴛᴏᴏɴ*
> ┃✯│➣ ${prefix} *ᴛᴏᴄᴀʀᴛᴏᴏɴ*
> ┃✯│➣ ${prefix} *ᴛᴏᴏɴ*
> ┃✯│➣ ${prefix} *ᴄɪʀᴄʟᴇ*
> ┃✯│➣ ${prefix} *ᴄɪʀᴄʟᴇ2*
> ┃✯│➣ ${prefix} *ᴄɪʀᴄʟᴇ3*
> ┃✯│➣ ${prefix} *ᴏɪʟᴘᴀɪɴᴛ*
> ┃✯│➣ ${prefix} *sᴋᴇᴛᴄʜ*
> ┃✯│➣ ${prefix} *ᴅᴇʜᴀᴢᴇ*
> ┃✯│➣ ${prefix} *ʜᴅʀ*
> ┃✯│➣ ${prefix} *ʀᴇᴛᴏᴜᴄʜ*
> ┃✯│➣ ${prefix} *ɢʟɪᴛᴄʜ*
> ┃✯│➣ ${prefix} *ᴘɪxᴇʟ*
> ┃✯│➣ ${prefix} *ᴄᴏʟᴏʀ-ᴘᴏᴘ*
> ┃✯│➣ ${prefix} *ᴄᴏʟᴏʀɪᴢᴇ*
> ┃✯│➣ ${prefix} *ᴅʀɪғᴛ*
> ┃✯│➣ ${prefix} *ᴍɪʀʀᴏʀ*
> ┃✯│➣ ${prefix} *ɴᴇɢᴀᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *sǫᴜᴀʀᴇ*
> ┃✯│➣ ${prefix} *ᴘᴇɴᴄɪʟ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭═══〘 *sᴘᴏʀᴛs/ ᴍᴏᴠɪᴇs ᴍᴇɴᴜ* 〙═══⊷❍
> ┃✯│→ *\`sᴘᴏʀᴛs\`*
> ┃✯│➣ ${prefix} *sᴘᴏʀᴛs*
> ┃✯│➣ ${prefix} *ғᴏᴏᴛʙᴀʟʟ*
> ┃✯│➣ ${prefix} *ᴄʀɪᴄᴋᴇᴛ*
> ┃✯│➣ ${prefix} *ɴʙᴀ*
> ┃✯│➣ ${prefix} *ғ1*
> ┃✯│➣ ${prefix} *ᴍᴏᴛᴏɢᴘ*
> ┃✯│➣ ${prefix} *ʟɪᴠᴇsᴄᴏʀᴇ*
> ┃✯│➣ ${prefix} *ʙᴏᴀᴛʀᴀᴄᴇ*
> ┃✯│➣ ${prefix} *ᴀsᴘʜᴀʟᴛ*
> ┃✯│➣ ${prefix} *ɴғs*
> ┃✯│┇ │
> ┃✯│→ *\`ᴍᴏᴠɪᴇs\`*
> ┃✯│➣ ${prefix} *ᴍᴏᴠɪᴇ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ᴜᴛɪʟɪᴛʏ ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`ɢᴇɴᴇʀᴀʟ\`*
> ┃✯│➣ ${prefix} *ᴛɪᴍᴇ*
> ┃✯│➣ ${prefix} *ʀᴇᴍɪɴᴅ*
> ┃✯│➣ ${prefix} *ʀᴇᴍɪɴᴅᴇʀ*
> ┃✯│➣ ${prefix} *sᴄʜᴇᴅᴜʟᴇ*
> ┃✯│➣ ${prefix} *sᴄʜᴇᴅᴜʟᴇᴅ*
> ┃✯│➣ ${prefix} *ᴘᴀɪʀ*
> ┃✯│➣ ${prefix} *ᴘᴀɪʀ2*
> ┃✯│➣ ${prefix} *ᴠᴄᴀʀᴅ*
> ┃✯│➣ ${prefix} *ᴠɪsɪᴛɪɴɢ-ᴄᴀʀᴅ*
> ┃✯│➣ ${prefix} *ɪᴅ-ᴄᴀʀᴅ*
> ┃✯│➣ ${prefix} *ᴘᴅғ*
> ┃✯│➣ ${prefix} *ᴇʙᴏᴏᴋ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴄʜᴀɴɴᴇʟ / ɴᴇᴡsʟᴇᴛᴛᴇʀ\`*
> ┃✯│➣ ${prefix} *ᴄʜᴀɴɴᴇʟ-ɪᴄᴏɴ*
> ┃✯│➣ ${prefix} *ᴄʜᴀɴɴᴇʟɪɴғᴏ*
> ┃✯│➣ ${prefix} *ᴄʜᴀɴɴᴇʟᴊɪᴅ*
> ┃✯│➣ ${prefix} *ᴡᴀᴄʜᴀɴɴᴇʟ*
> ┃✯│➣ ${prefix} *ᴊᴏɪɴᴄʜᴀɴɴᴇʟ*
> ┃✯│➣ ${prefix} *ʟᴇᴀᴠᴇᴄʜᴀɴɴᴇʟ*
> ┃✯│➣ ${prefix} *ᴅᴇʟᴇᴛᴇᴄʜᴀɴɴᴇʟ*
> ┃✯│➣ ${prefix} *ɢᴇᴛᴄʜᴀɴɴᴇʟᴏᴡɴᴇʀ*
> ┃✯│➣ ${prefix} *ɴᴇᴡsʟᴇᴛᴛᴇʀ*
> ┃✯│➣ ${prefix} *ɢᴇᴛᴊɪᴅs*
> ┃✯│┇ │
> ┃✯│→ *\`ᴏᴛʜᴇʀ\`*
> ┃✯│➣ ${prefix} *ᴄʟᴏɴᴇ*
> ┃✯│➣ ${prefix} *ᴄʟᴏɴᴇɪᴅ*
> ┃✯│➣ ${prefix} *ᴍᴇʀɢᴇ*
> ┃✯│➣ ${prefix} *sᴘʟɪᴛ*
> ┃✯│➣ ${prefix} *sᴄʀᴀᴘ*
> ┃✯│➣ ${prefix} *ғɪɴᴅ*
> ┃✯│➣ ${prefix} *ғɪʟᴇs*
> ┃✯│➣ ${prefix} *sᴄʀɪᴘᴛ*
> ┃✯│➣ ${prefix} *sᴄ*
> ┃✯│➣ ${prefix} *ʀᴇᴘᴏ*
> ┃✯│➣ ${prefix} *ᴄᴏᴍᴍᴏɴ*
> ┃✯│➣ ${prefix} *ᴅᴏᴄ*
> ┃✯│➣ ${prefix} *ᴅᴏᴄs*
> ┃✯│➣ ${prefix} *ᴘɪɴ-ᴍsɢ*
> ┃✯│➣ ${prefix} *ᴘɪɴ-ᴠɪᴅ*
> ┃✯│➣ ${prefix} *ᴅᴇʟᴇᴛᴇ*
> ┃✯│➣ ${prefix} *ᴅᴇʟᴇᴛᴇ-ᴍsɢ*
> ┃✯│➣ ${prefix} *ᴄʟᴇᴀʀ*
> ┃✯│➣ ${prefix} *ᴄʟᴇᴀʀ-ᴄʜᴀᴛ*
> ┃✯│➣ ${prefix} *ʜɪᴅᴇ*
> ┃✯│➣ ${prefix} *ʜɪᴅᴅᴇɴ*
> ┃✯│➣ ${prefix} *ᴘʜᴏɴᴇᴛʏᴘᴇ*
> ┃✯│➣ ${prefix} *ғᴀᴋᴇɴᴜᴍʙᴇʀ*
> ┃✯│➣ ${prefix} *ғᴀᴋᴇᴛʏᴘɪɴɢ*
> ┃✯│➣ ${prefix} *ʟᴀɴɢᴜᴀɢᴇ*
> ┃✯│➣ ${prefix} *sᴇᴛʟᴀɴɢᴜᴀɢᴇ*
> ┃✯│➣ ${prefix} *sᴇᴛɪᴍᴀɢᴇ*
> ┃✯│➣ ${prefix} *sᴜᴍᴍᴀʀʏ*
> ┃✯│➣ ${prefix} *sᴜᴍᴍᴀʀʏ2*
> ┃✯│➣ ${prefix} *ʟᴏᴄᴀᴛᴇ*
> ┃✯│➣ ${prefix} *ɴᴇᴀʀ*
> ┃✯│➣ ${prefix} *ᴛᴏs*
> ┃✯│➣ ${prefix} *ᴇɴᴅ*
> ┃✯│➣ ${prefix} *ʀᴇᴛʀʏ*
> ┃✯│➣ ${prefix} *ʀᴇsᴇᴛᴍᴀɪɴ*
> ┃✯│➣ ${prefix} *ʀᴇsᴇᴛᴘʀᴏᴄᴇss*
> ┃✯│➣ ${prefix} *ᴄᴀɴᴄᴇʟ*
> ┃✯│➣ ${prefix} *ᴄᴀɴᴄᴇʟᴘʀᴏᴄᴇss*
> ┃✯│➣ ${prefix} *ᴅᴇʟᴀʏ*
> ┃✯│➣ ${prefix} *sʟᴇᴇᴘ-ᴛɪᴍᴇʀ*
> ┃✯│➣ ${prefix} *sʟᴇᴇᴘ*
> ┃✯│➣ ${prefix} *ᴠᴏɪᴄᴇ*
> ┃✯│➣ ${prefix} *ᴠɴ*
> ┃✯│➣ ${prefix} *ᴛᴛs*
> ┃✯│➣ ${prefix} *ᴛᴛs2*
> ┃✯│➣ ${prefix} *ᴛᴛsᴀᴜᴅɪᴏ*
> ┃✯│➣ ${prefix} *ᴛᴛ-ᴀᴜᴅɪᴏ*
> ┃✯│➣ ${prefix} *ᴛᴛ-ᴍᴘ3*
> ┃✯│➣ ${prefix} *ᴏɴʟɪɴᴇ*
> ┃✯│➣ ${prefix} *ᴏɴʟɪɴᴇᴏɴ*
> ┃✯│➣ ${prefix} *ᴏɴʟɪɴᴇᴏғғ*
> ┃✯│➣ ${prefix} *ᴛʏᴘɪɴɢ*
> ┃✯│➣ ${prefix} *ᴛʏᴘᴇᴡʀɪᴛᴇʀ*
> ┃✯│➣ ${prefix} *ғᴏʟʟᴏᴡ*
> ┃✯│➣ ${prefix} *ᴜɴғᴏʟʟᴏᴡ*
> ┃✯│➣ ${prefix} *ᴄᴏᴍᴍᴇɴᴛ*
> ┃✯│➣ ${prefix} *ᴠᴏᴛᴇ*
> ┃✯│➣ ${prefix} *ʀᴇᴀᴄᴛ*
> ┃✯│➣ ${prefix} *ǫᴜɪᴄᴋ_ʀᴇᴘʟʏ*
> ┃✯│➣ ${prefix} *sᴘᴏɪʟᴇʀ*
> ┃✯│➣ ${prefix} *sᴘᴏɪʟᴇʀ2*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭═══〘 *ʀᴀɴᴅᴏᴍ/ᴇᴍᴏᴊɪ ᴍᴇɴᴜ* 〙═══⊷❍
> ┃✯│→ *\`ʀᴀɴᴅᴏᴍ\`*
> ┃✯│➣ ${prefix} *ᴄʜɪʟʟ*
> ┃✯│➣ ${prefix} *ᴀɢᴇ*
> ┃✯│➣ ${prefix} *ᴀʟᴘʜᴀ*
> ┃✯│➣ ${prefix} *ᴀɴɢᴇʟ*
> ┃✯│➣ ${prefix} *ʙᴏss*
> ┃✯│➣ ${prefix} *ᴄᴀʟᴍ*
> ┃✯│➣ ${prefix} *ᴄᴏᴏʟ*
> ┃✯│➣ ${prefix} *ᴅᴇᴇᴘ*
> ┃✯│➣ ${prefix} *ᴇᴍᴘɪʀᴇ*
> ┃✯│➣ ${prefix} *ғᴏᴄᴜs*
> ┃✯│➣ ${prefix} *ɢʀɪɴᴅ*
> ┃✯│➣ ${prefix} *ʜᴜsᴛʟᴇ*
> ┃✯│➣ ${prefix} *ᴋɪɴɢ*
> ┃✯│➣ ${prefix} *ᴋɴɪɢʜᴛ*
> ┃✯│➣ ${prefix} *ʟᴇɢᴇɴᴅ*
> ┃✯│➣ ${prefix} *ᴍᴏᴏᴅ*
> ┃✯│➣ ${prefix} *ᴍᴏᴏɴ*
> ┃✯│➣ ${prefix} *ᴍʏᴛʜ*
> ┃✯│➣ ${prefix} *ᴘʜᴀɴᴛᴏᴍ*
> ┃✯│➣ ${prefix} *ᴘʀᴏ-ʙɪᴏ*
> ┃✯│➣ ${prefix} *ᴄʏʙᴇʀ-ʙɪᴏ*
> ┃✯│➣ ${prefix} *sɪɢᴍᴀ*
> ┃✯│➣ ${prefix} *sᴘᴇᴄᴛʀᴇ*
> ┃✯│➣ ${prefix} *sᴜᴘᴇʀᴍᴀɴ*
> ┃✯│➣ ${prefix} *ᴛʜʀᴏɴᴇ*
> ┃✯│➣ ${prefix} *ᴠɪʙᴇ*
> ┃✯│➣ ${prefix} *ᴡᴀʀʀɪᴏʀ*
> ┃✯│➣ ${prefix} *ᴡɪɴɴᴇʀ*
> ┃✯│➣ ${prefix} *ᴡʀᴀɪᴛʜ*
> ┃✯│┇ │
> ┃✯│→ *\`ᴇᴍᴏᴊɪ / ғᴇᴇʟɪɴɢs\`*
> ┃✯│➣ ${prefix} *ᴇᴍᴏᴊɪ*
> ┃✯│➣ ${prefix} *ᴇᴍᴏᴊɪᴍɪx2*
> ┃✯│➣ ${prefix} *ᴀsᴍʀ*
> ┃✯│➣ ${prefix} *ᴀsᴋ-ɢʜᴏsᴛ*
> ┃✯│➣ ${prefix} *ᴀsᴛʀᴏʟᴏɢʏ*
> ┃✯│➣ ${prefix} *ʜᴏʀᴏsᴄᴏᴘᴇ*
> ┃✯│➣ ${prefix} *ʜᴏʀᴏ2*
> ┃✯│➣ ${prefix} *ᴍᴇᴅɪᴛᴀᴛᴇ*
> ┃✯│➣ ${prefix} *ᴍɪᴅɴɪɢʜᴛ*
> ┃✯│➣ ${prefix} *ɴɪɢʜᴛ-ᴍᴏᴅᴇ*
> ┃✯│➣ ${prefix} *ᴅᴀʀᴋ-ᴍᴏᴏᴅ*
> ┃✯│➣ ${prefix} *ᴅᴀʀᴋ-ᴍᴏᴅᴇ*
> ┃✯│➣ ${prefix} *ʟɪɢʜᴛ-ᴍᴏᴏᴅ*
> ┃✯│➣ ${prefix} *ʜᴏʀʀᴏʀ*
> ┃✯│➣ ${prefix} *ᴄᴜʀsᴇᴅ*
> ┃✯│➣ ${prefix} *ᴍᴇʟʟᴏ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ┃✯│➣ ${prefix} *ᴄʜɪʟʟ-ᴘғᴘ*
> ┃✯│➣ ${prefix} *ᴘʜɪsʜᴄʜᴇᴄᴋ*
> ┃✯│➣ ${prefix} *ᴛʀᴀᴄᴋ*
> ┃✯│➣ ${prefix} *ᴡᴇᴀᴛʜᴇʀ2*
> ┃✯│➣ ${prefix} *ᴡᴇᴀᴛʜᴇʀ*
> ┃✯│➣ ${prefix} *ᴄᴀʟᴄᴜʟᴀᴛᴇ*
> ┃✯│➣ ${prefix} *ᴄᴀʟᴄ2*
> ┃✯│➣ ${prefix} *ᴀɴɪᴍᴇ-sᴇᴀʀᴄʜ*
> ┃✯│➣ ${prefix} *ᴍᴀᴛʜ*
> ┃✯│➣ ${prefix} *ᴅᴀʀᴋᴡᴇʙ-ᴄʜᴇᴄᴋ*
> ┃✯│➣ ${prefix} *ᴅᴅᴏs-ᴄʜᴇᴄᴋ*
> ┃✯│➣ ${prefix} *ᴅᴀɪʟʏᴍᴏᴛɪᴏɴ*
> ┃✯│➣ ${prefix} *ᴄʜᴀɴɴᴇʟ*
> ╭════〘 *ᴏᴛʜᴇʀs ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`ᴏᴛʜᴇʀ ᴄᴏᴍᴍᴀɴᴅs\`*
> ┃✯│➣ ${prefix} *ᴏᴛʜᴇʀs-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ɢᴇɴᴇʀᴀʟ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ᴄʟᴇᴀɴ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ᴄʏʙᴇʀ-ᴄᴏʀᴇ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ᴇxᴛʀᴀ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ᴍɪsᴄ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *sʏsᴛᴇᴍ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ᴜᴛɪʟɪᴛʏ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *sᴇᴀʀᴄʜ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *sᴇᴀʀᴄʜ2*
> ┃✯│➣ ${prefix} *ᴡʜᴀᴛsᴀᴘᴘ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ɢʜᴏsᴛ-ᴍᴇɴᴜ*
> ┃✯│➣ ${prefix} *ɢʜᴏsᴛ-ᴡᴀʟʟ*
> ┃✯│➣ ${prefix} *ᴍᴇɴᴜ-sᴛʏʟᴇ*
> ┃✯│➣ ${prefix} *ᴘʀᴏғɪʟᴇ2*
> ┃✯│➣ ${prefix} *ᴀᴅᴅᴠᴏɪᴄᴇ*
> ┃✯│➣ ${prefix} *ᴀʟʟᴏᴡ*
> ┃✯│➣ ${prefix} *ᴅᴇʟᴀʟʟᴏᴡ*
> ┃✯│➣ ${prefix} *ᴄᴀʟʟʙʟᴏᴄᴋ*
> ┃✯│➣ ${prefix} *ᴄᴀʟʟʙʟᴏᴄᴋ2*
> ┃✯│➣ ${prefix} *ᴛᴏɢsᴛᴀᴛᴜs*
> ┃✯│➣ ${prefix} *sᴛᴀᴛᴜs*
> ┃✯│➣ ${prefix} *sᴛᴀᴛᴜssᴀᴠᴇʀ*
> ┃✯│➣ ${prefix} *ɢʟᴏʙᴀʟsᴛᴀᴛᴜs*
> ┃✯│➣ ${prefix} *sᴛᴏʀʏ*
> ┃✯│➣ ${prefix} *sᴛᴏʀʏ2*
> ┃✯│➣ ${prefix} *ʙᴜɢ-ʀᴇᴘᴏʀᴛ*
> ┃✯│➣ ${prefix} *ʙᴇʟᴏᴡ*
> ┃✯│➣ ${prefix} *ᴄɴᴛᴅ*
> ┃✯│➣ ${prefix} *ᴄᴏᴠᴇʀ*
> ┃✯│➣ ${prefix} *ᴄᴀᴛᴀʟᴏɢ*
> ┃✯│➣ ${prefix} *ᴄᴀʀᴘᴀʀᴋ*
> ┃✯│➣ ${prefix} *ᴄʜᴏʀᴜs*
> ┃✯│➣ ${prefix} *ᴅɪғғ*
> ┃✯│➣ ${prefix} *ᴅɪsᴄɪᴘʟɪɴᴇ*
> ┃✯│➣ ${prefix} *ғʀᴇɴ*
> ┃✯│➣ ${prefix} *ɢᴇᴛʙᴏᴛ*
> ┃✯│➣ ${prefix} *ɢᴇᴛsᴛɪᴄᴋ*
> ┃✯│➣ ${prefix} *ɢɪғ*
> ┃✯│➣ ${prefix} *ɪᴍᴀɢᴇ*
> ┃✯│➣ ${prefix} *ɪᴍɢ*
> ┃✯│➣ ${prefix} *ɪɴᴛᴇʀᴘ*
> ┃✯│➣ ${prefix} *ᴊᴇᴛ*
> ┃✯│➣ ${prefix} *ʟ*
> ┃✯│➣ ${prefix} *ᴘʜᴏᴛᴏ*
> ┃✯│➣ ${prefix} *ʀᴀɪɴ-sᴏᴜɴᴅ*
> ┃✯│➣ ${prefix} *ʀᴀᴛᴇ*
> ┃✯│➣ ${prefix} *ʀᴇᴅ*
> ┃✯│➣ ${prefix} *s2*
> ┃✯│➣ ${prefix} *sʀ*
> ┃✯│➣ ${prefix} *ᴛᴀᴋᴇ*
> ┃✯│➣ ${prefix} *ᴛᴏʟᴏʀ*
> ┃✯│➣ ${prefix} *ᴛʀᴀᴠᴀ*
> ┃✯│➣ ${prefix} *ᴛᴜᴘᴀɪ*
> ┃✯│➣ ${prefix} *ᴠɪʀᴛᴜᴀʟ-ᴍᴇ*
> ┃✯│➣ ${prefix} *ᴡᴀʟʟ2*
> ┃✯│➣ ${prefix} *ᴡᴀʟʟᴘᴀᴘᴇʀ*
> ┃✯│➣ ${prefix} *ᴡᴀʟʟᴘᴀᴘᴇʀ2*
> ┃✯│➣ ${prefix} *ᴡᴀɴᴛᴇᴅ*
> ┃✯│➣ ${prefix} *ᴡʜɪᴛᴇ-ɴᴏɪsᴇ*
> ┃✯│➣ ${prefix} *ʙᴀɴɴᴇʀ2*
> ┃✯│➣ ${prefix} *ᴀᴘᴋ*
> ┃✯│➣ ${prefix} *ᴀᴘᴋ3*
> ┃✯│➣ ${prefix} *ᴀᴠɪᴍɪx*
> ┃✯│➣ ${prefix} *ᴀᴠᴍɪx*
> ┃✯│➣ ${prefix} *ᴠᴍɪx*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍
> *© ᴘᴏᴡᴇʀᴇᴅ ʙʏ _sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ_*`;
const contextInfo={isForwarded:true,forwardingScore:999,forwardedNewsletterMessageInfo:{newsletterJid:jid,newsletterName:"sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ",serverMessageId:145}};
try{if(incoming?.key){for(const e of ["⏳️","🎗"]){try{await sock.sendMessage(chatId,{react:{text:e,key:incoming.key}});await sleep(300)}catch{}}}}catch{}
try{const img=await getMenuImage();if(img){await sock.sendMessage(chatId,{image:img,caption:menu,contextInfo},{quoted:quotedMsg});return}}catch{}
try{await sock.sendMessage(chatId,{text:menu,contextInfo},{quoted:quotedMsg});return}catch{}
try{await sock.sendMessage(chatId,{text:menu},{quoted:quotedMsg})}catch{}
}catch(e){try{await sock.sendMessage(chatId,{text:"STORM CYBER MD MENU - try again"},{quoted:quotedMsg})}catch{}}
}
}
}
