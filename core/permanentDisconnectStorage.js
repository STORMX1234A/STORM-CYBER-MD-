
import fs from 'fs'
import path from 'path'

const ROOT = path.resolve(process.cwd())
const SESSIONS = path.join(ROOT, 'sessions')
const DATABASE = path.join(ROOT, 'database')
const PENDING = path.join(DATABASE, 'permanent-disconnect-pending')
const STORM_AI_BOTS = path.join(DATABASE, 'storm-ai', 'bots')
const STORM_AI_CONVERSATIONS = path.join(DATABASE, 'storm-ai', 'conversations')

const PREFIXES = [
  'ai_history',
  'ai_settings',
  'antibot',
  'antibug',
  'antidelete',
  'antidemote',
  'antigroupmention',
  'antigroupmention_warns',
  'antilink',
  'antilink2',
  'antilink2_warns',
  'antipromote',
  'autokickbot',
  'autoreact',
  'autostatus',
  'autotyping',
  'autoview',
  'automute',
  'callblock',
  'config',
  'grouplock',
  'lang',
  'lastmark',
  'menu_style',
  'mode',
  'online_privacy',
  'presence',
  'prefix',
  'sudo',
  'vip',
  'warnlimit',
  'warns',
  'antigroupstatus'
]

const OWNER_FIELDS = [
  'owner_type',
  'owner_id',
  'server_id',
  'lease_token'
]

function validPhone(value) {
  const digits = String(value || '').replace(/[^0-9]/g, '')
  const phone = digits.startsWith('0')
    ? digits.slice(1)
    : digits

  if (!/^[0-9]{8,15}$/.test(phone)) {
    throw new Error('Invalid phone number')
  }

  return phone
}

function exists(file) {
  try {
    fs.lstatSync(file)
    return true
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}

// Reject paths outside the project and symbolic links.
function assertSafePath(target) {
  const resolved = path.resolve(target)
  const relative = path.relative(ROOT, resolved)

  if (
    relative === '..' ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    throw new Error(`Unsafe path outside project: ${resolved}`)
  }

  let current = ROOT

  const rootStat = fs.lstatSync(ROOT)

  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new Error('Project root is not a safe directory')
  }

  if (!relative) return resolved

  for (const part of relative.split(path.sep)) {
    current = path.join(current, part)

    if (!exists(current)) continue

    const stat = fs.lstatSync(current)

    if (stat.isSymbolicLink()) {
      throw new Error(`Symbolic link rejected: ${current}`)
    }
  }

  return resolved
}

function ensureSafeDirectory(directory) {
  assertSafePath(directory)
  fs.mkdirSync(directory, { recursive: true })
  assertSafePath(directory)

  if (!fs.lstatSync(directory).isDirectory()) {
    throw new Error(`Expected a directory: ${directory}`)
  }
}


const WELCOME_FILE = path.join(DATABASE, 'welcome.json')

function readWelcomeDatabase() {
  assertSafePath(WELCOME_FILE)
  if (!exists(WELCOME_FILE)) return null

  const stat = fs.lstatSync(WELCOME_FILE)
  if (!stat.isFile()) throw new Error('Welcome database is not a regular file')

  const value = JSON.parse(fs.readFileSync(WELCOME_FILE, 'utf8'))
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Welcome database has an invalid structure')
  }
  if (value.bots !== undefined &&
      (!value.bots || typeof value.bots !== 'object' || Array.isArray(value.bots))) {
    throw new Error('Welcome bot settings have an invalid structure')
  }
  return value
}

function writeWelcomeDatabase(db) {
  const temporary = `${WELCOME_FILE}.${process.pid}.${Date.now()}.tmp`
  assertSafePath(WELCOME_FILE)
  assertSafePath(temporary)

  try {
    fs.writeFileSync(temporary, JSON.stringify(db, null, 2), { flag: 'wx' })
    fs.renameSync(temporary, WELCOME_FILE)
  } catch (error) {
    try { fs.rmSync(temporary, { force: true }) } catch {}
    throw error
  }
}

