import fs from 'node:fs'
import path from 'node:path'

const ROOTS = ['whatsapp', 'commands', 'plugins', 'src']
const SC_FUNCS = ['toSC', 'toSmallCaps', 'toSmall', 'format', 'sc(']

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else if (e.name.endsWith('.js')) out.push(p)
  }
  return out
}

let files = []
for (const r of ROOTS) walk(r, files)
if (!files.length) walk('.', files)
files = files.filter(f => !f.includes('node_modules') && !f.includes('.backup'))

const notSC = new Set()
const noQuote = new Set()
const noSCFunc = new Set()

for (const file of files) {
  const code = fs.readFileSync(file, 'utf8')
  const lines = code.split('\n')

  // cmd name = name:"xxx" or name:'xxx' else filename
  const mName = code.match(/name\s*:\s*["']([^"']+)["']/)
  const cmd = mName ? mName[1] : path.basename(file, '.js')

  lines.forEach((line, idx) => {
    if (!/(sendMessage|ctx\.reply|replyWith|sendPhoto|answerCbQuery)/.test(line)) return
    if (/console\.(log|warn|error)/.test(line)) return

    const strs = [...line.matchAll(/[`'"]([^`'"]+)[`'"]/g)].map(x => x[1])
    for (const s of strs) {
      if (/https?:|@s\.whatsapp|@g\.us|\.json|\.js|@lid|database\//.test(s)) continue
      if (!/[A-Z]/.test(s)) continue

      const ctxLines = lines.slice(Math.max(0, idx - 2), idx + 1).join('\n')
      if (!SC_FUNCS.some(f => ctxLines.includes(f))) notSC.add(cmd)

      const hasQuote = /quoted\s*:/.test(line) || /quoted\s*:/.test(lines[idx + 1] || '') || /quoted\s*:/.test(lines[idx + 2] || '')
      if (!hasQuote && /sendMessage|ctx\.reply/.test(line)) noQuote.add(cmd)
    }
  })

  if (/sendMessage|ctx\.reply/.test(code) && !SC_FUNCS.some(f => code.includes(f))) {
    noSCFunc.add(cmd)
  }
}

console.log(`\n❌ NOT SC (${notSC.size}):`)
console.log([...notSC].sort().map(c => `- ${c}`).join('\n') || '- none')

console.log(`\n⚠️ NO REPLY-TO-CMD (${noQuote.size}):`)
console.log([...noQuote].sort().map(c => `- ${c}`).join('\n') || '- none')

console.log(`\n🚨 NO SC FUNCTION AT ALL (${noSCFunc.size}):`)
console.log([...noSCFunc].sort().map(c => `- ${c}`).join('\n') || '- none')

console.log(`\n================ DONE ================`)
console.log(`Files: ${files.length}`)
