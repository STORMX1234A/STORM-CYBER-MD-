import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { getCommandFiles } from './lib/loader.js'

const require = createRequire(import.meta.url)
const files = getCommandFiles()
const primaries = new Map()
const aliases = []
const conflicts = []

for (let i = 0; i < files.length; i++) {
  const file = files[i]

  try {
    const mod = file.endsWith('.cjs')
      ? require(file)
      : await import(`${pathToFileURL(file).href}?stormClean=${i}`)

    const exported = mod?.default || mod
    const list = Array.isArray(exported) ? exported : [exported]

    for (const plugin of list) {
      if (!plugin || typeof plugin !== 'object' ||
          !plugin.name || typeof plugin.execute !== 'function') continue

      const name = String(plugin.name).toLowerCase().trim()
      if (!name) continue

      if (primaries.has(name)) continue
      primaries.set(name, file)

      const names = [
        ...(Array.isArray(plugin.aliases) ? plugin.aliases : []),
        ...(Array.isArray(plugin.alias) ? plugin.alias : [])
      ]

      for (const alias of names) {
        const value = String(alias || '').toLowerCase().trim()
        if (value) aliases.push({ name: value, file })
      }
    }
  } catch (error) {
    console.log('[IMPORT ERROR]', file, error.message)
  }
}

const owners = new Set()
for (const entry of aliases) {
  if (primaries.has(entry.name) || owners.has(entry.name)) {
    conflicts.push(entry)
  } else {
    owners.add(entry.name)
  }
}

const removeByFile = new Map()

for (const item of conflicts) {
  if (!removeByFile.has(item.file)) {
    removeByFile.set(item.file, new Set())
  }
  removeByFile.get(item.file).add(item.name)
}

function splitItems(body) {
  const items = []
  let start = 0
  let quote = null
  let escaped = false

  for (let i = 0; i < body.length; i++) {
    const c = body[i]

    if (quote) {
      if (escaped) escaped = false
      else if (c === '\\') escaped = true
      else if (c === quote) quote = null
    } else if (c === "'" || c === '"') {
      quote = c
    } else if (c === ',') {
      items.push(body.slice(start, i))
      start = i + 1
    }
  }

  items.push(body.slice(start))
  return items
}

const changed = []
const skipped = []
const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
const backupDir = path.join(process.env.HOME, `storm-alias-backup-${timestamp}`)

for (const [file, names] of removeByFile) {
  const original = fs.readFileSync(file, 'utf8')
  let source = original
  const removed = new Set()

  source = source.replace(
    /\b(alias|aliases)\s*:\s*\[([\s\S]*?)\]/g,
    (whole, key, body) => {
      const items = splitItems(body)
      const parsed = items.map(item => {
        const trimmed = item.trim()
        const match = trimmed.match(/^(['"])([\s\S]*)\1$/)
        return match ? { raw: item, value: match[2].toLowerCase().trim() } : null
      })

      if (parsed.some(item => item === null)) return whole

      const kept = []

      for (const item of parsed) {
        if (names.has(item.value)) {
          removed.add(item.value)
        } else {
          kept.push(item.raw.trim())
        }
      }

      if (kept.length === items.length) return whole
      return `${key}: [${kept.join(', ')}]`
    }
  )

  const missing = [...names].filter(name => !removed.has(name))

  if (missing.length) {
    skipped.push({ file, missing })
  }

  if (source !== original) {
    changed.push({ file, original, source })
  }
}

if (!changed.length) {
  console.log('No safely editable alias arrays were found.')
  if (skipped.length) console.log('Some aliases need manual inspection.')
  process.exit(0)
}

fs.mkdirSync(backupDir, { recursive: true })

for (const item of changed) {
  const backup = path.join(backupDir, path.basename(item.file))
  fs.copyFileSync(item.file, backup)
}

for (const item of changed) {
  fs.writeFileSync(item.file, item.source)
}

let failed = []

for (const item of changed) {
  const check = spawnSync(process.execPath, ['--check', item.file], {
    encoding: 'utf8'
  })

  if (check.status !== 0) {
    failed.push({ file: item.file, error: check.stderr || check.stdout })
  }
}

if (failed.length) {
  for (const item of changed) {
    fs.writeFileSync(item.file, item.original)
  }

  console.log('SYNTAX CHECK FAILED. All changed files were restored.')
  for (const item of failed) {
    console.log(item.file)
    console.log(item.error)
  }
  process.exit(1)
}

console.log('===== ALIAS CLEANUP COMPLETE =====')
console.log('Conflicting alias registrations found:', conflicts.length)
console.log('Files changed:', changed.length)
console.log('Syntax checks: PASSED')
console.log('Backups saved in:', backupDir)

if (skipped.length) {
  console.log('\nAliases needing manual inspection:')
  for (const item of skipped) {
    console.log(item.file, '=>', item.missing.join(', '))
  }
}
