import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'
import { resolveBackupDir, resolveDbPath } from '../server/migrations.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dbPath = resolveDbPath()
const backupDir = resolveBackupDir()
const retention = Number.parseInt(process.env.BACKUP_RETENTION || '14', 10)

function fail(message) {
  console.error(JSON.stringify({ уровень: 'ошибка', сообщение: message }))
  process.exitCode = 1
}

function checkIntegrity(databasePath) {
  const database = new Database(databasePath, { readonly: true })
  try {
    return database.pragma('integrity_check', { simple: true })
  } finally {
    database.close()
  }
}

function integrityOf(databasePath) {
  try {
    return checkIntegrity(databasePath)
  } catch {
    return null
  }
}

async function run() {
  if (!fs.existsSync(dbPath)) {
    fail('файл базы данных не найден')
    return
  }

  try {
    fs.mkdirSync(backupDir, { recursive: true })

    if (integrityOf(dbPath) !== 'ok') {
      fail('проверка целостности не прошла')
      return
    }

    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    const target = path.join(backupDir, `secret-santa-${stamp}.sqlite`)
    const source = new Database(dbPath, { readonly: true })
    try {
      await source.backup(target)
    } finally {
      source.close()
    }

    const stats = fs.statSync(target)
    if (!stats.isFile() || stats.size === 0) {
      fail('резервная копия отсутствует или пуста')
      return
    }
    if (integrityOf(target) !== 'ok') {
      fail('проверка целостности не прошла')
      return
    }

    const offsite = process.env.OFFSITE_BACKUP_COMMAND?.trim()
    if (offsite) {
      const result = spawnSync('sh', ['-c', offsite], {
        cwd: root,
        env: { ...process.env, BACKUP_FILE: target, BACKUP_PATH: target },
        stdio: 'inherit',
      })
      if (result.error || result.status !== 0) {
        fail('неизвестная ошибка')
        return
      }
    }

    const files = fs
      .readdirSync(backupDir)
      .filter((name) => name.startsWith('secret-santa-') && name.endsWith('.sqlite'))
      .map((name) => {
        const file = path.join(backupDir, name)
        return { file, mtime: fs.statSync(file).mtimeMs }
      })
      .sort((left, right) => right.mtime - left.mtime)

    let retained = files.length
    if (Number.isFinite(retention) && retention > 0) {
      for (const item of files.slice(retention)) fs.rmSync(item.file, { force: true })
      retained = Math.min(files.length, retention)
    }

    fs.writeFileSync(
      path.join(backupDir, 'last-success.json'),
      JSON.stringify({ at: new Date().toISOString(), path: target, bytes: stats.size, integrity: 'ok' }, null, 2),
    )

    console.log(
      JSON.stringify({
        уровень: 'информация',
        сообщение: 'резервная копия создана',
        путь: target,
        размерБайт: stats.size,
        целостность: 'исправна',
        сохранено: retained,
        внешняяКопия: Boolean(offsite),
      }),
    )
  } catch {
    fail('неизвестная ошибка')
  }
}

await run()
