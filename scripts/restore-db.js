import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import { resolveBackupDir, resolveDbPath } from '../server/migrations.js'

const dbPath = resolveDbPath()
const backupDir = resolveBackupDir()

function fail(message) {
  console.error(JSON.stringify({ уровень: 'ошибка', сообщение: message }))
  process.exitCode = 1
}

function integrityOf(databasePath) {
  try {
    const database = new Database(databasePath, { readonly: true })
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

const requested = process.argv[2]

function run() {
  let backupPath
  try {
    backupPath = requested ? path.resolve(requested) : latestBackup()
  } catch {
    fail('не удалось восстановить резервную копию')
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

    fs.mkdirSync(path.dirname(dbPath), { recursive: true })
    for (const suffix of ['-wal', '-shm', '-journal']) {
      fs.rmSync(`${dbPath}${suffix}`, { force: true })
    }

    const temporary = `${dbPath}.restore-${process.pid}`
    fs.copyFileSync(backupPath, temporary)
    try {
      if (integrityOf(temporary) !== 'ok') {
        fail('проверка целостности не прошла')
        return
      }
      fs.renameSync(temporary, dbPath)
    } finally {
      fs.rmSync(temporary, { force: true })
    }

    console.log(
      JSON.stringify({
        уровень: 'информация',
        сообщение: 'резервная копия восстановлена',
        путь: dbPath,
        источник: backupPath,
        размерБайт: fs.statSync(dbPath).size,
        целостность: 'исправна',
      }),
    )
  } catch {
    fail('не удалось восстановить резервную копию')
  }
}

run()
