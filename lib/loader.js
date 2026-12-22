import fs from 'fs'
import path from 'path'
import { createRequire } from 'module'
import { fileURLToPath, pathToFileURL } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const COMMANDS_DIR = path.join(__dirname, '../commands')
const require = createRequire(import.meta.url)

const commands = new Map()
const plugins = new Map()
const categories = new Map()
const commandSources = new Map()


let importGeneration = 0

function walk(dir) {
  if (!fs.existsSync(dir)) return []

  let files = []

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)

    if (entry.isDirectory()) {
      files.push(...walk(fullPath))
    } else if (
      entry.name.endsWith('.js') || entry.name.endsWith('.cjs')
    ) {
      files.push(fullPath)
    }
  }

  return files.sort()
}

export function getCommandFiles() {
  return walk(COMMANDS_DIR)
}

async function importCommand(file) {
  if (file.endsWith('.cjs')) {
    try {
      delete require.cache[require.resolve(file)]
    } catch {}

    return require(file)
  }

  const version = ++importGeneration

  return import(`${pathToFileURL(file).href}?stormReload=${version}`)
}

function describeFile(file) {
  return path.relative(process.cwd(), file)
}

function replaceMap(target, source) {
  target.clear()

  for (const [key, value] of source) {
    target.set(key, value)
  }
}

export async function loadCommands() {
  const files = getCommandFiles()

  const nextCommands = new Map()
  const nextPlugins = new Map()
  const nextCategories = new Map()
  const primarySources = new Map()
  const aliasEntries = []

  const failures = []
  const duplicates = []

  let loaded = 0
  let ignored = 0

  // Load each file independently.
  for (const file of files) {
    try {
      const mod = await importCommand(file)
      const exported = mod?.default || mod
      const list = Array.isArray(exported) ? exported : [exported]

      let validInFile = 0

      for (const plugin of list) {
        if (
          !plugin ||
          typeof plugin !== 'object' ||
          !plugin.name ||
          typeof plugin.execute !== 'function'
        ) {
          continue
        }

        const name = String(plugin.name).toLowerCase().trim()
        if (!name) continue

        // Keep the first primary command. Do not reject every command.
        if (primarySources.has(name)) {
          duplicates.push(
            `"${name}" kept from ${describeFile(primarySources.get(name))}; ignored in ${describeFile(file)}`
          )
          continue
        }

        primarySources.set(name, file)

        plugin.desc =
          plugin.desc ||
          plugin.description ||
          'Storm command'

        nextPlugins.set(name, plugin)
        nextCommands.set(name, plugin)

        const aliases = [
          ...(Array.isArray(plugin.aliases) ? plugin.aliases : []),
          ...(Array.isArray(plugin.alias) ? plugin.alias : [])
        ]

        for (const alias of aliases) {
          const aliasName = String(alias || '').toLowerCase().trim()

          if (aliasName) {
            aliasEntries.push({
              name: aliasName,
              plugin,
              file
            })
          }
        }

        const category =
          plugin.category ||
          path.basename(path.dirname(file)) ||
          'general'

        if (!nextCategories.has(category)) {
          nextCategories.set(category, [])
        }

        nextCategories.get(category).push(plugin)

        loaded++
        validInFile++
      }

      if (!validInFile) ignored++
    } catch (error) {
      failures.push({
        file,
        error: error.message || String(error)
      })
    }
  }

  // Register aliases only after all primary names are known.
  const aliasOwners = new Map()
  let aliasConflicts = 0

  for (const entry of aliasEntries) {
    if (primarySources.has(entry.name)) {
      aliasConflicts++
      continue
    }

    if (aliasOwners.has(entry.name)) {
      aliasConflicts++
      continue
    }

    aliasOwners.set(entry.name, entry.file)
    nextCommands.set(entry.name, entry.plugin)
  }

  // If every file failed, preserve the previous working registry.
  if (loaded === 0 && files.length > 0) {
    console.error('[Loader] No valid commands could be loaded.')
    for (const item of failures) {
      console.error(`[Loader] FAILED: ${describeFile(item.file)}: ${item.error}`)
    }
    throw new Error('No valid commands loaded; previous registry preserved.')
  }

  // Commit all valid commands together.
  replaceMap(commands, nextCommands)
  replaceMap(plugins, nextPlugins)
  replaceMap(categories, nextCategories)
  replaceMap(commandSources, primarySources)

  console.log('\n========== COMMAND REGISTRY UPDATED ==========')
  console.log(`[Loader] Files scanned: ${files.length}`)
  console.log(`[Loader] Primary commands loaded: ${loaded}`)
  console.log(`[Loader] Names and aliases: ${commands.size}`)
  console.log(`[Loader] Files without valid commands: ${ignored}`)
  console.log(`[Loader] Duplicate primary names skipped: ${duplicates.length}`)
  console.log(`[Loader] Files with import errors: ${failures.length}`)

  if (aliasConflicts) {
    console.warn(`[Loader] Duplicate or overridden aliases: ${aliasConflicts} (details hidden).`)
  }

  for (const item of duplicates) {
    console.warn(`[Loader] DUPLICATE: ${item}`)
  }

  for (const item of failures) {
    console.error(`[Loader] FILE ERROR: ${describeFile(item.file)}: ${item.error}`)
  }

  console.log('[Loader] Valid command registry is active.')
  console.log('==============================================\n')

  return loaded
}

export function getCommand(name) {
  return commands.get(String(name || '').toLowerCase().trim())
}

// Private internal lookup: also resolves command aliases.
export function getCommandSource(name) {
  const plugin = getCommand(name)

  if (!plugin) return null

  const primaryName = String(plugin.name || '')
    .toLowerCase()
    .trim()

  return commandSources.get(primaryName) || null
}

export function getAllCommands() {
  return plugins
}

export function getCommandMap() {
  return commands
}

export function getCategories() {
  return categories
}

export function reloadCommands() {
  return loadCommands()
}

export default loadCommands
