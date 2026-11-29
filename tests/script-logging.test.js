import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { after, afterEach, beforeEach, describe, it } from 'node:test'
import { migrations } from '../server/migrations.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'secret-santa-script-logging-'))
const oldLoggingWords = [
  'level',
  'msg',
  'name',
  'path',
  'bytes',
  'integrity',
  'retained',
  'offsite',
  'applied',
  'total',
  'source',
  'requested',
  'db_backup_',
  'db_restore_',
  'migrations_applied',
  'ok',
  'unknown',
  'Error',
  'integrity_check',
]
let dbPath
let backupDir
let extras

function scriptEnv(overrides = {}) {
  const env = { ...process.env }
  delete env.OFFSITE_BACKUP_COMMAND
  return {
    ...env,
    NODE_ENV: 'test',
    DB_PATH: dbPath,
    BACKUP_DIR: backupDir,
    BACKUP_RETENTION: '2',
    ...overrides,
  }
}

function runScript(file, overrides = {}, args = []) {
  return spawnSync(process.execPath, [path.join(root, 'scripts', file), ...args], {
    cwd: root,
    env: scriptEnv(overrides),
    encoding: 'utf8',
    timeout: 10_000,
  })
}

function assertOutputClean(payload) {
  for (const [key, value] of Object.entries(payload)) {
    assert.equal(oldLoggingWords.includes(key), false, `unexpected old logging word: ${key}`)
    if (typeof value !== 'string' || ['путь', 'источник'].includes(key)) continue
    for (const word of oldLoggingWords) {
      assert.equal(value.includes(word), false, `unexpected old logging word: ${word}`)
    }
  }
}

function payloadOf(result) {
  const lines = `${result.stdout}${result.stderr}`
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  assert.equal(lines.length, 1, `expected one log line, got: ${lines.join(' | ')}`)
  let payload
  try {
    payload = JSON.parse(lines[0])
  } catch {
    assert.fail(`expected one JSON log line, got: ${lines.join(' | ')}`)
  }
  assertOutputClean(payload)
  return payload
}

function runOk(file, overrides = {}, args = []) {
  const result = runScript(file, overrides, args)
  assert.equal(result.error ?? null, null)
  assert.equal(result.status, 0, `unexpected failure: ${result.stderr}`)
  return payloadOf(result)
}

function runFail(file, message, overrides = {}, args = []) {
  const result = runScript(file, overrides, args)
  assert.equal(result.error ?? null, null)
  assert.equal(result.status, 1, `expected failure: ${result.stdout}`)
  const payload = payloadOf(result)
  assert.deepEqual(payload, { уровень: 'ошибка', сообщение: message })
  return payload
}

function backupFiles() {
  return fs
    .readdirSync(backupDir)
    .filter((name) => name.startsWith('secret-santa-') && name.endsWith('.sqlite'))
    .sort()
}

function migrate() {
  return runOk('migrate.js')
}

function createBackup() {
  migrate()
  runOk('backup-db.js')
  const files = backupFiles()
  assert.equal(files.length, 1)
  return path.join(backupDir, files[0])
}

function createBrokenBackup(content) {
  const target = path.join(backupDir, `secret-santa-${randomUUID()}.sqlite`)
  fs.writeFileSync(target, content)
  return target
}

function blockerFile() {
  const file = path.join(tmp, `${randomUUID()}-blocker`)
  fs.writeFileSync(file, '')
  extras.push(file)
  return file
}

beforeEach(() => {
  const id = randomUUID()
  dbPath = path.join(tmp, `${id}.sqlite`)
  backupDir = path.join(tmp, `${id}-backups`)
  extras = []
  fs.mkdirSync(backupDir, { recursive: true })
})

afterEach(() => {
  for (const suffix of ['', '-wal', '-shm', '-journal']) fs.rmSync(`${dbPath}${suffix}`, { force: true })
  fs.rmSync(backupDir, { recursive: true, force: true })
  for (const extra of extras) fs.rmSync(extra, { force: true })
})

after(() => {
  fs.rmSync(tmp, { recursive: true, force: true })
})