function snapshotWelcomeEntry(phone) {
  const db = readWelcomeDatabase()
  const hadEntry = Boolean(
    db?.bots && Object.prototype.hasOwnProperty.call(db.bots, phone)
  )
  return {
    file_existed: db !== null,
    had_entry: hadEntry,
    entry: hadEntry ? db.bots[phone] : null
  }
}

function removeWelcomeEntry(phone, snapshot) {
  const db = readWelcomeDatabase()
  if (!db) return
  const hasEntry = Boolean(
    db.bots && Object.prototype.hasOwnProperty.call(db.bots, phone)
  )

  if (snapshot.had_entry && !hasEntry) {
    throw new Error('Welcome entry changed during permanent disconnect')
  }
  if (
    snapshot.had_entry &&
    JSON.stringify(db.bots[phone]) !== JSON.stringify(snapshot.entry)
  ) {
    throw new Error('Welcome entry was modified during permanent disconnect')
  }
  if (!snapshot.had_entry && hasEntry) {
    throw new Error('A new welcome entry appeared during permanent disconnect')
  }
  if (!hasEntry) return

  delete db.bots[phone]
  if (Object.keys(db.bots).length === 0) delete db.bots
  writeWelcomeDatabase(db)
}

function restoreWelcomeEntry(phone, snapshot) {
  if (!snapshot?.had_entry) return

  const db = readWelcomeDatabase()
  if (!db) throw new Error('Welcome database is missing during recovery')
  if (!db.bots) db.bots = {}
  if (Object.prototype.hasOwnProperty.call(db.bots, phone)) {
    if (JSON.stringify(db.bots[phone]) === JSON.stringify(snapshot.entry)) {
      return
    }
    throw new Error('Cannot restore welcome entry: a newer entry already exists')
  }

  db.bots[phone] = snapshot.entry
  writeWelcomeDatabase(db)
}

function assertWelcomeEntryAbsent(phone) {
  const db = readWelcomeDatabase()
  if (db?.bots && Object.prototype.hasOwnProperty.call(db.bots, phone)) {
    throw new Error('Cannot finalize: welcome settings still exist for this phone')
  }
}

function saveManifest(file, manifest) {
  assertSafePath(file)

  const temporary = `${file}.tmp`

  assertSafePath(temporary)

  if (exists(temporary)) {
    throw new Error('Temporary recovery manifest already exists')
  }

  try {
    fs.writeFileSync(
      temporary,
      JSON.stringify(manifest, null, 2),
      { flag: 'wx' }
    )

    assertSafePath(temporary)
    fs.renameSync(temporary, file)
    assertSafePath(file)
  } catch (error) {
    try {
      assertSafePath(temporary)
      if (exists(temporary)) {
        const stat = fs.lstatSync(temporary)
        if (!stat.isFile()) {
          throw new Error('Temporary recovery manifest is not a regular file')
        }
        fs.unlinkSync(temporary)
      }
    } catch (cleanupError) {
      throw new Error(
        `Manifest save failed: ${error.message}; temporary cleanup failed: ${cleanupError.message}`
      )
    }

    throw error
  }
}

function expectedMoves(phone, pendingDir, aiFiles = []) {
  const moves = [
    {
      source: path.join(SESSIONS, phone),
      destination: path.join(pendingDir, 'session')
    }
  ]

  for (const prefix of PREFIXES) {
    const filename = `${prefix}_${phone}.json`
    moves.push({
      source: path.join(DATABASE, filename),
      destination: path.join(pendingDir, 'settings', filename)
    })
  }

  moves.push({
    source: path.join(DATABASE, `menu_${phone}.jpg`),
    destination: path.join(pendingDir, 'settings', `menu_${phone}.jpg`)
  })

  moves.push({
    source: path.join(DATABASE, 'voice_settings', `voice_${phone}.json`),
    destination: path.join(pendingDir, 'settings', `voice_${phone}.json`)
  })

  moves.push({
    source: path.join(DATABASE, 'disconnected-settings', phone),
    destination: path.join(pendingDir, 'archives')
  })

  for (const item of aiFiles) {
    const { area, filename } = item || {}
    const valid =
      (area === 'bots' && filename === `${phone}.json`) ||
      (area === 'conversations' &&
        (filename === `${phone}.json` ||
         new RegExp(`^${phone}_[a-f0-9]{24}\\.json$`).test(filename)))

    if (!valid) throw new Error('Invalid Storm AI recovery filename')

    const base = area === 'bots' ? STORM_AI_BOTS : STORM_AI_CONVERSATIONS
    moves.push({
      source: path.join(base, filename),
      destination: path.join(pendingDir, 'storm-ai', area, filename)
    })
  }

  return moves
}

