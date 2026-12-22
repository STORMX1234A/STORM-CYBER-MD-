import { exec } from 'child_process'
import { promisify } from 'util'
import fs from 'fs'
import path from 'path'
const run = promisify(exec)
function toSC(s){const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('')}
function fmtSize(b){if(b<1024)return b+' B';if(b<1024*1024)return (b/1024).toFixed(1)+' KB';return (b/(1024*1024)).toFixed(2)+' MB'}
function fmtDate(d){return new Date(d).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}
function isIgnored(rel,rules){for(const r of rules){if(!r)continue;let neg=false,pat=r;if(pat.startsWith('!')){neg=true;pat=pat.slice(1)};if(pat.startsWith('/'))pat=pat.slice(1);if(pat.endsWith('/')){if(rel.startsWith(pat)||rel.includes('/'+pat))return !neg};if(pat.includes('*')){const re=new RegExp('^'+pat.replace(/\./g,'\\.').replace(/\*\*/g,'.*').replace(/\*/g,'[^/]*')+'$');if(re.test(rel)||re.test(path.basename(rel)))return !neg}else{if(rel===pat||rel.startsWith(pat+'/')||rel.endsWith('/'+pat)||path.basename(rel)===pat)return !neg}};return false}
function walk(dir,base,rules,out){for(const f of fs.readdirSync(dir,{withFileTypes:true})){if(f.name==='.git')continue;const full=path.join(dir,f.name);const rel=path.relative(base,full).split(path.sep).join('/');if(isIgnored(rel,rules))continue;if(f.isDirectory())walk(full,base,rules,out);else{const st=fs.statSync(full);out.push({rel,size:st.size,mtime:st.mtime,ext:path.extname(f.name)||'no ext'})}}}
export default{
name:'clone',aliases:['repo','clonerepo','gitclone'],
execute:async(sock,m,args)=>{
try{
if(!m.isOwner&&!m.isSubBotOwner)return await sock.sendMessage(m.chat,{text:`🔐 ${toSC("owner only")}`},{quoted:m})
let input=(args[0]||'').trim().replace(/\/$/,'')
if(!input)return await sock.sendMessage(m.chat,{text:`${toSC("usage")}:\n.clone https://github.com/user/repo\n.clone user/repo\n.clone https://github.com/user - ${toSC("list repos")}`},{quoted:m})
// Parse: https://github.com/user/repo OR user/repo OR https://github.com/user
let user='',repo=''
let mm=input.match(/github\.com\/([^\/\s]+)(?:\/([^\/\s]+))?/i)
if(mm){user=mm[1];repo=mm[2]||''}
else if(input.includes('/')){[user,repo]=input.split('/')}
else {user=input;repo=''}
repo=repo.replace(/\.git$/,'')
// PROFILE ONLY - list repos, don't try to clone profile
if(user&&!repo){
await sock.sendMessage(m.chat,{text:`⏳ ${toSC("fetching repos for")} @${user}...`},{quoted:m})
try{
let res=await fetch(`https://api.github.com/users/${user}/repos?per_page=100&sort=updated`,{headers:{'User-Agent':'STORM-BOT'}})
let data=await res.json()
if(!Array.isArray(data)||!data.length)return await sock.sendMessage(m.chat,{text:`❌ ${toSC("no public repos for")} @${user}\n${toSC("check username or repos are private")}`},{quoted:m})
let list=data.map((r,i)=>`${i+1}. 📦 ${r.name}\n   ├ ${r.description||toSC("no description")}\n   ├ ⭐ ${r.stargazers_count} | 🍴 ${r.forks_count} | ${r.language||'?'}\n   ├ 📅 ${fmtDate(r.updated_at)}\n   └ 🔗 ${r.html_url}`).join('\n')
return await sock.sendMessage(m.chat,{text:`👤 @${user} - ${data.length} ${toSC("repos")}:\n\n${list}\n\n${toSC("to clone")}: .clone https://github.com/${user}/<repo>\n\n> ${toSC("powered by storm")} 𝐗`},{quoted:m})
}catch(e){return await sock.sendMessage(m.chat,{text:`❌ ${toSC("failed to fetch")}: ${e.message}`},{quoted:m})}
}
let url=`https://github.com/${user}/${repo}`
let name=`${user}-${repo}`
let dest=path.join(process.cwd(),'clones',name)
await sock.sendMessage(m.chat,{text:`⏳ ${toSC("cloning")} ${name}...`},{quoted:m})
try{await run(`rm -rf "${dest}"`)}catch{}
try{await run(`git clone --depth 1 "${url}.git" "${dest}"`,{timeout:120000})}catch(e){return await sock.sendMessage(m.chat,{text:`❌ ${toSC("clone failed")}\n${toSC("repo")}: ${url}\n${toSC("does this repo exist? try")} .clone https://github.com/${user} ${toSC("to list repos")}`},{quoted:m})}
let gitignorePath=path.join(dest,'.gitignore')
let gitignoreRaw=fs.existsSync(gitignorePath)?fs.readFileSync(gitignorePath,'utf8'):''
let rules=gitignoreRaw.split('\n').map(l=>l.trim()).filter(l=>l&&!l.startsWith('#'))
let files=[];walk(dest,dest,rules,files);files.sort((a,b)=>a.rel.localeCompare(b.rel))
let totalSize=files.reduce((a,f)=>a+f.size,0)
let extCount={};for(const f of files)extCount[f.ext]=(extCount[f.ext]||0)+1
let extLine=Object.entries(extCount).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,v])=>`${k}: ${v}`).join(' | ')
let readme=fs.existsSync(path.join(dest,'README.md'))?'✅':'❌'
let pkg='❌';try{let p=JSON.parse(fs.readFileSync(path.join(dest,'package.json'),'utf8'));pkg=`✅ ${p.name||''} v${p.version||''}`}catch{}
let commit='',commitDate='',author='',branch=''
try{let o=await run(`git -C "${dest}" log -1 --format="%H|%ad|%an" --date=iso`);let p=o.stdout.trim().split('|');commit=p[0]?.slice(0,7);commitDate=p[1];author=p[2]}catch{}
try{branch=(await run(`git -C "${dest}" branch --show-current`)).stdout.trim()}catch{}
let st=fs.statSync(dest)
let list=files.slice(0,60).map((f,i)=>`${i+1}. 📄 ${f.rel}\n   ├ ${toSC("size")}: ${fmtSize(f.size)} | ${toSC("date")}: ${fmtDate(f.mtime)} | ${toSC("type")}: ${f.ext}`).join('\n')
if(files.length>60)list+=`\n... + ${files.length-60} ${toSC("more files")}`
let msg=`✅ ${toSC("cloned")}: ${name}\n\n🔗 ${toSC("repo")}: ${url}\n🌿 ${toSC("branch")}: ${branch||'main'}\n📦 ${toSC("folder")}: clones/${name}\n📅 ${toSC("cloned date")}: ${fmtDate(Date.now())}\n📅 ${toSC("folder date")}: ${fmtDate(st.mtime)}\n📅 ${toSC("last commit")}: ${commit||'N/A'} | ${commitDate?fmtDate(commitDate):'N/A'}\n👤 ${toSC("author")}: ${author||'N/A'}\n\n📄 ${toSC("total files")}: ${files.length}\n💾 ${toSC("total size")}: ${fmtSize(totalSize)}\n📂 ${toSC("file types")}: ${extLine||'none'}\n📖 ${toSC("readme")}: ${readme}\n📦 ${toSC("package.json")}: ${pkg}\n\n🚫 ${toSC("gitignore")}: ${rules.length?rules.length+' '+toSC("rules"):'none'}\n${rules.length?rules.map(r=>'• '+r).join('\n'):toSC("no gitignore file found")}\n\n📋 ${toSC("files list")} (${toSC("gitignore respected")}):\n${list||toSC("empty repo")}\n\n> ${toSC("powered by storm")} 𝐗`
if(msg.length>4000){await sock.sendMessage(m.chat,{text:msg.slice(0,4000)},{quoted:m});await sock.sendMessage(m.chat,{text:msg.slice(4000)})}else await sock.sendMessage(m.chat,{text:msg},{quoted:m})
}catch(e){await sock.sendMessage(m.chat,{text:`❌ ${e.message}`},{quoted:m})}
}}
