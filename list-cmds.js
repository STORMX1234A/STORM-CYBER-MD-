import fs from 'fs'
import path from 'path'

const dir = './commands'
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()

let all = []

for (const file of files) {
  const code = fs.readFileSync(path.join(dir, file), 'utf8')
  // name: "xxx" or name:'xxx'
  const nameMatch = code.match(/name\s*:\s*["'`]([^"'`]+)["'`]/)
  const aliasMatch = code.match(/alias\s*:\s*\[([^\]]*)\]/)
  let aliases = []
  if (aliasMatch && aliasMatch[1].trim()) {
    aliases = [...aliasMatch[1].matchAll(/["'`]([^"'`]+)["'`]/g)].map(m => m[1])
  }
  if (nameMatch) {
    all.push({ name: nameMatch[1], aliases, file })
  } else {
    console.log(`NO NAME FOUND IN: ${file}`)
  }
}

all.sort((a,b) => a.name.localeCompare(b.name))

console.log(`\n=== TOTAL FILES: ${files.length} ===`)
console.log(`=== TOTAL COMMANDS: ${all.length} ===\n`)

for (const c of all) {
  if (c.aliases.length) console.log(`${c.name}  (alias: ${c.aliases.join(', ')})`)
  else console.log(`${c.name}`)
}

console.log(`\n=== COPY PASTE LIST (name only) ===\n`)
console.log(all.map(c => c.name).join('\n'))
