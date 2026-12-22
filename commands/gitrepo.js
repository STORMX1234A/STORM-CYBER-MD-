function toSmallCaps(t){
 const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
 return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
const SC = toSmallCaps

function fmtDate(d){
  if(!d) return '-'
  return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
}
function fmtSize(kb){
  if(kb<1024) return `${kb} ${SC('kb')}`
  return `${(kb/1024).toFixed(1)} ${SC('mb')}`
}
function fmtNum(n){
  if(n>=1000) return (n/1000).toFixed(1).replace('.0','')+'ᴋ'
  return String(n)
}
function fileIcon(name){
  if(name.endsWith('.js')) return '🟨'
  if(name.endsWith('.json')) return '📋'
  if(name.endsWith('.md')) return '📝'
  if(name.endsWith('.py')) return '🐍'
  if(name.endsWith('.html')) return '🌐'
  if(name.endsWith('.css')) return '🎨'
  if(name.endsWith('.png')||name.endsWith('.jpg')||name.endsWith('.jpeg')) return '🖼️'
  if(name.endsWith('.mp3')||name.endsWith('.ogg')) return '🎵'
  if(name.endsWith('.mp4')) return '🎬'
  if(name.endsWith('.zip')) return '📦'
  return '📄'
}

async function gh(path){
  const r = await fetch(`https://api.github.com${path}`, { headers: { 'User-Agent': 'WhatsApp-Bot', 'Accept': 'application/vnd.github+json' } })
  if(!r.ok){
    if(r.status===404) throw new Error(SC('repo not found'))
    if(r.status===403) throw new Error(SC('github rate limit - try again in 1 min'))
    throw new Error(`github ${SC('error')} ${r.status}`)
  }
  return await r.json()
}

function parseRepo(input){
  let s = input.trim()
  // remove flags
  s = s.replace(/--files|--readme|--branches|--release/g,'').trim()
  // remove <> from whatsapp link preview
  s = s.replace(/[<>]/g,'').trim()
  // https://github.com/owner/repo.git , / , ? , # 
  let m = s.match(/github\.com\/([^\/\s\?#]+)\/([^\/\s\?#]+)/)
  if(m){
    let owner = m[1], repo = m[2]
    repo = repo.replace(/\.git$/i,'').replace(/\/$/,'')
    return { owner, repo }
  }
  // owner/repo , owner/repo.git
  m = s.match(/^([^\/\s]+)\/([^\/\s]+)$/)
  if(m){
    let owner = m[1], repo = m[2].replace(/\.git$/i,'')
    return { owner, repo }
  }
  return null
}

export default {
  name: 'gitrepo',
  aliases: ['repo','github','git','repocheck'],
  description: SC('check inside a github repo'),

  execute: async (sock, m, args) => {
    try {
      const input = args.join(' ').trim()

      if(!input || input.toLowerCase()==='help'){
        return m.reply(
`${SC('git repo checker')}\n\n`+
`• .gitrepo https://github.com/owner/repo\n`+
`• .gitrepo owner/repo\n`+
`• .gitrepo owner/repo --readme\n`+
`• .gitrepo owner/repo --files\n\n`+
`${SC('example')}: .gitrepo shizukuiroha/storm-cyber-md`
        )
      }

      const showReadme = input.includes('--readme')
      const showFiles = input.includes('--files')
      const showBranches = input.includes('--branches')
      const showRelease = input.includes('--release')
      let parsed = parseRepo(input)

      if(!parsed){
        return m.reply(`${SC('invalid repo')}\n${SC('use')}: .gitrepo owner/repo\n${SC('example')}: .gitrepo shizukuiroha/storm-cyber-md\n${SC('you sent')}: ${input}`)
      }

      await m.reply(`⏳️ ${SC('checking repo...')} ${parsed.owner}/${parsed.repo}`)

      let info
      try {
        info = await gh(`/repos/${parsed.owner}/${parsed.repo}`)
      } catch(e){
        // FALLBACK: search by name - maybe owner typo / case
        try {
          const search = await gh(`/search/repositories?q=${encodeURIComponent(parsed.repo)}&per_page=3`)
          if(search.items?.length){
            const found = search.items[0]
            return m.reply(`${SC('repo not found')}: ${parsed.owner}/${parsed.repo}\n\n${SC('did you mean')}?\n📦 ${found.full_name}\n${SC('try')}: .gitrepo ${found.full_name}`)
          }
        } catch {}
        throw e
      }

      const { owner, repo } = { owner: info.owner.login, repo: info.name }

      let files = []
      try { files = await gh(`/repos/${owner}/${repo}/contents/`) } catch {}

      let langs = {}
      try { langs = await gh(`/repos/${owner}/${repo}/languages`) } catch {}
      const totalLang = Object.values(langs).reduce((a,b)=>a+b,0) || 1
      const langList = Object.entries(langs).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([l,v])=>`${l} ${Math.round(v/totalLang*100)}%`).join(', ') || info.language || '-'

      let contributors = []
      try { contributors = await gh(`/repos/${owner}/${repo}/contributors?per_page=5`) } catch {}

      let lastCommit = null
      try { const c = await gh(`/repos/${owner}/${repo}/commits?per_page=1`); lastCommit = c[0] } catch {}

      let branches = []
      try { branches = await gh(`/repos/${owner}/${repo}/branches?per_page=10`) } catch {}

      let release = null
      try { release = await gh(`/repos/${owner}/${repo}/releases/latest`) } catch {}

      let out = `📦 ${info.full_name}\n`
      if(info.description) out += `${SC(info.description)}\n`
      out += `\n`
      out += `⭐ ${SC('stars')}: ${fmtNum(info.stargazers_count)}  •  🍴 ${SC('forks')}: ${fmtNum(info.forks_count)}\n`
      out += `👁️ ${SC('watchers')}: ${fmtNum(info.watchers_count)}  •  🐛 ${SC('issues')}: ${info.open_issues_count}\n`
      out += `💻 ${SC('language')}: ${SC(langList)}\n`
      out += `📏 ${SC('size')}: ${fmtSize(info.size)}\n`
      out += `🌿 ${SC('default branch')}: ${info.default_branch}  •  🌿 ${SC('branches')}: ${branches.length || '-'}\n`
      out += `📅 ${SC('created')}: ${fmtDate(info.created_at)}\n`
      out += `🔄 ${SC('updated')}: ${fmtDate(info.updated_at)}\n`
      if(info.license) out += `📜 ${SC('license')}: ${SC(info.license.spdx_id || info.license.name)}\n`
      if(info.topics?.length) out += `🏷️ ${info.topics.slice(0,5).map(t=>'#'+SC(t)).join(' ')}\n`
      if(info.homepage) out += `🔗 ${info.homepage}\n`
      if(info.archived) out += `⚠️ ${SC('archived repo')}\n`
      if(info.fork) out += `🍴 ${SC('this is a fork')}\n`

      if(lastCommit){
        out += `\n📝 ${SC('last commit')}:\n`
        out += `${SC(lastCommit.commit?.message?.split('\n')[0]?.slice(0,80) || '')}\n`
        out += `${SC('by')} ${lastCommit.commit?.author?.name} • ${fmtDate(lastCommit.commit?.author?.date)}\n`
      }

      if(contributors.length){
        out += `\n👥 ${SC('top contributors')}: ${contributors.map(c=>c.login).join(', ')}\n`
      }

      if(release && release.tag_name){
        out += `\n🚀 ${SC('latest release')}: ${release.tag_name} - ${SC(release.name || '')}\n`
        out += `${SC('released')}: ${fmtDate(release.published_at)} • ⬇️ ${fmtNum(release.assets?.reduce((a,x)=>a+x.download_count,0) || 0)} ${SC('downloads')}\n`
      }

      if(files.length){
        out += `\n📁 ${SC('inside this repo')} (${files.length} ${SC('items in root')}):\n`
        const folders = files.filter(f=>f.type==='dir')
        const fileList = files.filter(f=>f.type==='file')
        folders.slice(0,15).forEach(f=> out += `  📁 ${f.name}/\n`)
        fileList.slice(0,25).forEach(f=> out += `  ${fileIcon(f.name)} ${f.name} • ${fmtSize(Math.round((f.size||0)/1024))}\n`)
        if(files.length > 40) out += `  ... +${files.length-40} ${SC('more')} - ${SC('use')} --files ${SC('for full list')}\n`
      }

      out += `\n⬇️ ${SC('download zip')}:\nhttps://github.com/${owner}/${repo}/archive/refs/heads/${info.default_branch}.zip\n`
      out += `🔗 ${info.html_url}`

      await m.reply(out)

      if(showReadme){
        try {
          const readme = await gh(`/repos/${owner}/${repo}/readme`)
          const content = Buffer.from(readme.content, 'base64').toString('utf-8').slice(0,2000)
          if(content) await m.reply(`📖 ${SC('readme')}:\n\n${SC(content)}`)
        } catch {}
      }

      if(showBranches && branches.length){
        let b = `🌿 ${SC('branches')}:\n\n`
        branches.forEach(x=> b += `• ${x.name} ${x.name===info.default_branch?`(${SC('default')})`:''}\n`)
        await m.reply(b)
      }

      if(showRelease && release){
        await m.reply(`🚀 ${SC('latest release')}:\n${SC(release.name||'')} - ${release.tag_name}\n${SC(release.body?.slice(0,1000)||'')}\n\n⬇️ ${release.html_url}`)
      }

      if(showFiles){
        try {
          const tree = await gh(`/repos/${owner}/${repo}/git/trees/${info.default_branch}?recursive=1`)
          const paths = tree.tree?.filter(t=>t.type==='blob').map(t=>`${fileIcon(t.path)} ${t.path} (${fmtSize(Math.round((t.size||0)/1024))})`) || []
          let txt = `${info.full_name} - ${SC('full file list')} (${paths.length} ${SC('files')})\n\n` + paths.join('\n')
          await sock.sendMessage(m.chat, { document: Buffer.from(txt), mimetype: 'text/plain', fileName: `${repo}-${SC('files')}.txt` }, { quoted: m })
        } catch {}
      }

    } catch(e){
      console.log('[GITREPO]', e)
      return m.reply(`${SC('failed to check repo')}: ${SC(e.message)}`)
    }
  }
}
