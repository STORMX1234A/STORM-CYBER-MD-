import fs from 'fs'
import path from 'path'

import { getLocalPhoneOwner } from '../local-system/store.js'

import {
  restorePhoneQuarantine,
  finalizePhoneQuarantine
} from './permanentDisconnectStorage.js'

const ROOT = path.resolve(process.cwd())

const PENDING = path.join(
  ROOT,
  'database',
  'permanent-disconnect-pending'
)

function assertSafePath(target) {
  const resolved = path.resolve(target)
  const relative = path.relative(ROOT, resolved)

  if (
    relative === '..' ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    throw new Error(`Unsafe recovery path: ${resolved}`)
  }

  const rootStat = fs.lstatSync(ROOT)

  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new Error('Project root is not a safe directory')
  }

  let current = ROOT

  if (!relative) return

  for (const part of relative.split(path.sep)) {
    current = path.join(current, part)

    let stat

    try {
      stat = fs.lstatSync(current)
    } catch (error) {
      if (error.code === 'ENOENT') return
      throw error
    }

    if (stat.isSymbolicLink()) {
      throw new Error(`Symbolic link rejected: ${current}`)
    }
  }
}

function sameOwner(current, expected) {
  if (!current || !expected) return false

  return (
    String(current.owner_type) === String(expected.owner_type) &&
    String(current.owner_id) === String(expected.owner_id) &&
    String(current.server_id) === String(expected.server_id) &&
    String(current.lease_token) === String(expected.lease_token)
  )
}

function validateManifest(manifest, phone) {
  if (
    !manifest ||
    manifest.phone !== phone ||
    !manifest.ownership ||
    !Array.isArray(manifest.moves)
  ) {
    throw new Error(`Invalid recovery manifest for +${phone}`)
  }

  for (const key of [
    'owner_type',
    'owner_id',
    'server_id',
    'lease_token'
  ]) {
    if (!manifest.ownership[key]) {
      throw new Error(
        `Recovery ownership is missing ${key} for +${phone}`
      )
    }
  }

  if (
    ![
      'preparing',
      'recovery_required',
      'quarantined',
      'central_removed'
    ].includes(manifest.stage)
  ) {
    throw new Error(`Unknown recovery stage for +${phone}`)
  }
}

export async function recoverPermanentDisconnects() {
  assertSafePath(PENDING)

  if (!fs.existsSync(PENDING)) {
    console.log(
      'PERMANENT DISCONNECT RECOVERY: no pending operations'
    )
    return true
  }

  const pendingStat = fs.lstatSync(PENDING)

  if (
    pendingStat.isSymbolicLink() ||
    !pendingStat.isDirectory()
  ) {
    throw new Error('Recovery directory is not a safe directory')
  }

  const folders = fs.readdirSync(PENDING, {
    withFileTypes: true
  })

  for (const folder of folders) {
    if (folder.isSymbolicLink() || !folder.isDirectory()) {
      throw new Error(
        `Unexpected item in recovery directory: ${folder.name}`
      )
    }

    const phone = folder.name

    if (!/^[0-9]{8,15}$/.test(phone)) {
      throw new Error(`Invalid recovery folder: ${phone}`)
    }

    const pendingDir = path.join(PENDING, phone)
    const manifestPath = path.join(
      pendingDir,
      'recovery.json'
    )

    assertSafePath(pendingDir)
    assertSafePath(manifestPath)

    const manifestStat = fs.lstatSync(manifestPath)

    if (
      manifestStat.isSymbolicLink() ||
      !manifestStat.isFile()
    ) {
      throw new Error(
        `Recovery manifest is not a safe file for +${phone}`
      )
    }

    const manifest = JSON.parse(
      fs.readFileSync(manifestPath, 'utf8')
    )

    validateManifest(manifest, phone)

    const ownership = manifest.ownership
    const stage = manifest.stage

    console.log(
      `Checking permanent-disconnect recovery for +${phone}`
    )

    if (stage === 'central_removed') {
      let currentOwner

      try {
        currentOwner = getLocalPhoneOwner(phone)
      } catch (error) {
        throw new Error(
          `Cannot verify ownership for +${phone}; ` +
          `recovery data preserved: ${error.message}`
        )
      }

      if (currentOwner) {
        throw new Error(
          `Ownership record reappeared for +${phone}. ` +
          `Recovery data preserved at ${pendingDir}`
        )
      }

      finalizePhoneQuarantine(phone, ownership)

      console.log(
        `Recovered completed disconnect for +${phone}`
      )

      continue
    }

    let currentOwner

    try {
      currentOwner = getLocalPhoneOwner(phone)
    } catch (error) {
      throw new Error(
        `Cannot verify ownership for +${phone}; ` +
        `recovery data preserved: ${error.message}`
      )
    }

    if (sameOwner(currentOwner, ownership)) {
      restorePhoneQuarantine(phone)

      console.log(
        `Restored original files for +${phone}`
      )

      continue
    }

    if (!currentOwner && stage === 'quarantined') {
      finalizePhoneQuarantine(phone, ownership)

      console.log(
        `Finished cleanup for +${phone}`
      )

      continue
    }

    throw new Error(
      `Cannot safely recover +${phone} (stage: ${stage}). ` +
      `Recovery data preserved at ${pendingDir}`
    )
  }

  console.log(
    'PERMANENT DISCONNECT RECOVERY: complete'
  )

  return true
}
