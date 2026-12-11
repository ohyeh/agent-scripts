import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'

export function loadJson(file, empty, audit) {
  if (!existsSync(file)) return empty
  try { return JSON.parse(readFileSync(file, 'utf8')) } catch (e) {
    renameSync(file, `${file}.bad-${Date.now()}`)
    audit({ ev: 'state-file-bad', file, error: String(e.message).slice(0, 120) })
    return empty
  }
}

export function saveJson(file, value, indent) {
  writeFileSync(`${file}.tmp`, JSON.stringify(value, null, indent))
  renameSync(`${file}.tmp`, file)
}
