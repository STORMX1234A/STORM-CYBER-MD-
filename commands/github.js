'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function fmtDate(d){
  if(!d) return 'none';
  const x = new Date(d);
  return `${String(x.getDate()).padStart(2,'0')}/${String(x.getMonth()+1).padStart(2,'0')}/${x.getFullYear()}`;
}
function timeAgo(d){
  if(!d) return 'none';
  const diff = Date.now() - new Date(d).getTime();
  const days = Math.floor(diff / 86400000);
  if(days < 1) return 'today';
  if(days < 30) return `${days}d ago`;
  if(days < 365) return `${Math.floor(days/30)}mo ago`;
  return `${Math.floor(days/365)}y ${Math.floor((days%365)/30)}mo ago`;
}
export default {
  name: "github",
  description: "Stalk GitHub user - full info + PP",
  aliases: ["gh", "ghstalk", "githubstalk", "stalkgh"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const username = (args[0] || '').trim().replace('@','').replace('https://github.com/','').split('/')[0];
      if(!username) return await sock.sendMessage(chatId, { text: `❌ ${toSC("usage")}: .github <username>\n${toSC("example")}: .github emmyhenz\n${footer}` }, { quoted: m });
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("stalking")} @${username}...` }, { quoted: m });
      const headers = { 'User-Agent': 'StormX-Bot', 'Accept': 'application/vnd.github.v3+json' };
      const uRes = await fetch(`https://api.github.com/users/${username}`, { headers });
      if(uRes.status === 404) return await sock.sendMessage(chatId, { text: `❌ ${toSC("user not found")}: @${username}\n${footer}` }, { quoted: m });
      if(!uRes.ok) throw new Error('GitHub API: ' + uRes.status);
      const u = await uRes.json();
      // Repos
      let repos = [];
      try {
        const rRes = await fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, { headers });
        if(rRes.ok) repos = await rRes.json();
      } catch(_){}
      // Stats
      const totalStars = repos.reduce((a,r) => a + (r.stargazers_count||0), 0);
      const totalForks = repos.reduce((a,r) => a + (r.forks_count||0), 0);
      const totalWatchers = repos.reduce((a,r) => a + (r.watchers_count||0), 0);
      const langs = {};
      repos.forEach(r => { if(r.language) langs[r.language] = (langs[r.language]||0)+1; });
      const topLang = Object.entries(langs).sort((a,b)=>b[1]-a[1])[0]?.[0] || 'none';
      const langList = Object.entries(langs).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([l,c])=>`${l} (${c})`).join(', ') || 'none';
      const topRepos = [...repos].sort((a,b)=> (b.stargazers_count||0)-(a.stargazers_count||0)).slice(0,5);
      const latestRepo = repos[0];
      // Followers sample - check if user follows back? skip
      // Starred count
      let starredCount = 'unknown';
      try {
        const sRes = await fetch(`https://api.github.com/users/${username}/starred?per_page=1`, { headers });
        const link = sRes.headers.get('link');
        if(link){
          const m2 = link.match(/page=(\d+)>; rel="last"/);
          if(m2) starredCount = m2[1];
        } else {
          const s = await sRes.json();
          starredCount = Array.isArray(s) ? s.length : 'unknown';
        }
      } catch(_){}
      const isHireable = u.hireable === true ? '✅ Yes' : u.hireable === false ? '❌ No' : 'none';
      const typeEmoji = u.type === 'Organization' ? '🏢' : '👤';
      const topReposText = topRepos.length
        ? topRepos.map(r => `• ${r.name} - ⭐ ${r.stargazers_count} | 🍴 ${r.forks_count} | ${r.language || 'no lang'}\n  ${r.description ? r.description.slice(0,60) : 'no description'}`).join('\n')
        : '• No public repos';
      const caption =
`${toSC("gh stalk result")}\n\n` +
`🐙 ${toSC("username")}: ${u.login}\n` +
`👤 ${toSC("name")}: ${u.name || 'none'}\n` +
`📝 ${toSC("bio")}: ${u.bio || 'no bio'}\n` +
`🆔 ${toSC("id")}: ${u.id}\n` +
`🏢 ${toSC("company")}: ${u.company || 'none'}\n` +
`📍 ${toSC("location")}: ${u.location || 'none'}\n` +
`🔗 ${toSC("blog")}: ${u.blog || 'none'}\n` +
`📧 ${toSC("email")}: ${u.email || 'hidden'}\n` +
`🐦 ${toSC("twitter")}: ${u.twitter_username ? '@'+u.twitter_username : 'none'}\n` +
`💼 ${toSC("hireable")}: ${isHireable}\n` +
`${typeEmoji} ${toSC("type")}: ${u.type}\n` +
`👥 ${toSC("followers")}: ${u.followers}\n` +
`👣 ${toSC("following")}: ${u.following}\n` +
`⭐ ${toSC("starred")}: ${starredCount}\n` +
`📦 ${toSC("public repos")}: ${u.public_repos}\n` +
`📂 ${toSC("public gists")}: ${u.public_gists}\n` +
`⭐ ${toSC("total stars")}: ${totalStars}\n` +
`🍴 ${toSC("total forks")}: ${totalForks}\n` +
`👀 ${toSC("total watchers")}: ${totalWatchers}\n` +
`💻 ${toSC("top language")}: ${topLang}\n` +
`🛠️ ${toSC("languages")}: ${langList}\n` +
`📅 ${toSC("created")}: ${fmtDate(u.created_at)} (${timeAgo(u.created_at)})\n` +
`🔄 ${toSC("updated")}: ${fmtDate(u.updated_at)} (${timeAgo(u.updated_at)})\n` +
`🆕 ${toSC("latest repo")}: ${latestRepo ? latestRepo.name + ' - ' + fmtDate(latestRepo.updated_at) : 'none'}\n` +
`⭐ ${toSC("top repos")}:\n${topReposText}\n` +
`🔗 ${toSC("link")}: ${u.html_url}\n${footer}`;
      // Send with PP / avatar - if he changed PP, this fetches current one live
      if(u.avatar_url){
        await sock.sendMessage(chatId, { image: { url: u.avatar_url }, caption }, { quoted: m });
      } else {
        await sock.sendMessage(chatId, { text: caption }, { quoted: m });
      }
    } catch(e){
      console.log('[github]', e);
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}: ${String(e.message||e).slice(0,150)}\n${footer}` }, { quoted: m });
    }
  }
};
