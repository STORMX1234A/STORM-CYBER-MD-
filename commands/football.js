function toSmallCaps(t){
 const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
 return t.toLowerCase().split('').map(c=>m[c]||c).join('')
}
const SC = toSmallCaps

// ESPN free scoreboard - no API key needed
const LEAGUES = {
  epl: 'eng.1', premier: 'eng.1', england: 'eng.1',
  laliga: 'esp.1', spain: 'esp.1',
  seriea: 'ita.1', italy: 'ita.1',
  bundesliga: 'ger.1', germany: 'ger.1',
  ligue1: 'fra.1', france: 'fra.1',
  ucl: 'uefa.champions', champions: 'uefa.champions',
  uel: 'uefa.europa', europa: 'uefa.europa',
  eredivisie: 'ned.1', portugal: 'por.1',
  mls: 'usa.1', saudi: 'ksa.1',
  worldcup: 'fifa.world',
}
const LEAGUE_NAMES = { 'eng.1':'🏴󐁧󐁢󐁥󐁮󐁧󐁿 Premier League','esp.1':'🇪🇸 La Liga','ita.1':'🇮🇹 Serie A','ger.1':'🇩🇪 Bundesliga','fra.1':'🇫🇷 Ligue 1','uefa.champions':'⭐ Champions League','uefa.europa':'🟠 Europa League','ned.1':'🇳🇱 Eredivisie','por.1':'🇵🇹 Primeira Liga','usa.1':'🇺🇸 MLS','ksa.1':'🇸🇦 Saudi Pro League' }

async function getScoreboard(league, date){
  let url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/scoreboard`
  if(date) url += `?dates=${date}` // YYYYMMDD
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })
  return await r.json()
}

function fmtMatch(ev){
  const comp = ev.competitions?.[0] || {}
  const home = comp.competitors?.find(c=>c.homeAway==='home')
  const away = comp.competitors?.find(c=>c.homeAway==='away')
  const status = comp.status?.type?.state || ''
  const clock = comp.status?.displayClock || ''
  const detail = comp.status?.type?.detail || ''
  const period = comp.status?.period || 0
  const homeScore = home?.score ?? '-'
  const awayScore = away?.score ?? '-'
  const homeScorers = comp.details?.filter(d=>d.team?.id===home?.id && d.type?.id==='70') || []
  const awayScorers = comp.details?.filter(d=>d.team?.id===away?.id && d.type?.id==='70') || []

  let timeStr = ''
  if(status==='in') timeStr = `🔴 LIVE ${clock ? clock+"'" : detail} ${period===1?'• 1ST':period===2?'• 2ND':''}`
  else if(status==='pre') timeStr = `⏰ ${detail}`
  else if(status==='post') timeStr = `✅ FT - ${detail}`
  else timeStr = detail

  let line = `${timeStr}\n${home?.team?.displayName || '?'} ${homeScore} - ${awayScore} ${away?.team?.displayName || '?'}`

  // Scorers
  const allGoals = [...homeScorers, ...awayScorers].sort((a,b)=>(a.clock?.displayValue||0)-(b.clock?.displayValue||0))
  if(allGoals.length){
    line += `\n⚽ ${SC('goals')}:`
    for(const g of allGoals){
      const scorer = g.athletesInvolved?.[0]?.displayName || 'Unknown'
      const teamShort = g.team?.shortDisplayName || ''
      line += `\n  ${g.clock?.displayValue || ''}' ${scorer} (${teamShort})${g.ownGoal?' [OG]':''}${g.penaltyKick?' [PEN]':''}`
    }
  }
  // Red cards
  const reds = comp.details?.filter(d=>d.type?.id==='93') || []
  if(reds.length){
    line += `\n🟥 ${reds.map(r=>r.athletesInvolved?.[0]?.displayName).join(', ')}`
  }
  return line
}