describe('Логи скриптов', () => {
  it('логирует применённые миграции русскими ключами', () => {
    const payload = migrate()
    assert.deepEqual(Object.keys(payload), ['уровень', 'сообщение', 'применено', 'всего'])
    assert.equal(payload.уровень, 'информация')
    assert.equal(payload.сообщение, 'миграции применены')
    assert.deepEqual(
      payload.применено,
      migrations.map((item) => item.version),
    )
    assert.equal(payload.всего, migrations.length)
  })

  it('логирует созданную резервную копию русскими ключами', () => {
    migrate()
    const payload = runOk('backup-db.js')
    const files = backupFiles()
    assert.equal(files.length, 1)
    const target = path.join(backupDir, files[0])
    assert.deepEqual(Object.keys(payload), [
      'уровень',
      'сообщение',
      'путь',
      'размерБайт',
      'целостность',
      'сохранено',
      'внешняяКопия',
    ])
    assert.equal(payload.уровень, 'информация')
    assert.equal(payload.сообщение, 'резервная копия создана')
    assert.equal(payload.путь, target)
    assert.equal(payload.размерБайт, fs.statSync(target).size)
    assert.equal(payload.целостность, 'исправна')
    assert.equal(payload.сохранено, 1)
    assert.equal(payload.внешняяКопия, false)
  })

  it('логирует проверенную резервную копию русскими ключами', () => {
    const backupPath = createBackup()
    const payload = runOk('check-backup.js')
    assert.deepEqual(Object.keys(payload), ['уровень', 'сообщение', 'путь', 'размерБайт', 'целостность'])
    assert.equal(payload.уровень, 'информация')
    assert.equal(payload.сообщение, 'резервная копия проверена')
    assert.equal(payload.путь, backupPath)
    assert.equal(payload.размерБайт, fs.statSync(backupPath).size)
    assert.equal(payload.целостность, 'исправна')
  })

  it('логирует восстановленную резервную копию русскими ключами', () => {
    const backupPath = createBackup()
    for (const suffix of ['', '-wal', '-shm', '-journal']) fs.rmSync(`${dbPath}${suffix}`, { force: true })
    const payload = runOk('restore-db.js')
    assert.deepEqual(Object.keys(payload), ['уровень', 'сообщение', 'путь', 'источник', 'размерБайт', 'целостность'])
    assert.equal(payload.уровень, 'информация')
    assert.equal(payload.сообщение, 'резервная копия восстановлена')
    assert.equal(payload.путь, dbPath)
    assert.equal(payload.источник, backupPath)
    assert.equal(payload.размерБайт, fs.statSync(dbPath).size)
    assert.equal(payload.целостность, 'исправна')
  })

  it('сообщает об отсутствии файла базы данных', () => {
    runFail('backup-db.js', 'файл базы данных не найден')
  })

  it('сообщает об отсутствии резервной копии при проверке и восстановлении', () => {
    runFail('check-backup.js', 'файл резервной копии не найден')
    runFail('restore-db.js', 'файл резервной копии не найден')
  })

  it('сообщает о пустой резервной копии при проверке и восстановлении', () => {
    createBrokenBackup('')
    runFail('check-backup.js', 'резервная копия отсутствует или пуста')
    runFail('restore-db.js', 'резервная копия отсутствует или пуста')
  })

  it('сообщает о неудачной проверке целостности при проверке и восстановлении', () => {
    createBrokenBackup('not a database')
    runFail('check-backup.js', 'проверка целостности не прошла')
    runFail('restore-db.js', 'проверка целостности не прошла')
  })

  it('сообщает о неизвестной ошибке при сбое создания резервной копии', () => {
    migrate()
    runFail('backup-db.js', 'неизвестная ошибка', { BACKUP_DIR: blockerFile() })
  })

  it('сообщает о неудаче миграций', () => {
    runFail('migrate.js', 'не удалось применить миграции', {
      DB_PATH: path.join(blockerFile(), 'nested.sqlite'),
    })
  })

  it('сообщает о неудаче проверки резервной копии', () => {
    runFail('check-backup.js', 'не удалось проверить резервную копию', { BACKUP_DIR: blockerFile() })
  })

  it('сообщает о неудаче восстановления резервной копии', () => {
    runFail('restore-db.js', 'не удалось восстановить резервную копию', { BACKUP_DIR: blockerFile() })
  })
})