function discoverStormAIFiles(phone) {
  const found = []

  for (const [area, directory] of [
    ['bots', STORM_AI_BOTS],
    ['conversations', STORM_AI_CONVERSATIONS]
  ]) {
    assertSafePath(directory)
    if (!exists(directory)) continue

    const stat = fs.lstatSync(directory)
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      throw new Error(`Unsafe Storm AI directory: ${directory}`)
    }

    for (const filename of fs.readdirSync(directory)) {
      const matches =
        (area === 'bots' && filename === `${phone}.json`) ||
        (area === 'conversations' &&
          (filename === `${phone}.json` ||
           new RegExp(`^${phone}_[a-f0-9]{24}\\.json$`).test(filename)))

      if (!matches) continue

      const source = path.join(directory, filename)
      assertSafePath(source)
      const fileStat = fs.lstatSync(source)
      if (fileStat.isSymbolicLink() || !fileStat.isFile()) {
        throw new Error(`Unsafe Storm AI file: ${source}`)
      }

      found.push({ area, filename })
    }
  }

  return found
}

// Never trust paths stored in recovery.json.
// Rebuild the expected paths and compare every entry.
function validateManifest(manifest, phone, pendingDir) {
  if (!manifest || typeof manifest !== 'object') {
    throw new Error('Recovery record is invalid')
  }

  if (
    manifest.phone !== phone ||
    !Array.isArray(manifest.moves)
  ) {
    throw new Error('Recovery record does not match this phone')
  }

  if (
    !manifest.ownership ||
    typeof manifest.ownership !== 'object' ||
    Array.isArray(manifest.ownership)
  ) {
    throw new Error('Recovery ownership record is invalid')
  }

  if (![
    'preparing',
    'quarantined',
    'recovery_required',
    'central_removed'
  ].includes(manifest.stage)) {
    throw new Error('Recovery stage is invalid')
  }

  for (const key of OWNER_FIELDS) {
    if (!manifest.ownership[key]) {
      throw new Error(`Recovery ownership is missing: ${key}`)
    }
  }

  const aiFiles = manifest.storm_ai_files ?? []
  if (!Array.isArray(aiFiles)) {
    throw new Error('Storm AI recovery list is invalid')
  }

  const seenAI = new Set()
  for (const item of aiFiles) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Storm AI recovery entry is invalid')
    }
    const key = `${item.area}:${item.filename}`
    if (seenAI.has(key)) {
      throw new Error('Duplicate Storm AI recovery entry')
    }
    seenAI.add(key)
  }

  if (manifest.welcome !== undefined) {
    const welcome = manifest.welcome
    if (
      !welcome ||
      typeof welcome !== 'object' ||
      Array.isArray(welcome) ||
      typeof welcome.file_existed !== 'boolean' ||
      typeof welcome.had_entry !== 'boolean' ||
      (welcome.had_entry && (
        !welcome.file_existed ||
        !welcome.entry ||
        typeof welcome.entry !== 'object' ||
        Array.isArray(welcome.entry)
      )) ||
      (!welcome.had_entry && welcome.entry !== null)
    ) {
      throw new Error('Welcome recovery snapshot is invalid')
    }
  }

  const expected = expectedMoves(phone, pendingDir, aiFiles)

  if (manifest.moves.length !== expected.length) {
    throw new Error('Recovery move list is incomplete or altered')
  }

  for (let i = 0; i < expected.length; i++) {
    const actual = manifest.moves[i]
    const wanted = expected[i]

    if (
      !actual ||
      path.resolve(actual.source) !== path.resolve(wanted.source) ||
      path.resolve(actual.destination) !== path.resolve(wanted.destination)
    ) {
      throw new Error('Unsafe or altered recovery path detected')
    }

    assertSafePath(wanted.source)
    assertSafePath(wanted.destination)
  }

  return true
}

