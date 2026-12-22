import fs from 'node:fs'
import path from 'node:path'

const ROOTS = ['whatsapp', 'commands', 'plugins', 'src']
const SC_FUNCS = ['toSC', 'toSmallCaps', 'toSmall', 'format', 'sc(', 'smallCaps']

// Walk all .js files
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
// fallback: if no root found, scan whole project (skip node_modules)
if (!files.length) walk('.', files)
files = files.filter(f => !f.includes('node_modules') && !f.includes('.backup'))

let bad = 0, total = 0, noQuote = 0

for (const file of files) {
  const code = fs.readFileSync(file, 'utf8')
  const lines = code.split('\n')

  lines.forEach((line, idx) => {
    // Only lines that actually send a reply to user
    if (!/(sendMessage|ctx\.reply|replyWith|sendPhoto|answerCbQuery)/.test(line)) return
    if (/console\.(log|warn|error)/.test(line)) return

    // Extract string literals in this line (backtick + quote)
    const strs = [...line.matchAll(/[`'"]([^`'"]+)[`'"]/g)].map(m => m[1])
    for (const s of strs) {
      // Skip URLs, ids, file paths, code
      if (/https?:|@s\.whatsapp|@g\.us|\.json|\.js|@lid|database\//.test(s)) continue
      if (!/[A-Z]/.test(s)) continue

      // Already wrapped in SC func? check line + previous 2 lines
      const ctxLines = lines.slice(Math.max(0, idx - 2), idx + 1).join('\n')
      const hasSC = SC_FUNCS.some(f => ctxLines.includes(f))

      // Does this send have quoted: m / quoted: ctx ?
      const hasQuote = /quoted\s*:/.test(line) || /quoted\s*:/.test(lines[idx + 1] || '') || /quoted\s*:/.test(lines[idx + 2] || '')

      total++
      if (!hasSC) {
        bad++
        console.log(`\n❌ NOT SC  ${file}:${idx + 1}`)
        console.log(`   ${line.trim().slice(0, 180)}`)
      }
      if (!hasQuote && /sendMessage|ctx\.reply/.test(line)) {
        noQuote++
        console.log(`\n⚠️ NO REPLY-TO-CMD  ${file}:${idx + 1}`)
        console.log(`   ${line.trim().slice(0, 180)}`)
      }
    }
  })

  // File has NO toSC at all but sends messages
  if (/sendMessage|ctx\.reply/.test(code) && !SC_FUNCS.some(f => code.includes(f))) {
    console.log(`\n🚨 NO SC FUNCTION AT ALL: ${file}`)
  }
}

console.log(`\n================ SCAN DONE ================`)
console.log(`Files scanned: ${files.length}`)
console.log(`Uppercase strings checked: ${total}`)
console.log(`NOT SC replies: ${bad}`)
console.log(`Missing quoted: m: ${noQuote}`)
console.log(`===========================================`)
