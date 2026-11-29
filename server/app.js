import express from 'express'
import path from 'node:path'
import { createHash, timingSafeEqual } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { authMiddleware } from './middlewares/auth.js'
import { csrfMiddleware } from './middlewares/csrf.js'
import { rateLimit } from './middlewares/rateLimit.js'
import { requestLogger } from './middlewares/logger.js'
import { tenantMiddleware } from './middlewares/tenant.js'
import { fail, HttpError } from './http-error.js'
import { authRouter } from './routes/auth.js'
import { gamesRouter } from './routes/games.js'
import { invitesRouter } from './routes/invites.js'
import { meRouter } from './routes/me.js'
import { organizerInvitesRouter } from './routes/organizer-invites.js'
import { randomizerRouter } from './routes/randomizer.js'
import { supportRouter } from './routes/support.js'
import { tenantsRouter } from './routes/tenants.js'
import { themesRouter } from './routes/themes.js'
import { db } from './db.js'
import { metricsSummary } from './services/metrics.js'
import {
  latestChecks,
  localizeMonitoringCheck,
  localizeMonitoringError,
  localizeMonitoringType,
  recordError,
  recentErrors,
} from './services/monitoring.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function tokensEqual(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string' || expected.length === 0) return false
  const left = createHash('sha256').update(provided).digest()
  const right = createHash('sha256').update(expected).digest()
  return timingSafeEqual(left, right)
}

export function createApp() {
  const app = express()
  if (process.env.TRUST_PROXY === 'true') app.set('trust proxy', 1)

  app.use(requestLogger)
  app.use(express.json())
  app.use(authMiddleware)
  app.use(csrfMiddleware)
  app.use(tenantMiddleware)

  app.get('/api/health', (req, res) => {
    let databaseOk = false
    try {
      db.prepare('SELECT 1').get()
      databaseOk = true
    } catch {
      databaseOk = false
      try {
        recordError({ type: localizeMonitoringType('health'), path: '/api/health', name: 'Ошибка базы данных' })
      } catch {
        console.error(
          JSON.stringify({
            уровень: 'ошибка',
            сообщение: 'не удалось записать ошибку проверки базы',
            путь: '/api/health',
          }),
        )
      }
    }

    if (!databaseOk) {
      res.status(503).json({ состояние: 'недоступно', база: 'недоступно' })
      return
    }
    if (req.query.deep === '1') {
      res.json({
        состояние: 'работает',
        база: 'работает',
        времяРаботы: Math.round(process.uptime()),
        проверено: new Date().toISOString(),
      })
      return
    }
    res.json({ состояние: 'работает' })
  })

  app.get('/api/message', (_req, res) => {
    res.json({ message: 'Привет, это игра «Тайный Санта».' })
  })

  app.get('/api/metrics', (_req, res) => {
    res.json(metricsSummary())
  })

  app.get('/api/monitoring', (req, res) => {
    const token = process.env.MONITORING_TOKEN
    if (!tokensEqual(req.get('x-monitoring-token'), token)) fail(401, 'Нет доступа к мониторингу')
    res.json({
      ошибки: recentErrors().map(localizeMonitoringError),
      проверки: latestChecks().map(localizeMonitoringCheck),
    })
  })

  const authRateLimitMax = Number(process.env.AUTH_RATE_LIMIT_MAX || 20)
  app.use('/api/auth', rateLimit({ name: 'auth', windowMs: 60_000, max: authRateLimitMax }), authRouter)
  app.use('/api/games', gamesRouter)
  app.use('/api/invites', invitesRouter)
  app.use('/api/me', meRouter)
  app.use('/api/organizer-invites', organizerInvitesRouter)
  app.use('/api/randomizer', randomizerRouter)
  app.use('/api/support', supportRouter)
  app.use('/api/tenants', tenantsRouter)
  app.use('/api/themes', themesRouter)

  app.use((error, req, res, _next) => {
    if (error instanceof HttpError) {
      res.status(error.status).json({ error: { message: error.message } })
      return
    }
    const pathname = req.originalUrl.split('?')[0]
    recordError({ type: localizeMonitoringType('request_failed'), path: pathname, name: 'Ошибка запроса' })
    console.log(JSON.stringify({ уровень: 'ошибка', сообщение: 'ошибка запроса', путь: pathname }))
    res.status(500).json({ error: { message: 'Не удалось выполнить действие. Попробуйте ещё раз.' } })
  })

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(root, 'dist')))
    app.use((_req, res) => res.sendFile(path.join(root, 'dist', 'index.html')))
  }

  return app
}