function readManifest(phone) {
  const pendingDir = path.join(PENDING, phone)
  const manifestPath = path.join(pendingDir, 'recovery.json')

  assertSafePath(PENDING)
  assertSafePath(pendingDir)
  assertSafePath(manifestPath)

  if (!exists(manifestPath)) {
    throw new Error(`No recovery record found for +${phone}`)
  }

  if (!fs.lstatSync(manifestPath).isFile()) {
    throw new Error('Recovery manifest is not a regular file')
  }

  const manifest = JSON.parse(
    fs.readFileSync(manifestPath, 'utf8')
  )

  validateManifest(manifest, phone, pendingDir)

  return {
    pendingDir,
    manifestPath,
    manifest
  }
}

function verifyOwnership(expected, actual) {
  for (const key of OWNER_FIELDS) {
    if (
      String(actual?.[key] || '') !==
      String(expected?.[key] || '')
    ) {
      throw new Error('Ownership does not match the recovery record')
    }
  }
}

function assertNoSymlinksInside(directory) {
  assertSafePath(directory)

  if (!exists(directory)) return

  const stat = fs.lstatSync(directory)

  if (stat.isSymbolicLink()) {
    throw new Error(`Symbolic link rejected: ${directory}`)
  }

  if (!stat.isDirectory()) return

  for (const name of fs.readdirSync(directory)) {
    assertNoSymlinksInside(path.join(directory, name))
  }
}


export function hasPhoneQuarantine(number) {
  const phone = validPhone(number)
  const pendingDir = path.join(PENDING, phone)
  const manifestPath = path.join(pendingDir, 'recovery.json')

  assertSafePath(PENDING)
  assertSafePath(pendingDir)
  assertSafePath(manifestPath)

  if (!exists(manifestPath)) return false

  readManifest(phone)
  return true
}

export function quarantinePhoneFiles(number, ownership) {
  const phone = validPhone(number)
  const pendingDir = path.join(PENDING, phone)

  assertSafePath(SESSIONS)
  assertSafePath(DATABASE)
  assertSafePath(PENDING)
  assertSafePath(pendingDir)

  if (exists(pendingDir)) {
    throw new Error(
      `A recovery folder already exists for +${phone}`
    )
  }

  for (const key of OWNER_FIELDS) {
    if (!ownership?.[key]) {
      throw new Error(`Missing ownership field: ${key}`)
    }
  }

  const stormAIFiles = discoverStormAIFiles(phone)
  const welcomeSnapshot = snapshotWelcomeEntry(phone)
  const moves = expectedMoves(phone, pendingDir, stormAIFiles)

  for (const item of moves) {
    assertSafePath(item.source)
    assertSafePath(item.destination)
  }

  const manifest = {
    phone,
    ownership: {
      owner_type: String(ownership.owner_type),
      owner_id: String(ownership.owner_id),
      server_id: String(ownership.server_id),
      lease_token: String(ownership.lease_token)
    },
    stage: 'preparing',
    storm_ai_files: stormAIFiles,
    welcome: welcomeSnapshot,
    moves,
    created_at: new Date().toISOString()
  }

  ensureSafeDirectory(PENDING)
  ensureSafeDirectory(pendingDir)

  const manifestPath = path.join(pendingDir, 'recovery.json')

  try {
    saveManifest(manifestPath, manifest)
  } catch (error) {
    try {
      assertSafePath(pendingDir)
      if (exists(pendingDir)) fs.rmdirSync(pendingDir)
    } catch (cleanupError) {
      throw new Error(
        `Initial recovery manifest failed: ${error.message}; empty-folder cleanup failed: ${cleanupError.message}`
      )
    }
    throw error
  }

  try {
    removeWelcomeEntry(phone, welcomeSnapshot)

    for (const item of moves) {
      assertSafePath(item.source)
      assertSafePath(item.destination)

      if (!exists(item.source)) continue

      if (exists(item.destination)) {
        throw new Error(
          `Recovery destination already exists: ${item.destination}`
        )
      }

      ensureSafeDirectory(path.dirname(item.destination))

      assertSafePath(item.source)
      assertSafePath(item.destination)

      fs.renameSync(item.source, item.destination)

      if (
        exists(item.source) ||
        !exists(item.destination)
      ) {
        throw new Error(
          `Could not verify move: ${item.source}`
        )
      }
    }

    manifest.stage = 'quarantined'
    saveManifest(manifestPath, manifest)

    return {
      phone,
      pendingDir,
      manifest
    }
  } catch (error) {
    manifest.stage = 'recovery_required'
    manifest.error = String(error.message || error)

    try {
      saveManifest(manifestPath, manifest)
    } catch (saveError) {
      console.error(
        'Could not update recovery manifest:',
        saveError.message
      )
    }

    throw new Error(
      `Quarantine incomplete for +${phone}. Recovery data preserved: ${error.message}`
    )
  }
}

