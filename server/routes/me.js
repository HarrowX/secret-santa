import { Router } from 'express'
import { db } from '../db.js'
import { fail, HttpError } from '../http-error.js'

export const meRouter = Router()

meRouter.get('/games', (req, res) => {
  if (!req.user) fail(401, 'Нужен активный вход')

  const games = db
    .prepare(
      `
        SELECT DISTINCT g.id, g.token, g.title, g.budget, g.exchange_date, g.rules, g.theme_id,
          CASE WHEN o.id IS NOT NULL THEN o.role ELSE 'participant' END AS role
        FROM games g
        LEFT JOIN organizers o ON o.game_id = g.id AND o.user_id = ?
        LEFT JOIN participants p ON p.game_id = g.id AND p.user_id = ?
        WHERE o.id IS NOT NULL OR p.id IS NOT NULL
        ORDER BY g.id DESC
      `,
    )
    .all(req.user.id, req.user.id)

  res.json(
    games.map((game) => ({
      номер: game.id,
      кодИгры: game.token,
      название: game.title,
      бюджет: game.budget,
      датаОбмена: game.exchange_date,
      правила: game.rules,
      тема: game.theme_id,
      роль: game.role,
    })),
  )
})

meRouter.get('/past-games', (req, res) => {
  if (!req.user) fail(401, 'Нужен активный вход')

  const pastGames = db
    .prepare(
      `
        SELECT DISTINCT g.id, g.token, g.title, g.exchange_date,
          COALESCE(p.identity_token, u.token, p.invite_token) AS identity_token
        FROM games g
        JOIN participants p ON p.game_id = g.id
        LEFT JOIN users u ON u.id = p.user_id
        WHERE p.user_id = ?
        ORDER BY g.id DESC
      `,
    )
    .all(req.user.id)

  res.json(
    pastGames.map((game) => ({
      номер: game.id,
      кодИгры: game.token,
      название: game.title,
      датаОбмена: game.exchange_date,
      кодУчастия: game.identity_token,
    })),
  )
})

meRouter.get('/exchanges', (req, res) => {
  if (!req.user) fail(401, 'Нужен активный вход')

  const exchanges = db
    .prepare(
      `
      SELECT g.id AS game_id, g.token AS game_token, g.title, g.budget, g.exchange_date, g.rules,
        p.id AS participant_id, p.invite_token AS invite_token, p.name AS player_name,
        recipient.id AS receiver_id, recipient.name AS receiver_name,
        recipient.wishlist, recipient.address, recipient.notes, recipient.preferred,
        pairs.revealed_at
      FROM participants p
      JOIN games g ON g.id = p.game_id
      JOIN pairs ON pairs.from_id = p.id
      JOIN participants recipient ON recipient.id = pairs.to_id
      WHERE p.user_id = ?
      ORDER BY g.id DESC
    `,
    )
    .all(req.user.id)

  res.json(
    exchanges.map((exchange) => {
      const revealed = Boolean(exchange.revealed_at)
      return {
        номер: exchange.game_id,
        кодИгры: exchange.game_token,
        название: exchange.title,
        бюджет: exchange.budget,
        датаОбмена: exchange.exchange_date,
        правила: exchange.rules,
        номерУчастника: exchange.participant_id,
        кодПриглашения: exchange.invite_token,
        имяУчастника: exchange.player_name,
        номерПолучателя: revealed ? exchange.receiver_id : null,
        имяПолучателя: revealed ? exchange.receiver_name : null,
        желания: revealed ? exchange.wishlist : null,
        адрес: revealed ? exchange.address : null,
        заметки: revealed ? exchange.notes : null,
        предпочтения: revealed ? exchange.preferred : null,
        датаРаскрытия: revealed ? exchange.revealed_at : null,
      }
    }),
  )
})

meRouter.use((error, _req, res, next) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ ошибка: error.message })
    return
  }
  next(error)
})
