import { applyMigrations, createDatabase } from '../server/migrations.js'

function fail(message) {
  console.error(JSON.stringify({ уровень: 'ошибка', сообщение: message }))
  process.exitCode = 1
}

let database
try {
  database = createDatabase()
  const result = applyMigrations(database)
  console.log(
    JSON.stringify({
      уровень: 'информация',
      сообщение: 'миграции применены',
      применено: result.applied,
      всего: result.total,
    }),
  )
} catch {
  fail('не удалось применить миграции')
} finally {
  database?.close()
}
