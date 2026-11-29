import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import { resolveBackupDir } from '../server/migrations.js'

const backupDir = resolveBackupDir()
const requested = process.argv[2]

function fail(message) {
  console.error(JSON.stringify({ уровень: 'ошибка', сообщение: message }))
  process.exitCode = 1
}

function integrityOf(backupPath) {
  try {
    const database = new Database(backupPath, { readonly: true })
    try {
      return database.pragma('integrity_check', { simple: true })
    } finally {
      database.close()
    }
  } catch {
    return null
  }
}

function latestBackup() {
  if (!fs.existsSync(backupDir)) return null
  const files = fs
    .readdirSync(backupDir)
    .filter((name) => name.startsWith('secret-santa-') && name.endsWith('.sqlite'))
    .map((name) => {
      const file = path.join(backupDir, name)
      return { file, mtime: fs.statSync(file).mtimeMs }
    })
    .sort((left, right) => right.mtime - left.mtime)
  return files[0]?.file || null
}

function run() {
  let backupPath
  try {
    backupPath = requested ? path.resolve(requested) : latestBackup()
  } catch {
    fail('не удалось проверить резервную копию')
    return
  }

  if (!backupPath || !fs.existsSync(backupPath)) {
    fail('файл резервной копии не найден')
    return
  }

  try {
    const stats = fs.statSync(backupPath)
    if (!stats.isFile() || stats.size === 0) {
      fail('резервная копия отсутствует или пуста')
      return
    }
    if (integrityOf(backupPath) !== 'ok') {
      fail('проверка целостности не прошла')
      return
    }
    console.log(
      JSON.stringify({
        уровень: 'информация',
        сообщение: 'резервная копия проверена',
        путь: backupPath,
        размерБайт: stats.size,
        целостность: 'исправна',
      }),
    )
  } catch {
    fail('не удалось проверить резервную копию')
  }
}

run()
