import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { after, afterEach, before, beforeEach, describe, it } from 'node:test'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'secret-santa-monitoring-'))
let db
let createApp
let checkSubdomains
let isMonitoringRunning
let latestChecks
let localizeMonitoringType
let recordError
let recentErrors
let server
let base

before(async () => {
  process.env.DB_PATH = path.join(tmp, 'test.sqlite')
  process.env.DOMAIN = 'santa.local'
  process.env.NODE_ENV = 'test'
  process.env.MONITORING_TOKEN = 'monitor-secret'
  ;({ createApp } = await import('../server/app.js'))
  ;({ db } = await import('../server/db.js'))
  ;({ checkSubdomains, isMonitoringRunning, latestChecks, localizeMonitoringType, recordError, recentErrors } =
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
  server.closeAllConnections?.()
  await new Promise((resolve) => server.close(resolve))
})

after(() => {
  db.close()
  fs.rmSync(tmp, { recursive: true, force: true })
})

function addTenant(slug) {
  const gameId = Number(
    db.prepare('INSERT INTO games (token, title) VALUES (?, ?)').run(randomUUID(), `Игра ${slug}`).lastInsertRowid,
  )
  db.prepare('INSERT INTO tenants (slug, game_id, domain) VALUES (?, ?, ?)').run(slug, gameId, 'santa.local')
}

function okFetcher(url) {
  return { ok: true, status: 200, url }
}

function assertNoTechnicalMonitoringWords(entries) {
  const payload = JSON.stringify(entries)
  for (const phrase of [
    'HTTP',
    'HttpError',
    'CheckFailed',
    'WebhookFailed',
    'status=',
    'TestError',
    'UnknownError',
    'DatabaseError',
    'SyntaxError',
    'domain_check',
    'webhook',
    'request_failed',
    'unknown',
    '"ok":1',
    '"ok":0',
    '"ok":true',
    '"ok":false',
  ]) {
    assert.equal(payload.includes(phrase), false)
  }
}

function assertNoHealthTechnicalWords(payload) {
  const text = JSON.stringify(payload)
  for (const phrase of ['ok', 'uptime', 'checkedAt', 'status', 'database']) {
    assert.equal(text.includes(phrase), false)
  }
}

function assertNoMonitoringEnglishKeys(payload) {
  const text = JSON.stringify(payload)
  for (const key of [
    'errors',
    'checks',
    'host',
    'status',
    'error',
    'created_at',
    'at',
    'type',
    'name',
    'message',
    'path',
    'latencyMs',
  ]) {
    assert.equal(text.includes(`"${key}"`), false)
  }
}

function assertNoResultEnglishKeys(results) {
  const text = JSON.stringify(results)
  for (const key of ['host', 'ok', 'status', 'latencyMs', 'error']) {
    assert.equal(text.includes(`"${key}"`), false)
  }
}

function assertNoMonitoringResultEnglishKeys(results) {
  const text = JSON.stringify(results)
  for (const key of [
    'at',
    'type',
    'host',
    'path',
    'name',
    'message',
    'ok',
    'status',
    'latencyMs',
    'error',
    'created_at',
  ]) {
    assert.equal(text.includes(`"${key}"`), false)
  }
}

describe('Мониторинг', () => {
  it('переводит значения мониторинга и оставляет неизвестные без изменений', () => {
    assert.deepEqual(
      ['domain_check', 'webhook', 'monitoring', 'health', 'request_failed', 'unknown', 'проверка'].map(
        localizeMonitoringType,
      ),
      [
        'Проверка домена',
        'Уведомление',
        'Мониторинг',
        'Проверка базы данных',
        'Ошибка запроса',
        'Неизвестно',
        'проверка',
      ],
    )
  })

  it('проверяет апекс и поддомены, сохраняя результаты в БД', async () => {
    addTenant('company')
    addTenant('team')
    const calls = []

    const results = await checkSubdomains({
      fetcher: async (url) => {
        calls.push(url)
        if (url.includes('company')) return { ok: false, status: 503 }
        if (url.includes('team')) return { ok: false, status: null }
        throw new Error('network failure')
      },
    })

    assert.deepEqual(calls.sort(), [
      'https://company.santa.local/api/health',
      'https://santa.local/api/health',
      'https://team.santa.local/api/health',
    ])
    assert.equal(results.length, 3)
    assert.deepEqual(Object.keys(results[0]), ['домен', 'исправно', 'кодОтвета', 'задержкаМс', 'ошибка'])
    assert.ok(
      results.some(
        (item) =>
          item.домен === 'company.santa.local' && !item.исправно && item.ошибка === 'Домен недоступен: код ответа 503',
      ),
    )
    assert.ok(
      results.some((item) => item.домен === 'team.santa.local' && !item.исправно && item.ошибка === 'Домен недоступен'),
    )
    assert.ok(
      results.some((item) => item.домен === 'santa.local' && !item.исправно && item.ошибка === 'Домен не ответил'),
    )
    assertNoResultEnglishKeys(results)
    const checks = latestChecks()
    assert.equal(checks.length, 3)
    assert.deepEqual(Object.keys(checks[0]), ['домен', 'состояние', 'кодОтвета', 'задержкаМс', 'ошибка', 'создано'])
    assert.ok(
      checks.some(
        (item) =>
          item.домен === 'company.santa.local' &&
          item.состояние === 'Не работает' &&
          item.кодОтвета === 503 &&
          typeof item.задержкаМс === 'number',
      ),
    )
    assert.ok(
      checks.some(
        (item) =>
          item.домен === 'team.santa.local' &&
          item.состояние === 'Не работает' &&
          item.кодОтвета === null &&
          typeof item.задержкаМс === 'number',
      ),
    )
    assert.ok(
      checks.some(
        (item) =>
          item.домен === 'santa.local' &&
          item.состояние === 'Не работает' &&
          item.кодОтвета === null &&
          typeof item.задержкаМс === 'number',
      ),
    )
    const errors = recentErrors()
    assert.deepEqual(Object.keys(errors[0]), ['время', 'тип', 'домен', 'путь', 'название', 'сообщение'])
    assert.ok(
      errors.some(
        (item) =>
          item.домен === 'company.santa.local' &&
          item.тип === 'Проверка домена' &&
          item.название === 'Ошибка ответа домена' &&
          item.сообщение === 'Домен недоступен: код ответа 503',
      ),
    )
    assert.ok(
      errors.some(
        (item) =>
          item.домен === 'team.santa.local' &&
          item.тип === 'Проверка домена' &&
          item.название === 'Ошибка ответа домена' &&
          item.сообщение === 'Домен недоступен',
      ),
    )
    assert.ok(
      errors.some(
        (item) =>
          item.домен === 'santa.local' &&
          item.тип === 'Проверка домена' &&
          item.название === 'Ошибка проверки домена' &&
          item.сообщение === 'Домен не ответил',
      ),
    )
    assertNoTechnicalMonitoringWords(checks)
    assertNoTechnicalMonitoringWords(errors)
    assertNoMonitoringResultEnglishKeys(checks)
    assertNoMonitoringResultEnglishKeys(errors)
  })

  it('отдаёт ошибки и проверки только по токену мониторинга, не раскрывая токен', async () => {
    recordError({ type: 'domain_check', name: 'Тестовая ошибка' })
    addTenant('company')
    await checkSubdomains({ fetcher: okFetcher })

    const denied = await fetch(`${base}/monitoring`)
    assert.equal(denied.status, 401)

    const wrongToken = await fetch(`${base}/monitoring`, { headers: { 'x-monitoring-token': 'wrong' } })
    assert.equal(wrongToken.status, 401)

    const allowed = await fetch(`${base}/monitoring`, { headers: { 'x-monitoring-token': 'monitor-secret' } })
    assert.equal(allowed.status, 200)
    const payload = await allowed.json()
    assert.deepEqual(Object.keys(payload), ['ошибки', 'проверки'])
    const error = payload.ошибки.find((item) => item.название === 'Тестовая ошибка')
    assert.ok(error)
    assert.deepEqual(Object.keys(error), ['время', 'тип', 'домен', 'путь', 'название', 'сообщение'])
    assert.equal(error.тип, 'Проверка домена')
    assert.equal(new Date(error.время).toISOString(), error.время)
    assert.equal(error.домен, null)
    assert.equal(error.путь, null)
    assert.equal(error.сообщение, null)
    const check = payload.проверки.find((item) => item.домен === 'company.santa.local')
    assert.ok(check)
    assert.deepEqual(Object.keys(check), ['домен', 'состояние', 'кодОтвета', 'задержкаМс', 'ошибка', 'создано'])
    assert.equal(check.состояние, 'Работает')
    assert.equal(check.кодОтвета, 200)
    assert.equal(typeof check.задержкаМс, 'number')
    assert.equal(check.ошибка, null)
    assert.equal(typeof check.создано, 'string')
    assertNoTechnicalMonitoringWords(payload)
    assertNoMonitoringEnglishKeys(payload)
    assert.ok(!JSON.stringify(payload).includes('monitor-secret'))
  })

  it('ротирует старые проверки и ошибки', async () => {
    process.env.MONITORING_KEEP_CHECKS = '3'
    process.env.MONITORING_KEEP_ERRORS = '2'
    addTenant('company')
    recordError({ type: 'test', name: 'OldError' })

    await checkSubdomains({ fetcher: okFetcher })
    await checkSubdomains({ fetcher: okFetcher })

    assert.equal(db.prepare('SELECT COUNT(*) AS total FROM monitoring_checks').get().total, 3)
    const checks = latestChecks()
    const errors = recentErrors(100)
    assert.equal(checks.length, 2)
    assert.ok(errors.length <= 2)
    assertNoMonitoringResultEnglishKeys(checks)
    assertNoMonitoringResultEnglishKeys(errors)
  })

  it('не допускает параллельных проверок', async () => {
    addTenant('company')
    const slowFetcher = async (url) => {
      await new Promise((resolve) => setTimeout(resolve, 20))
      return okFetcher(url)
    }

    const first = checkSubdomains({ fetcher: slowFetcher })
    const second = checkSubdomains({ fetcher: slowFetcher })
    assert.equal(isMonitoringRunning(), true)

    const [firstResults, secondResults] = await Promise.all([first, second])
    assert.equal(firstResults.length, 2)
    assert.deepEqual(secondResults, [])
    assert.equal(isMonitoringRunning(), false)
  })

  it('отправляет webhook при недоступном домене и не раскрывает токен', async () => {
    process.env.MONITORING_WEBHOOK_URL = 'https://alerts.example.test/hook'
    const alerts = []
    const failedFetcher = async (url) =>
      url === 'https://santa.local/api/health' ? { ok: false, status: 503 } : okFetcher(url)
    const assertWebhookPayload = (body) => {
      assert.deepEqual(Object.keys(body), ['сообщение', 'недоступныеДомены'])
      assert.equal(body.сообщение, 'Тайный Санта: нарушена доступность доменов.')
      assert.equal(body.сообщение.includes('Secret Santa'), false)
      const domain = body.недоступныеДомены.find((item) => item.домен === 'santa.local')
      assert.ok(domain)
      assert.equal(domain.кодОтвета, 503)
      assert.deepEqual(Object.keys(domain), ['домен', 'кодОтвета', 'причина'])
      const text = JSON.stringify(body)
      for (const key of ['text', 'failed', 'host', 'status', 'error']) {
        assert.equal(text.includes(`"${key}"`), false)
      }
      assert.ok(!text.includes('monitor-secret'))
    }
    const webhookFetcher = async (url, options) => {
      alerts.push({ url, body: JSON.parse(options.body) })
      return { ok: false, status: 500 }
    }

    await checkSubdomains({ fetcher: failedFetcher, webhookFetcher })

    assert.equal(alerts.length, 1)
    assert.equal(alerts[0].url, 'https://alerts.example.test/hook')
    assertWebhookPayload(alerts[0].body)
    let errors = recentErrors()
    assert.ok(
      errors.some(
        (item) =>
          item.тип === 'Уведомление' &&
          item.название === 'Ошибка веб-уведомления' &&
          item.сообщение === 'Код ответа веб-уведомления: 500',
      ),
    )
    let checks = latestChecks()
    assertNoTechnicalMonitoringWords(checks)
    assertNoTechnicalMonitoringWords(errors)
    assertNoMonitoringResultEnglishKeys(checks)
    assertNoMonitoringResultEnglishKeys(errors)
    assert.ok(!JSON.stringify(alerts[0].body).includes('monitor-secret'))

    db.exec('DELETE FROM monitoring_checks; DELETE FROM monitoring_errors;')
    alerts.length = 0
    await checkSubdomains({
      fetcher: failedFetcher,
      webhookFetcher: async (url, options) => {
        alerts.push({ url, body: JSON.parse(options.body) })
        return { ok: false }
      },
    })

    assert.equal(alerts.length, 1)
    assertWebhookPayload(alerts[0].body)
    errors = recentErrors()
    assert.ok(
      errors.some(
        (item) =>
          item.тип === 'Уведомление' &&
          item.название === 'Ошибка веб-уведомления' &&
          item.сообщение === 'Ответ веб-уведомления без кода',
      ),
    )
    checks = latestChecks()
    assertNoTechnicalMonitoringWords(checks)
    assertNoTechnicalMonitoringWords(errors)
    assertNoMonitoringResultEnglishKeys(checks)
    assertNoMonitoringResultEnglishKeys(errors)
  })

  it('держит /api/health живым и отдаёт глубокую проверку', async () => {
    const response = await fetch(`${base}/health`)
    assert.equal(response.status, 200)
    const shallow = await response.json()
    assert.deepEqual(shallow, { состояние: 'работает' })
    assertNoHealthTechnicalWords(shallow)

    const deep = await fetch(`${base}/health?deep=1`)
    assert.equal(deep.status, 200)
    const payload = await deep.json()
    assert.deepEqual(Object.keys(payload), ['состояние', 'база', 'времяРаботы', 'проверено'])
    assert.equal(payload.состояние, 'работает')
    assert.equal(payload.база, 'работает')
    assert.ok(Number.isInteger(payload.времяРаботы))
    assert.equal(new Date(payload.проверено).toISOString(), payload.проверено)
    assertNoHealthTechnicalWords(payload)
  })

  it('сообщает о недоступности базы по-русски при сбое глубокой проверки', async () => {
    const originalPrepare = db.prepare
    db.prepare = (sql, ...args) => {
      if (String(sql).includes('SELECT 1')) throw new Error('forced database failure')
      return originalPrepare.call(db, sql, ...args)
    }

    try {
      const response = await fetch(`${base}/health?deep=1`)
      assert.equal(response.status, 503)
      const payload = await response.json()
      assert.deepEqual(payload, { состояние: 'недоступно', база: 'недоступно' })
      assert.equal(JSON.stringify(payload).includes('error'), false)
      assertNoHealthTechnicalWords(payload)
      const errors = recentErrors()
      assert.ok(
        errors.some(
          (item) =>
            item.тип === 'Проверка базы данных' &&
            item.путь === '/api/health' &&
            item.название === 'Ошибка базы данных',
        ),
      )
      assertNoMonitoringResultEnglishKeys(errors)
    } finally {
      db.prepare = originalPrepare
    }
  })
})