export function restorePhoneQuarantine(number) {
  const phone = validPhone(number)

  const {
    pendingDir,
    manifest
  } = readManifest(phone)

  if (
    !['preparing', 'recovery_required', 'quarantined'].includes(
      manifest.stage
    )
  ) {
    throw new Error('This recovery stage cannot be restored')
  }

  assertNoSymlinksInside(pendingDir)

  for (const item of [...manifest.moves].reverse()) {
    assertSafePath(item.source)
    assertSafePath(item.destination)

    const sourceExists = exists(item.source)
    const destinationExists = exists(item.destination)

    if (!destinationExists) continue

    if (sourceExists) {
      throw new Error(
        `Cannot restore; original path already exists: ${item.source}`
      )
    }

    ensureSafeDirectory(path.dirname(item.source))

    assertSafePath(item.destination)
    fs.renameSync(item.destination, item.source)

    if (
      exists(item.destination) ||
      !exists(item.source)
    ) {
      throw new Error(
        `Could not verify restoration: ${item.source}`
      )
    }
  }

  restoreWelcomeEntry(phone, manifest.welcome)

  assertNoSymlinksInside(pendingDir)

  fs.rmSync(pendingDir, {
    recursive: true,
    force: false
  })

  if (exists(pendingDir)) {
    throw new Error(
      'Recovery folder still exists after restoration'
    )
  }

  return true
}

export function finalizePhoneQuarantine(number, expectedOwnership) {
  const phone = validPhone(number)

  const {
    pendingDir,
    manifestPath,
    manifest
  } = readManifest(phone)

  if (
    !['quarantined', 'central_removed'].includes(
      manifest.stage
    )
  ) {
    throw new Error('Quarantine is not ready to finalize')
  }

  verifyOwnership(expectedOwnership, manifest.ownership)

  assertNoSymlinksInside(pendingDir)

  // Never delete quarantine while original phone files remain active.
  for (const item of manifest.moves) {
    assertSafePath(item.source)

    if (exists(item.source)) {
      throw new Error(
        `Cannot finalize: original phone data still exists at ${item.source}`
      )
    }
  }

  assertWelcomeEntryAbsent(phone)

  // Record removal before deleting local quarantine.
  if (manifest.stage !== 'central_removed') {
    manifest.stage = 'central_removed'
    saveManifest(manifestPath, manifest)
  }

  assertSafePath(pendingDir)
  assertNoSymlinksInside(pendingDir)

  fs.rmSync(pendingDir, {
    recursive: true,
    force: false
  })

  if (exists(pendingDir)) {
    throw new Error(
      `Recovery data remains at ${pendingDir}`
    )
  }

  return true
}

