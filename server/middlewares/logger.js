export function requestLogger(req, res, next) {
  const started = Date.now()

  res.on('finish', () => {
    if (process.env.NODE_ENV === 'test') return
    console.log(
      JSON.stringify({
        уровень: 'информация',
        сообщение: 'запрос',
        метод: req.method,
        путь: req.originalUrl.split('?')[0],
        кодОтвета: res.statusCode,
        длительностьМс: Date.now() - started,
      }),
    )
  })

  next()
}