export default {
  name: 'football',
  aliases: ['soccer','live','scores','match','fixture'],
  description: 'Football updates - live, fixtures, results, standings',

  execute: async (sock, m, args) => {
    try {
      const sub = (args[0] || 'live').toLowerCase()
      const rest = args.slice(1).join(' ')
      const today = new Date()
      const yyyymmdd = `${today.getFullYear()}${String(today.getMonth()+1).padStart(2,'0')}${String(today.getDate()).padStart(2,'0')}`

      // HELP
      if(sub==='help' || sub==='menu'){
        return m.reply(
`${SC('football updates')}\n\n`+
`⚽ ${SC('live commands')}:\n`+
`• .football - ${SC('live now all leagues')}\n`+
`• .football live epl - ${SC('live premier league')}\n`+
`• .football today - ${SC("today's fixtures")}\n`+
`• .football tomorrow - ${SC("tomorrow's fixtures")}\n`+
`• .football results - ${SC("yesterday results")}\n`+
`• .football standings epl - ${SC('league table')}\n`+
`• .football scorers epl - ${SC('top scorers')}\n`+
`• .football team arsenal - ${SC('team fixtures + results')}\n\n`+
`${SC('leagues')}: epl, laliga, seriea, bundesliga, ligue1, ucl, uel, mls, saudi`
        )
      }

      // STANDINGS
      if(sub==='standings' || sub==='table'){
        const league = LEAGUES[rest.toLowerCase()] || 'eng.1'
        const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/standings`)
        const j = await r.json()
        const rows = j.children?.[0]?.standings?.entries || []
        if(!rows.length) return m.reply(SC('no standings found'))
        let out = `${LEAGUE_NAMES[league]||league} - ${SC('standings')}\n\n`
        out += `${SC('pos team p w d l gd pts')}\n`
        rows.slice(0,10).forEach((e,i)=>{
          const s = e.stats?.reduce((a,x)=>({...a,[x.name]:x.displayValue}),{})
          out += `${i+1}. ${e.team?.shortDisplayName} ${s.gamesPlayed||0} ${s.wins||0} ${s.ties||0} ${s.losses||0} ${s.pointDifferential||0} ${s.points||0}\n`
        })
        return m.reply(out)
      }

      // TOP SCORERS
      if(sub==='scorers' || sub==='topsorer'){
        const league = LEAGUES[rest.toLowerCase()] || 'eng.1'
        const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/leaders?lang=en`)
        const j = await r.json()
        const leaders = j.leaders?.find(l=>l.name==='goals')?.leaders || []
        if(!leaders.length) return m.reply(SC('no scorers found'))
        let out = `${LEAGUE_NAMES[league]||league} - ⚽ ${SC('top scorers')}\n\n`
        leaders.slice(0,10).forEach((p,i)=>{
          out += `${i+1}. ${p.athlete?.displayName} (${p.team?.shortDisplayName}) - ${p.value} ${SC('goals')}\n`
        })
        return m.reply(out)
      }

      // TEAM SEARCH - fixtures + results
      if(sub==='team'){
        if(!rest) return m.reply(SC('usage: .football team arsenal'))
        const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/teams?limit=1000`)
        // Fallback: search via TheSportsDB
        const s = await fetch(`https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=${encodeURIComponent(rest)}`)
        const sj = await s.json()
        const team = sj.teams?.[0]
        if(!team) return m.reply(SC('team not found'))
        const ev = await fetch(`https://www.thesportsdb.com/api/v1/json/3/eventsnext.php?id=${team.idTeam}`)
        const evj = await ev.json()
        const last = await fetch(`https://www.thesportsdb.com/api/v1/json/3/eventslast.php?id=${team.idTeam}`)
        const lastj = await last.json()
        let out = `⚽ ${team.strTeam} (${team.strLeague})\n🏟️ ${team.strStadium || ''}\n\n${SC('last results')}:\n`
        lastj.results?.slice(0,3).forEach(e=>{
          out += `${e.dateEvent} - ${e.strHomeTeam} ${e.intHomeScore}-${e.intAwayScore} ${e.strAwayTeam}\n`
        })
        out += `\n${SC('next fixtures')}:\n`
        evj.events?.slice(0,3).forEach(e=>{
          out += `${e.dateEvent} ${e.strTime||''} - ${e.strHomeTeam} vs ${e.strAwayTeam} (${e.strLeague})\n`
        })
        return m.reply(out)
      }

      // LIVE / TODAY / TOMORROW / RESULTS
      let date = null, title = ''
      if(sub==='today'){ date=yyyymmdd; title=`📅 ${SC("today's fixtures")}` }
      else if(sub==='tomorrow'){ const d=new Date(Date.now()+86400000); date=`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`; title=`📅 ${SC('tomorrow')}` }
      else if(sub==='results' || sub==='yesterday'){ const d=new Date(Date.now()-86400000); date=`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`; title=`✅ ${SC('results')}` }
      else if(sub==='live'){ title=`🔴 ${SC('live now')}` }
      else if(LEAGUES[sub]){ // .football epl
        const league = LEAGUES[sub]
        const j = await getScoreboard(league, null)
        if(!j.events?.length) return m.reply(SC('no matches found'))
        let out = `${LEAGUE_NAMES[league]} - ${SC('live / today')}\n\n`
        j.events.slice(0,15).forEach(ev=>{ out += fmtMatch(ev)+`\n\n` })
        return m.reply(out.trim())
      } else { title=`🔴 ${SC('live now')}` }

      // League filter if given: .football live epl
      const leagueFilter = LEAGUES[(rest||args[1]||'').toLowerCase()] || LEAGUES[(args[0]==='live'?args[1]:'')?.toLowerCase()] || null
      const leaguesToCheck = leagueFilter ? [leagueFilter] : ['eng.1','esp.1','ita.1','ger.1','fra.1','uefa.champions','ned.1','por.1','usa.1','ksa.1']

      let allEvents = []
      for(const lg of leaguesToCheck){
        try{
          const j = await getScoreboard(lg, date)
          if(j.events?.length) allEvents.push({ league: lg, events: j.events })
        }catch{}
      }

      if(!allEvents.length || allEvents.every(x=>!x.events.length)){
        return m.reply(`${SC('no matches right now')}\n${SC('try')} .football today`)
      }

      let out = `${title}\n\n`
      for(const {league, events} of allEvents){
        // For live, only show live + upcoming today
        let evs = events
        if(sub==='live') evs = events.filter(e=>e.competitions?.[0]?.status?.type?.state==='in' || e.competitions?.[0]?.status?.type?.state==='pre')
        if(!evs.length) continue
        out += `━━ ${LEAGUE_NAMES[league]||league} ━━\n\n`
        evs.slice(0,10).forEach(ev=>{ out += fmtMatch(ev)+`\n\n` })
      }
      if(out.trim()===title) return m.reply(SC('no live matches right now - try .football today'))
      return m.reply(out.trim())

    } catch(e){
      console.log('[FOOTBALL]', e)
      return m.reply(`${SC('failed to load football updates')}: ${e.message}`)
    }
  }
}
