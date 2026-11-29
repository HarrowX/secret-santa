import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, afterEach, before, beforeEach, describe, it } from 'node:test'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'secret-santa-logging-'))
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const oldLoggingWords = [
  'level',
  'msg',
  'name',
  'duration_ms',
  'request',
  'request_failed',
  'health_error_record_failed',
  'server_started',
  'monitoring_already_running',
  'monitoring_completed',
]
let db
let createApp
let checkDomains
let isMonitoringRunning
let startMonitoring
let stopMonitoring
let server
let base

before(async () => {
  process.env.DB_PATH = path.join(tmp, 'test.sqlite')
  process.env.DOMAIN = 'santa.local'
  process.env.NODE_ENV = 'development'
  process.env.MONITORING_TOKEN = 'monitor-secret'
  delete process.env.MONITORING_WEBHOOK_URL
  ;({ createApp } = await import('../server/app.js'))
  ;({ db } = await import('../server/db.js'))
  ;({ checkDomains, isMonitoringRunning, startMonitoring, stopMonitoring } =
    await import('../server/services/monitoring.js'))
})

beforeEach(async () => {
  db.exec('DELETE FROM monitoring_checks; DELETE FROM monitoring_errors; DELETE FROM tenants; DELETE FROM games;')
  delete process.env.MONITORING_WEBHOOK_URL
  delete process.env.MONITORING_KEEP_CHECKS
  delete process.env.MONITORING_KEEP_ERRORS
  server = createApp().listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  base = `http://127.0.0.1:${server.address().port}/api`
})

afterEach(async () => {
  stopMonitoring()
  server.closeAllConnections?.()
  await new Promise((resolve) => server.close(resolve))
})

after(() => {
  db.close()
  fs.rmSync(tmp, { recursive: true, force: true })
})

function assertNoOldLoggingWords(lines) {
  const text = lines.join('\n')
  for (const word of oldLoggingWords) {
    assert.equal(text.includes(word), false, `unexpected old logging word: ${word}`)
  }
}

async function captureLogEvents(run, stopWhen = null) {
  const lines = []
  let stop
  let rejectStop
  const stopped = new Promise((resolve, reject) => {
    stop = resolve
    rejectStop = reject
  })
  let timer
  const timeout = new Promise((_, reject) => {
    if (stopWhen) timer = setTimeout(() => reject(new Error('log event timeout')), 5000)
  })
  const record = (...args) => {
    lines.push(args.map((value) => String(value)).join(' '))
    if (stopWhen?.(lines.at(-1))) stop()
  }
  const originalLog = console.log
  const originalWarn = console.warn
  const originalError = console.error
  console.log = record
  console.warn = record
  console.error = record
  try {
    if (stopWhen) {
      void Promise.resolve().then(run).catch(rejectStop)
      await Promise.race([stopped, timeout])
    } else await run()
  } finally {
    if (timer) clearTimeout(timer)
    console.log = originalLog
    console.warn = originalWarn
    console.error = originalError
  }
  assertNoOldLoggingWords(lines)
  return lines.map((line) => JSON.parse(line))
}

function findLog(entries, message) {
  const entry = entries.find((item) => item.сообщение === message)
  assert.ok(entry, `missing log: ${message}`)
  return entry
}

function assertKeys(entry, expected) {
  assert.deepEqual(Object.keys(entry), expected)
}

