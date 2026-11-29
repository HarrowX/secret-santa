import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { after, describe, it } from 'node:test'
import Database from 'better-sqlite3'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'secret-santa-helper-output-'))
const forbiddenText = [
  'OK:',
  'DB_PATH=',
  'gameToken',
  'inviteToken',
  'UnknownError',
  'ENOENT',
  'EISDIR',
  'Error',
  'Локальный сидер запрещён',
  'Сброс браузерной БД не может',
]

function assertClean(output) {
  for (const text of forbiddenText) {
    assert.equal(output.includes(text), false, `unexpected helper output text: ${text}`)
  }
}

function runNode(args, env = {}) {
  const result = spawnSync(process.execPath, args, {
    cwd: root,
    env: { ...process.env, NODE_ENV: 'test', ...env },
    encoding: 'utf8',
    timeout: 10_000,
  })
  assert.equal(result.error ?? null, null)
  const output = `${result.stdout}${result.stderr}`
  assertClean(output)
  return {
    result,
    lines: output
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
  }
}

function validEnv() {
  const env = { ...process.env }
  for (const key of [
    'APP_URL',
    'VITE_APP_URL',
    'DOMAIN',
    'DOMAIN_NAME',
    'PORT',
    'CADDYFILE',
    'CLOUDFLARE_API_TOKEN',
    'ALLOW_LOCAL_APP_URL',
    'MONITORING_WEBHOOK_URL',
    'BACKUP_RETENTION',
    'BACKUP_INTERVAL_SECONDS',
    'MONITORING_INTERVAL_MS',
    'MONITORING_TIMEOUT_MS',
    'MONITORING_CONCURRENCY',
    'MONITORING_KEEP_CHECKS',
    'MONITORING_KEEP_ERRORS',
  ]) {
    delete env[key]
  }
  return {
    ...env,
    NODE_ENV: 'test',
    APP_URL: 'http://localhost',
    DOMAIN: 'santa.local',
    PORT: '3000',
    CADDYFILE: 'Caddyfile.internal',
  }
}

after(() => {
  fs.rmSync(tmp, { recursive: true, force: true })
})

describe('Вывод вспомогательных скриптов', () => {
  it('проверяет окружение и сообщает об успехе по-русски', () => {
    const envPath = path.join(tmp, 'valid.env')
    fs.writeFileSync(
      envPath,
      ['APP_URL=http://localhost', 'DOMAIN=santa.local', 'PORT=3000', 'CADDYFILE=Caddyfile.internal', ''].join('\n'),
    )
    const { result, lines } = runNode([path.join(root, 'scripts/validate-env.js'), envPath], validEnv())
    assert.equal(result.status, 0)
    assert.deepEqual(lines, ['Окружение валидно'])
  })

  it('сообщает о нечитаемом внешнем файле настроек без кода ошибки', () => {
    const envPath = path.join(tmp, 'env-directory')
    fs.mkdirSync(envPath, { recursive: true })
    const { result, lines } = runNode([path.join(root, 'scripts/validate-env.js'), envPath], validEnv())
    assert.equal(result.status, 1)
    assert.deepEqual(lines, ['- Внешний файл настроек: не удалось прочитать файл', 'Окружение невалидно: ошибок — 1.'])
  })

  it('сообщает о сбое сброса браузерной БД фиксированной фразой', () => {
    const script = path.join(root, 'scripts/reset-browser-db.js')
    const code = [
      "import fs from 'node:fs'",
      "import { pathToFileURL } from 'node:url'",
      "fs.rmSync = () => { throw new Error('raw reset failure') }",
      `process.argv[1] = ${JSON.stringify(script)}`,
      `await import(${JSON.stringify(pathToFileURL(script).href)})`,
      '',
    ].join('\n')
    const { result, lines } = runNode(['--input-type=module', '-e', code])
    assert.equal(result.status, 1)
    assert.deepEqual(lines, ['Не удалось сбросить браузерную БД'])
  })

  it('выводит локальные демо-ссылки с русскими подписями', () => {
    const script = path.join(root, 'scripts/seed-local.js')
    const dbPath = path.join(tmp, 'seed.sqlite')
    const code = [
      "import path from 'node:path'",
      "import { pathToFileURL } from 'node:url'",
      `const scriptUrl = pathToFileURL(${JSON.stringify(script)})`,
      `const root = ${JSON.stringify(root)}`,
      `const tempDb = ${JSON.stringify(dbPath)}`,
      'const originalResolve = path.resolve',
      "path.resolve = (...args) => args.length === 2 && args[0] === root && args[1] === './data/seed.sqlite' ? tempDb : originalResolve(...args)",
      `process.argv[1] = ${JSON.stringify(script)}`,
      'await import(scriptUrl.href)',
      '',
    ].join('\n')
    const { result, lines } = runNode(['--input-type=module', '-e', code], { DB_PATH: dbPath })
    assert.equal(result.status, 0)
    assert.equal(lines.length, 3)
    assert.equal(lines[0], 'Локальная база: ./data/seed.sqlite')

    const database = new Database(dbPath, { readonly: true })
    try {
      const gameToken = database.prepare('SELECT token FROM games LIMIT 1').get().token
      const inviteToken = database
        .prepare('SELECT invite_token FROM participants ORDER BY id LIMIT 1')
        .get().invite_token
      assert.equal(lines[1], `Ссылка на игру: http://localhost:5173/game/${gameToken}`)
      assert.equal(lines[2], `Ссылка на анкету: http://localhost:5173/participant/${inviteToken}`)
      assert.equal(database.prepare('SELECT COUNT(*) AS total FROM users').get().total, 0)
      assert.equal(database.prepare('SELECT COUNT(*) AS total FROM recovery_codes').get().total, 0)
    } finally {
      database.close()
    }
  })

  it('сообщает о сбое локального сидера фиксированной фразой', () => {
    const { result, lines } = runNode([path.join(root, 'scripts/seed-local.js')], {
      NODE_ENV: 'production',
      DB_PATH: path.join(tmp, 'failed-seed.sqlite'),
    })
    assert.equal(result.status, 1)
    assert.deepEqual(lines, ['Локальный сидер завершился ошибкой'])
  })
})
