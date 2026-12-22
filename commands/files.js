import fs from 'fs'
import path from 'path'
function toSC(s){const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('')}
function fmtSize(b){if(b<1024)return b+' B';if(b<1024*1024)return (b/1024).toFixed(1)+' KB';return (b/(1024*1024)).toFixed(2)+' MB'}
function fmtDate(d){return new Date(d).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}
function isIgnored(rel,rules){
for(const r of rules){if(!r)continue;let neg=false,pat=r;if(pat.startsWith('!')){neg=true;pat=pat.slice(1)};if(pat.startsWith('/'))pat=pat.slice(1);if(pat.endsWith('/')){if(rel.startsWith(pat)||rel.includes('/'+pat))return !neg};if(pat.includes('*')){const re=new RegExp('^'+pat.replace(/\./g,'\\.').replace(/\*\*/g,'.*').replace(/\*/g,'[^/]*')+'$');if(re.test(rel)||re.test(path.basename(rel)))return !neg}else{if(rel===pat||rel.startsWith(pat+'/')||rel.endsWith('/'+pat)||path.basename(rel)===pat)return !neg}}
return false
}
function walk(dir,base,rules,out){for(const f of fs.readdirSync(dir,{withFileTypes:true})){if(f.name==='.git')continue;const full=path.join(dir,f.name);const rel=path.relative(base,full).split(path.sep).join('/');if(isIgnored(rel,rules))continue;if(f.isDirectory())walk(full,base,rules,out);else{const st=fs.statSync(full);out.push({rel,size:st.size,mtime:st.mtime,ext:path.extname(f.name)||'no ext'})}}}
export default{
name:'files',aliases:['list','ls','showfiles','clones'],
execute:async(sock,m,args)=>{
try{
const baseDir=path.join(process.cwd(),'clones')
if(!fs.existsSync(baseDir))return await sock.sendMessage(m.chat,{text:`❌ ${toSC("no clones yet")}\n${toSC("usage")}: .clone https://github.com/user/repo`},{quoted:m})
// No arg = list all cloned repos
if(!args[0]){
let repos=fs.readdirSync(baseDir).filter(d=>fs.statSync(path.join(baseDir,d)).isDirectory())
if(!repos.length)return await sock.sendMessage(m.chat,{text:`❌ ${toSC("no clones yet")}`},{quoted:m})
let txt=`📦 ${toSC("cloned repos")} (${repos.length}):\n\n`+repos.map((r,i)=>{let p=path.join(baseDir,r);let st=fs.statSync(p);return `${i+1}. ${r}\n   ├ ${toSC("date")}: ${fmtDate(st.mtime)}\n   └ ${toSC("use")}: .files ${r}`}).join('\n')+`\n\n> ${toSC("powered by storm")} 𝐗`
return await sock.sendMessage(m.chat,{text:txt},{quoted:m})
}
let q=args.join(' ').toLowerCase()
let repos=fs.readdirSync(baseDir).filter(d=>fs.statSync(path.join(baseDir,d)).isDirectory())
let name=repos.find(r=>r.toLowerCase()===q)||repos.find(r=>r.toLowerCase().includes(q))
if(!name)return await sock.sendMessage(m.chat,{text:`❌ ${toSC("repo not found")}: ${args.join(' ')}\n\n${toSC("cloned")}: ${repos.join(', ')||'none'}`},{quoted:m})
let dest=path.join(baseDir,name)
let gitignorePath=path.join(dest,'.gitignore')
let gitignoreRaw=fs.existsSync(gitignorePath)?fs.readFileSync(gitignorePath,'utf8'):''
let rules=gitignoreRaw.split('\n').map(l=>l.trim()).filter(l=>l&&!l.startsWith('#'))
let files=[];walk(dest,dest,rules,files);files.sort((a,b)=>a.rel.localeCompare(b.rel))
let totalSize=files.reduce((a,f)=>a+f.size,0)
let extCount={};for(const f of files)extCount[f.ext]=(extCount[f.ext]||0)+1
let extLine=Object.entries(extCount).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,v])=>`${k}: ${v}`).join(' | ')
let st=fs.statSync(dest)
let page=parseInt(args[1])||1
let per=60, pages=Math.max(1,Math.ceil(files.length/per))
if(page<1)page=1;if(page>pages)page=pages
let slice=files.slice((page-1)*per,page*per)
let list=slice.map((f,i)=>`${(page-1)*per+i+1}. 📄 ${f.rel}\n   ├ ${toSC("size")}: ${fmtSize(f.size)} | ${toSC("date")}: ${fmtDate(f.mtime)} | ${toSC("type")}: ${f.ext}`).join('\n')
let msg=`📦 ${toSC("repo")}: ${name}\n`+
`📂 ${toSC("folder")}: clones/${name}\n`+
`📅 ${toSC("date")}: ${fmtDate(st.mtime)}\n`+
`📄 ${toSC("total files")}: ${files.length}\n`+
`💾 ${toSC("total size")}: ${fmtSize(totalSize)}\n`+
`📂 ${toSC("file types")}: ${extLine||'none'}\n`+
`🚫 ${toSC("gitignore")}: ${rules.length?rules.length+' '+toSC("rules"):'none'}\n`+
`${rules.length?rules.map(r=>'• '+r).join('\n'):''}\n\n`+
`📋 ${toSC("files")} ${toSC("page")} ${page}/${pages}:\n${list||toSC("empty")}\n\n`+
`${pages>1?`${toSC("next")}: .files ${name} ${page+1}\n`:''}`+
`> ${toSC("powered by storm")} 𝐗`
if(msg.length>4000){await sock.sendMessage(m.chat,{text:msg.slice(0,4000)},{quoted:m});await sock.sendMessage(m.chat,{text:msg.slice(4000)})}
else await sock.sendMessage(m.chat,{text:msg},{quoted:m})
}catch(e){await sock.sendMessage(m.chat,{text:`❌ ${e.message}`},{quoted:m})}
}}