async function captureStartupLog() {
  const child = spawn(process.execPath, [path.join(root, 'server/index.js')], {
    cwd: root,
    env: {
      ...process.env,
      PORT: '0',
      DB_PATH: path.join(tmp, 'startup.sqlite'),
      DOMAIN: 'santa.local',
      NODE_ENV: 'development',
      MONITORING_ENABLED: 'false',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  child.stdout.setEncoding('utf8')
  child.stderr.setEncoding('utf8')
  let stderr = ''
  child.stderr.on('data', (chunk) => {
    stderr += chunk
  })

  return new Promise((resolve, reject) => {
    let settled = false
    let buffer = ''
    const timer = setTimeout(() => finish(new Error(`startup log timeout: ${stderr}`)), 5000)

    function finish(error, value) {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (child.exitCode === null) child.kill()
      if (error) reject(error)
      else resolve(value)
    }

    child.stdout.on('data', (chunk) => {
      buffer += chunk
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        let entry
        try {
          entry = JSON.parse(line)
        } catch {
          continue
        }
        if (entry.сообщение === 'сервер запущен') {
          finish(null, entry)
          return
        }
      }
    })
    child.on('error', finish)
    child.on('exit', (code, signal) => {
      finish(new Error(`server exited before startup log (code=${code}, signal=${signal}): ${stderr}`))
    })
  })
}

describe('Логи сервера', () => {
  it('логирует запрос точными русскими ключами', async () => {
    const entries = await captureLogEvents(async () => {
      const response = await fetch(`${base}/message`)
      assert.equal(response.status, 200)
    })
    const entry = findLog(entries, 'запрос')
    assertKeys(entry, ['уровень', 'сообщение', 'метод', 'путь', 'кодОтвета', 'длительностьМс'])
    assert.equal(entry.уровень, 'информация')
    assert.equal(entry.метод, 'GET')
    assert.equal(entry.путь, '/api/message')
    assert.equal(entry.кодОтвета, 200)
    assert.equal(typeof entry.длительностьМс, 'number')
  })

  it('логирует запуск сервера точными русскими ключами', async () => {
    const entry = await captureStartupLog()
    assertKeys(entry, ['уровень', 'сообщение', 'порт'])
    assert.equal(entry.уровень, 'информация')
    assert.equal(entry.сообщение, 'сервер запущен')
    assert.equal(entry.порт, '0')
    assertNoOldLoggingWords([JSON.stringify(entry)])
  })

  it('логирует ошибку запроса без имени ошибки', async () => {
    const originalPrepare = db.prepare
    db.prepare = (sql, ...args) => {
      if (String(sql).includes('FROM metrics')) {
        const error = new Error('forced request failure')
        error.name = 'TestError'
        throw error
      }
      return originalPrepare.call(db, sql, ...args)
    }

    let entries
    try {
      entries = await captureLogEvents(async () => {
        const response = await fetch(`${base}/metrics`)
        assert.equal(response.status, 500)
      })
    } finally {
      db.prepare = originalPrepare
    }
    const entry = findLog(entries, 'ошибка запроса')
    assertKeys(entry, ['уровень', 'сообщение', 'путь'])
    assert.equal(entry.уровень, 'ошибка')
    assert.equal(entry.путь, '/api/metrics')
    assert.equal(JSON.stringify(entries).includes('TestError'), false)
  })

  it('логирует сбой записи ошибки проверки базы точными русскими ключами', async () => {
    const originalPrepare = db.prepare
    db.prepare = (sql, ...args) => {
      const text = String(sql)
      if (text.includes('SELECT 1') || text.includes('INSERT INTO monitoring_errors')) {
        const error = new Error('forced database failure')
        error.name = 'DatabaseError'
        throw error
      }
      return originalPrepare.call(db, sql, ...args)
    }

    let entries
    try {
      entries = await captureLogEvents(async () => {
        const response = await fetch(`${base}/health`)
        assert.equal(response.status, 503)
      })
    } finally {
      db.prepare = originalPrepare
    }
    const entry = findLog(entries, 'не удалось записать ошибку проверки базы')
    assertKeys(entry, ['уровень', 'сообщение', 'путь'])
    assert.equal(entry.уровень, 'ошибка')
    assert.equal(entry.путь, '/api/health')
    assert.equal(JSON.stringify(entries).includes('DatabaseError'), false)
  })

  it('логирует предупреждение о параллельной проверке доменов', async () => {
    let release
    const gate = new Promise((resolve) => {
      release = resolve
    })
    const slowFetcher = async (url) => {
      await gate
      return { ok: true, status: 200, url }
    }
    const first = checkDomains({ fetcher: slowFetcher })
    let entries
    try {
      assert.equal(isMonitoringRunning(), true)
      entries = await captureLogEvents(async () => {
        const second = await checkDomains({ fetcher: slowFetcher })
        assert.deepEqual(second, [])
      })
    } finally {
      release()
      await first
    }
    const entry = findLog(entries, 'проверка доменов уже выполняется')
    assertKeys(entry, ['уровень', 'сообщение'])
    assert.equal(entry.уровень, 'предупреждение')
  })

  it('логирует завершение проверки доменов точными русскими ключами', async () => {
    const originalFetch = globalThis.fetch
    globalThis.fetch = async (url) => ({ ok: false, status: 503, url })
    let entries
    try {
      entries = await captureLogEvents(
        () => {
          startMonitoring()
        },
        (line) => line.includes('"сообщение":"проверка доменов завершена"'),
      )
    } finally {
      globalThis.fetch = originalFetch
      stopMonitoring()
    }
    const entry = findLog(entries, 'проверка доменов завершена')
    assertKeys(entry, ['уровень', 'сообщение', 'проверено', 'недоступно'])
    assert.equal(entry.уровень, 'информация')
    assert.equal(entry.проверено, 1)
    assert.equal(entry.недоступно, 1)
  })
})
