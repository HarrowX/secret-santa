import { test, expect } from '@playwright/test'
import { themes } from '../../src/data/themes.js'
import { MAX_ORGANIZERS, MAX_QUESTIONS } from '../../limits.js'

async function expectDateFieldTheme(page, colorScheme, backgroundColor, borderColor, calendarColor) {
  const dateField = page.getByLabel('Дата обмена')
  await expect(dateField).toHaveCSS('color-scheme', colorScheme)
  await expect(dateField).toHaveCSS('background-color', backgroundColor)
  await expect(dateField).toHaveCSS('border-color', borderColor)
  const backgroundImage = await dateField.evaluate((element) => getComputedStyle(element).backgroundImage)
  expect(backgroundImage).toContain('data:image/svg+xml')
  expect(backgroundImage).toContain(calendarColor)
}

async function clickAddressedSaveAnswers(page, label) {
  const button = page.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(page.getByRole('button', { name: 'Сохранить ответы', exact: true })).toHaveCount(0)
  await button.click()
}

async function clickAddressedCardSubmit(page, label) {
  const button = page.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(page.getByRole('button', { name: 'Подтвердить участие', exact: true })).toHaveCount(0)
  await button.click()
}

async function expectSupportAgainButton(page, label) {
  const button = page.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(page.getByRole('button', { name: 'Написать ещё', exact: true })).toHaveCount(0)
  return button
}

async function expectSupportSubmitButton(page, label) {
  const button = page.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(page.getByRole('button', { name: 'Отправить обращение', exact: true })).toHaveCount(0)
  return button
}

async function expectSupportBusySubmit(page, label) {
  const button = page.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(page.getByRole('button', { name: 'Отправляем обращение', exact: true })).toHaveCount(0)
  return button
}

async function expectRecoveryCopyButton(scope) {
  const code = String(await scope.locator('code').first().textContent()).trim()
  const label = `Скопировать код восстановления: ••••${code.slice(-4)}`
  const button = scope.getByRole('button', { name: label, exact: true })
  await expect(button).toHaveCount(1)
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(scope.getByRole('button', { name: 'Скопировать код восстановления', exact: true })).toHaveCount(0)
  expect(await button.textContent()).not.toContain(code)
  return button
}

async function expectRecoverySubmitButton(scope, label) {
  const button = scope.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(scope.getByRole('button', { name: 'Восстановить доступ', exact: true })).toHaveCount(0)
  expect(await button.textContent()).not.toMatch(/[0-9A-F]{32}/)
  return button
}

async function expectEmptyGamesHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  const link = scope.getByRole('link', { name: 'Создайте первую игру', exact: true })
  await expect(link).toBeVisible()
  await expect(link).toHaveText('Создайте первую игру')
  await expect(link).not.toHaveAttribute('aria-label')
  await expect(scope.getByText('Пока нет игр.', { exact: true })).toHaveCount(0)
  return link
}

async function expectEmptyParticipantsHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  await expect(scope.getByText('Пока никто не присоединился', { exact: true })).toHaveCount(0)
}

async function expectEmptyExclusionsHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  await expect(scope.getByText('Исключений пока нет', { exact: true })).toHaveCount(0)
}

async function expectEmptyAnswersHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  await expect(scope.getByText('Добавьте участников, чтобы увидеть ответы', { exact: true })).toHaveCount(0)
}

async function expectEmptyQuestionsHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  await expect(scope.getByText('Вопросов пока нет', { exact: true })).toHaveCount(0)
}

async function expectEmptyPastGamesHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  await expect(
    scope.getByText('Прошлых игр пока нет. Они появятся здесь после вашего участия в игре.', { exact: true }),
  ).toHaveCount(0)
}

async function expectEmptyRemindersHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  await expect(
    scope.getByText('Напоминаний пока нет. Отправленные напоминания появятся здесь.', { exact: true }),
  ).toHaveCount(0)
}

async function expectReminderStatus(scope, label) {
  await expect(scope.getByText(label, { exact: true })).toBeVisible()
  await expect(scope.getByText('Статус неизвестен', { exact: true })).toHaveCount(0)
}

async function expectDateTime(scope, label) {
  const node = scope.getByText('Когда:', { exact: true }).locator('xpath=..').filter({ hasText: label }).first()
  await expect(node).toBeVisible()
  expect((await node.textContent()).trim()).toBe(`Когда: ${label}`)
}

async function expectEmptyNotificationsHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  await expect(scope.getByText('Уведомлений пока нет', { exact: true })).toHaveCount(0)
}

async function expectNotificationText(scope, label) {
  await expect(scope.getByText(label, { exact: true })).toBeVisible()
  await expect(scope.getByText('Изменение в игре', { exact: true })).toHaveCount(0)
}

async function expectNotificationTime(scope, label) {
  const time = scope.locator('time').filter({ hasText: label }).first()
  await expect(time).toHaveText(label)
  expect((await time.textContent()).trim()).toBe(label)
  await expect(scope.getByText('bad-date', { exact: true })).toHaveCount(0)
}

async function expectEmptyOrganizersHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  await expect(scope.getByText('Организаторов пока нет', { exact: true })).toHaveCount(0)
}

async function expectUnrevealedPairHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  await expect(
    scope.getByText(
      'Пара ещё не раскрыта. Как только организатор её откроет, здесь появятся анкета получателя и чат.',
      { exact: true },
    ),
  ).toHaveCount(0)
}

async function expectEmptyChatHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  await expect(scope.getByText('Сообщений пока нет.', { exact: true })).toHaveCount(0)
}

async function expectNoChatsHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  await expect(
    scope.getByText('Чаты появятся после раскрытия пары. До раскрытия собеседник неизвестен.', { exact: true }),
  ).toHaveCount(0)
}

async function expectCabinetRecipientHiddenHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  await expect(scope.getByText('Получатель станет известен после раскрытия пары', { exact: true })).toHaveCount(0)
}

async function expectCabinetRecipientRevealedHint(scope, hint) {
  await expect(scope.getByText(hint, { exact: true })).toBeVisible()
  await expect(scope.getByText('Вы дарите: Получатель', { exact: true })).toHaveCount(0)
}

async function expectChatContactLabel(scope, label) {
  const selectedOption = scope.getByLabel('Собеседник').locator('option:checked')
  await expect(selectedOption).toHaveText(label)
  expect((await selectedOption.textContent()).trim()).toBe(label)
  await expect(scope.getByText(`Сообщений пока нет: ${label}.`, { exact: true })).toBeVisible()
  await expect(scope.getByRole('button', { name: `Отправить сообщение: ${label}`, exact: true })).toBeVisible()
  const optionAndButtonTexts = scope.locator('option, button')
  for (const genericLabel of ['Получатель', 'Санта', 'Собеседник']) {
    await expect(optionAndButtonTexts.getByText(genericLabel, { exact: true })).toHaveCount(0)
  }
}

async function expectAuthButton(scope, label) {
  const button = scope.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(scope.getByRole('button', { name: 'Зарегистрироваться', exact: true })).toHaveCount(0)
  await expect(scope.getByRole('button', { name: 'Войти', exact: true })).toHaveCount(0)
  return button
}

async function expectLogoutButton(scope, email) {
  const label = `Выйти из аккаунта: ${email}`
  const button = scope.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(scope.getByRole('button', { name: 'Выйти', exact: true })).toHaveCount(0)
  return button
}

async function expectAddressedCreateGame(scope, title) {
  const emptyLabel = 'Создать игру: сначала введите название'
  const label = title.trim() ? `Создать игру: ${title.trim()}` : emptyLabel
  const main = scope.getByRole('main')
  const button = main.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(main.getByRole('button', { name: 'Создать игру', exact: true })).toHaveCount(0)
  await expect(main.getByRole('button', { name: 'Создать игру: укажите название', exact: true })).toHaveCount(0)
  await expect(main.getByRole('button', { name: 'Создаём игру: укажите название…', exact: true })).toHaveCount(0)
  if (title.trim()) {
    await expect(button).toBeEnabled()
  } else {
    await expect(button).toBeDisabled()
  }
  return button
}

async function clickAddressedCreateGame(scope, title) {
  const button = await expectAddressedCreateGame(scope, title)
  await button.click()
}

async function expectAddressedParticipantSave(scope, label) {
  const button = scope.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(scope.getByRole('button', { name: 'Сохранить карточку', exact: true })).toHaveCount(0)
  return button
}

async function expectParticipantGiftButtons(cardButton, name) {
  const card = cardButton.locator('xpath=..')
  if (!(await card.locator('form').isVisible())) await cardButton.click()
  const sent = card.getByRole('button', { name: `Подарок отправлен: ${name}`, exact: true })
  const received = card.getByRole('button', { name: `Подарок получен: ${name}`, exact: true })
  await expect(sent).toBeVisible()
  await expect(received).toBeVisible()
  await expect(sent).toHaveText(`Подарок отправлен: ${name}`)
  await expect(received).toHaveText(`Подарок получен: ${name}`)
  await expect(sent).not.toHaveAttribute('aria-label')
  await expect(received).not.toHaveAttribute('aria-label')
  await expect(sent).toHaveClass(/rounded-full/)
  await expect(received).toHaveClass(/rounded-full/)
  await expect(cardButton.getByRole('button')).toHaveCount(0)
  return { sent, received }
}

async function markGiftInCard(cardButton, name, kind) {
  const buttons = await expectParticipantGiftButtons(cardButton, name)
  await (kind === 'sent' ? buttons.sent : buttons.received).click()
}

async function expectAddressedSettingsSave(scope, label) {
  const button = scope.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(scope.getByRole('button', { name: 'Сохранить настройки', exact: true })).toHaveCount(0)
  return button
}

async function expectAddressedClearPairs(scope, label) {
  const button = scope.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(scope.getByRole('button', { name: 'Очистить пары, оставить исключения', exact: true })).toHaveCount(0)
  return button
}

async function expectAddressedReminderSubmit(scope, label) {
  const button = scope.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(scope.getByRole('button', { name: 'Отправить напоминание', exact: true })).toHaveCount(0)
  return button
}

async function expectCopyReminderEmails(scope, label, enabled) {
  const button = scope.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(button).toHaveClass(/rounded-full/)
  if (enabled) await expect(button).toBeEnabled()
  else await expect(button).toBeDisabled()
  return button
}

async function expectAddressedPastImport(scope, label) {
  const button = scope.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(scope.getByRole('button', { name: 'Импортировать пары', exact: true })).toHaveCount(0)
  return button
}

async function expectAddressedDrawButton(scope, label) {
  const button = scope.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(scope.getByRole('button', { name: 'Провести жеребьёвку', exact: true })).toHaveCount(0)
  await expect(scope.getByRole('button', { name: 'Перемешать заново', exact: true })).toHaveCount(0)
  return button
}

async function expectAddressedRandomizerDraw(scope, label) {
  const button = scope.getByRole('button', { name: label, exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveText(label)
  await expect(button).not.toHaveAttribute('aria-label')
  await expect(scope.getByRole('button', { name: 'Провести жеребьёвку', exact: true })).toHaveCount(0)
  return button
}

test('organizer and anonymous participants complete the game in the browser', async ({ browser }) => {
  const organizerContext = await browser.newContext()
  await organizerContext.addInitScript(() => localStorage.setItem('santa-mode', 'day'))
  const organizer = await organizerContext.newPage()

  await organizer.goto('/new')
  const origin = await organizer.evaluate(() => window.location.origin)
  await organizerContext.grantPermissions(['clipboard-read', 'clipboard-write'], { origin })
  await expect(organizer.getByLabel('Название')).toHaveAttribute('placeholder', 'Корпоратив в декабре')
  await expect(organizer.getByLabel('Бюджет')).toHaveAttribute('placeholder', '1500 ₽')
  await expect(organizer.getByLabel('Правила')).toHaveAttribute('placeholder', 'Без сладкого, до 25 декабря')
  await expect(organizer.getByLabel('Формат')).toHaveCSS('color-scheme', 'light')
  const formatField = organizer.getByLabel('Формат')
  const emptyFormatOption = formatField.getByRole('option', {
    name: 'Не использовать готовый вариант',
    exact: true,
  })
  await expect(emptyFormatOption).toHaveText('Не использовать готовый вариант')
  await expect(emptyFormatOption).toHaveAttribute('value', '')
  await expect(formatField).toHaveValue('')
  await expect(formatField.getByRole('option', { name: 'Без пресета', exact: true })).toHaveCount(0)
  await expectDateFieldTheme(organizer, 'light', 'rgba(255, 255, 255, 0.65)', 'rgba(15, 23, 42, 0.16)', '%23334155')
  await expect(organizer.locator('.theme-decor--winter').first()).toBeVisible()
  await expectAddressedCreateGame(organizer, '')
  await organizer.getByLabel('Название').fill('Браузерная игра')
  await organizer.route('**/api/games', (route) =>
    route.fulfill({ status: 400, json: { ошибка: 'Неверные данные: проверьте поля и попробуйте снова.' } }),
  )
  await clickAddressedCreateGame(organizer, 'Браузерная игра')
  const validationAlert = organizer.getByRole('alert')
  await expect(validationAlert).toBeVisible()
  await expect(validationAlert).toHaveText('Неверные данные: проверьте поля и попробуйте снова.', { exact: true })
  await organizer.unroute('**/api/games')
  await clickAddressedCreateGame(organizer, 'Браузерная игра')
  await expect(organizer).toHaveURL(/\/game\//)
  await expect(organizer.getByRole('heading', { name: 'Браузерная игра' })).toBeVisible()
  await expect(organizer.getByRole('heading', { level: 1, name: 'Браузерная игра', exact: true })).toHaveText(
    'Браузерная игра',
  )
  await expect(organizer.getByText('В игре «Браузерная игра» пока не задан.', { exact: true })).toBeVisible()
  await expect(organizer.getByText('В игре «Браузерная игра» пока не задана.', { exact: true })).toBeVisible()
  await expect(organizer.getByText('Не задан', { exact: true })).toHaveCount(0)
  await expect(organizer.getByText('Не задана', { exact: true })).toHaveCount(0)
  await expectEmptyParticipantsHint(organizer, 'В игре «Браузерная игра» пока нет участников.')
  await expect(
    organizer.getByText('В игре «Браузерная игра» нет участников с таким именем.', { exact: true }),
  ).toHaveCount(0)
  await expect(organizer.getByRole('button', { name: /Скопировать все приглашения/ })).toHaveCount(0)
  await expectEmptyExclusionsHint(organizer, 'В игре «Браузерная игра» пока нет исключений.')
  await expectEmptyAnswersHint(
    organizer,
    'В игре «Браузерная игра» ответы появятся после того, как участники заполнят анкеты.',
  )
  await expect(organizer.getByRole('button', { name: /Скопировать все ответы/ })).toHaveCount(0)
  const blankEmptyHintsPage = await organizerContext.newPage()
  await blankEmptyHintsPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, game: { ...payload.game, title: '   ' } } })
  })
  await blankEmptyHintsPage.route('**/api/games/*/organizers', (route) => route.fulfill({ json: [] }))
  await blankEmptyHintsPage.goto(organizer.url())
  const blankGameHeading = blankEmptyHintsPage.getByRole('heading', {
    level: 1,
    name: 'Игра без названия',
    exact: true,
  })
  await expect(blankGameHeading).toBeVisible()
  await expect(blankGameHeading).toHaveText('Игра без названия')
  await expect(blankEmptyHintsPage.getByRole('heading', { level: 1, name: 'Загрузка игры', exact: true })).toHaveCount(
    0,
  )
  await expectEmptyParticipantsHint(blankEmptyHintsPage, 'В этой игре пока нет участников.')
  await expect(
    blankEmptyHintsPage.getByText('В этой игре нет участников с таким именем.', { exact: true }),
  ).toHaveCount(0)
  await expectEmptyExclusionsHint(blankEmptyHintsPage, 'В этой игре пока нет исключений.')
  await expectEmptyAnswersHint(
    blankEmptyHintsPage,
    'В этой игре ответы появятся после того, как участники заполнят анкеты.',
  )
  await expectEmptyQuestionsHint(blankEmptyHintsPage, 'В этой игре пока нет вопросов.')
  await expectEmptyPastGamesHint(
    blankEmptyHintsPage,
    'В этой игре пока нет прошлых игр. Они появятся после вашего участия в другой игре.',
  )
  await expectEmptyOrganizersHint(blankEmptyHintsPage, 'В этой игре пока нет организаторов.')
  await expectEmptyRemindersHint(
    blankEmptyHintsPage,
    'В этой игре пока нет напоминаний. Отправленные напоминания появятся здесь.',
  )
  await expect(blankEmptyHintsPage.getByText('В игре «эта игра» пока нет участников.', { exact: true })).toHaveCount(0)
  await expect(blankEmptyHintsPage.getByText('В игре «эта игра» пока нет исключений.', { exact: true })).toHaveCount(0)
  await expect(
    blankEmptyHintsPage.getByText('В игре «эта игра» ответы появятся после того, как участники заполнят анкеты.', {
      exact: true,
    }),
  ).toHaveCount(0)
  await expect(blankEmptyHintsPage.getByText('В игре «эта игра» пока нет вопросов.', { exact: true })).toHaveCount(0)
  await expect(
    blankEmptyHintsPage.getByText(
      'В игре «эта игра» пока нет прошлых игр. Они появятся после вашего участия в другой игре.',
      { exact: true },
    ),
  ).toHaveCount(0)
  await expect(blankEmptyHintsPage.getByText('В игре «эта игра» пока нет организаторов.', { exact: true })).toHaveCount(
    0,
  )
  await expect(
    blankEmptyHintsPage.getByText('В игре «эта игра» пока нет напоминаний. Отправленные напоминания появятся здесь.', {
      exact: true,
    }),
  ).toHaveCount(0)
  await expect(blankEmptyHintsPage.getByText('В этой игре пока не задан.', { exact: true })).toBeVisible()
  await expect(blankEmptyHintsPage.getByText('В этой игре пока не задана.', { exact: true })).toBeVisible()
  await expect(blankEmptyHintsPage.getByText('В игре «эта игра» пока не задан.', { exact: true })).toHaveCount(0)
  await expect(blankEmptyHintsPage.getByText('В игре «эта игра» пока не задана.', { exact: true })).toHaveCount(0)
  await expect(blankEmptyHintsPage.getByLabel('Участник для отметки подарка')).toHaveCount(0)
  await expect(blankEmptyHintsPage.getByRole('button', { name: /Подарок отправлен: / })).toHaveCount(0)
  await expect(blankEmptyHintsPage.getByRole('button', { name: /Подарок получен: / })).toHaveCount(0)
  const blankPastSelect = blankEmptyHintsPage.getByLabel('Прошлая игра для импорта пар')
  await expect(blankPastSelect).toBeVisible()
  await expect(blankPastSelect).not.toHaveAttribute('aria-label')
  await expect(blankPastSelect.locator('option[value=""]')).toHaveText('Выберите прошлую игру в этой игре')
  const blankPastGamesSection = blankEmptyHintsPage
    .getByRole('heading', { name: 'Прошлые игры', exact: true })
    .locator('xpath=../..')
  await expect(
    blankPastGamesSection.getByRole('button', {
      name: 'Импортировать пары из игры: выберите прошлую игру в этой игре',
      exact: true,
    }),
  ).toBeVisible()
  for (const oldText of [
    'Выберите участника',
    'Отметить подарок отправленным: выберите участника',
    'Отметить подарок полученным: выберите участника',
    'Выберите прошлую игру',
    'Импортировать пары из игры: выберите прошлую игру',
    'в игре «эта игра»',
  ]) {
    await expect(blankEmptyHintsPage.getByText(oldText, { exact: true })).toHaveCount(0)
  }
  await blankEmptyHintsPage.close()
  await organizer.getByLabel('Название вопроса').fill('Любимый цвет')
  await organizer.getByRole('button', { name: 'Добавить вопрос: Любимый цвет', exact: true }).click()
  await expect(organizer.getByText('Любимый цвет · Текст', { exact: true })).toBeVisible()
  const gameTokenPrefix = new URL(organizer.url()).pathname.split('/').filter(Boolean).pop().slice(0, 8)
  const gameHeader = organizer.getByRole('heading', { name: 'Браузерная игра' }).locator('xpath=..')
  await expect(gameHeader.getByText('Игра', { exact: true })).toBeVisible()
  await expect(gameHeader.getByText(gameTokenPrefix, { exact: false })).toHaveCount(0)
  await expect(gameHeader.getByText('Игра · —', { exact: false })).toHaveCount(0)
  await expect(
    organizer.getByText('Добавляйте участников, выполняйте жеребьёвку и настраивайте пары вручную', { exact: true }),
  ).toBeVisible()
  await expect(organizer.getByText('распределите пары', { exact: false })).toHaveCount(0)
  await expect(organizer.getByLabel('Название', { exact: true })).not.toHaveAttribute('aria-label')
  await expect(organizer.getByLabel('Бюджет')).not.toHaveAttribute('aria-label')
  await expect(organizer.getByLabel('Дата обмена')).not.toHaveAttribute('aria-label')
  await expect(organizer.getByLabel('Формат')).not.toHaveAttribute('aria-label')
  await expect(organizer.getByLabel('Формат').locator('option[value=""]')).toHaveText(
    'Не использовать готовый вариант',
    {
      exact: true,
    },
  )
  await expect(organizer.getByText('Без формата', { exact: true })).toHaveCount(0)
  await expect(organizer.getByLabel('Тема')).not.toHaveAttribute('aria-label')
  await expect(organizer.getByLabel('Правила')).not.toHaveAttribute('aria-label')
  await expect(organizer.getByLabel('Адрес игры')).not.toHaveAttribute('aria-label')
  await expect(organizer.getByText('Адрес игры', { exact: true })).toBeVisible()
  await expect(organizer.getByText('Адрес игры на поддомене', { exact: true })).toHaveCount(0)
  const notifications = organizer.getByRole('region', { name: 'Уведомления об изменениях' })
  await expect(notifications).not.toHaveAttribute('aria-label')
  const notificationsHeading = notifications.getByRole('heading', { name: 'Уведомления об изменениях' })
  await expect(notificationsHeading).toBeVisible()
  const notificationsTitleId = await notificationsHeading.getAttribute('id')
  expect(notificationsTitleId).toBeTruthy()
  await expect(notifications).toHaveAttribute('aria-labelledby', notificationsTitleId)
  await expect(notifications).not.toHaveAttribute('aria-labelledby', 'notifications-title')
  const refreshNotifications = notifications.getByRole('button', {
    name: 'Обновить уведомления: в игре «Браузерная игра»',
    exact: true,
  })
  await expect(refreshNotifications).toHaveText('Обновить уведомления: в игре «Браузерная игра»')
  await expect(notifications.getByRole('button', { name: 'Обновить уведомления', exact: true })).toHaveCount(0)
  await expect(
    notifications.getByRole('button', { name: 'Обновить уведомления: Браузерная игра', exact: true }),
  ).toHaveCount(0)
  await expect(refreshNotifications).not.toHaveAttribute('aria-label')
  const refreshResponse = organizer.waitForResponse(
    (response) => response.url().includes('/notifications') && response.request().method() === 'GET',
  )
  await refreshNotifications.click()
  expect((await refreshResponse).status()).toBe(200)
  await expectEmptyNotificationsHint(organizer, 'В игре «Браузерная игра» пока нет уведомлений.')
  await expect(
    organizer.getByText(
      'До 1000 символов, выбранные получатели и один текст можно отправить тем же получателям только один раз',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(organizer.getByText('защита от повторов', { exact: false })).toHaveCount(0)
  await expect(organizer.getByText('статусы доставки', { exact: false })).toHaveCount(0)
  await expectEmptyRemindersHint(
    organizer,
    'В игре «Браузерная игра» пока нет напоминаний. Отправленные напоминания появятся здесь.',
  )
  await expect(organizer.getByText('Текст напоминания', { exact: true })).toBeVisible()
  const reminderText = organizer.getByLabel('Текст напоминания')
  await expect(reminderText).toBeVisible()
  await expect(reminderText).not.toHaveAttribute('aria-label')
  await expect(reminderText).toHaveAttribute('placeholder', 'Напоминаю: обмен подарками 25 декабря')
  const tenantInput = organizer.getByLabel('Адрес игры')
  await expect(tenantInput).toHaveAttribute('placeholder', 'korporativ-2026')
  const emptySaveTenantLabel = 'Сохранить адрес игры: введите адрес в игре «Браузерная игра»'
  const emptySaveTenantButton = organizer.getByRole('button', { name: emptySaveTenantLabel, exact: true })
  await expect(emptySaveTenantButton).toBeVisible()
  await expect(emptySaveTenantButton).toBeDisabled()
  await expect(emptySaveTenantButton).toHaveText(emptySaveTenantLabel)
  await expect(emptySaveTenantButton).not.toHaveAttribute('aria-label')
  await expect(organizer.getByRole('button', { name: 'Сохранить адрес игры', exact: true })).toHaveCount(0)
  await tenantInput.fill('browser-tenant-link')
  const saveTenantLabel = 'Сохранить адрес игры: browser-tenant-link'
  const saveTenantButton = organizer.getByRole('button', { name: saveTenantLabel, exact: true })
  await expect(saveTenantButton).toBeVisible()
  await expect(saveTenantButton).toBeEnabled()
  await expect(saveTenantButton).toHaveText(saveTenantLabel)
  await expect(saveTenantButton).not.toHaveAttribute('aria-label')
  await expect(organizer.getByRole('button', { name: 'Сохранить адрес', exact: true })).toHaveCount(0)
  await expect(organizer.getByRole('button', { name: 'Сохранить адрес игры', exact: true })).toHaveCount(0)
  await tenantInput.fill('')
  const clearedSaveTenantButton = organizer.getByRole('button', { name: emptySaveTenantLabel, exact: true })
  await expect(clearedSaveTenantButton).toBeVisible()
  await expect(clearedSaveTenantButton).toBeDisabled()
  await expect(clearedSaveTenantButton).toHaveText(emptySaveTenantLabel)
  await expect(clearedSaveTenantButton).not.toHaveAttribute('aria-label')
  await expect(organizer.getByRole('button', { name: 'Сохранить адрес игры: введите адрес', exact: true })).toHaveCount(
    0,
  )
  await tenantInput.fill('browser-tenant-link')
  await saveTenantButton.click()
  const tenantLinkLabel = 'Открыть адрес игры: в игре «Браузерная игра»'
  const tenantLink = organizer.getByRole('link', { name: tenantLinkLabel, exact: true })
  await expect(tenantLink).toBeVisible()
  await expect(tenantLink).toHaveText(tenantLinkLabel)
  await expect(organizer.getByRole('link', { name: 'Открыть адрес игры', exact: true })).toHaveCount(0)
  await expect(tenantLink).not.toHaveAttribute('aria-label')
  await expect(tenantLink).toHaveAttribute('target', '_blank')
  await expect(tenantLink).toHaveAttribute('rel', 'noopener noreferrer')
  await expect(saveTenantButton).toHaveText(saveTenantLabel)
  expect(await saveTenantButton.textContent()).not.toContain('http')
  const tenantUrl = String(await tenantLink.locator('xpath=..').locator('span').textContent()).trim()
  await expect(tenantLink).toHaveAttribute('href', tenantUrl)
  expect(new URL(tenantUrl).hostname.startsWith('browser-tenant-link.')).toBe(true)
  await expect(organizer.getByText('Получатели напоминания', { exact: true })).toBeVisible()
  const reminderRecipients = organizer.getByLabel('Получатели напоминания')
  await expect(reminderRecipients).toBeVisible()
  await expect(reminderRecipients).not.toHaveAttribute('aria-label')
  await expect(
    organizer
      .locator('label')
      .filter({ has: organizer.getByLabel('Прошлая игра для импорта пар') })
      .locator('span')
      .getByText('Прошлая игра для импорта пар', { exact: true }),
  ).toBeVisible()
  const pastGameSelect = organizer.getByLabel('Прошлая игра для импорта пар')
  await expect(pastGameSelect).toBeVisible()
  await expect(pastGameSelect).not.toHaveAttribute('aria-label')
  await expectEmptyPastGamesHint(
    organizer,
    'В игре «Браузерная игра» пока нет прошлых игр. Они появятся после вашего участия в другой игре.',
  )
  await expect(organizer.getByText('Войдите и поучаствуйте в игре', { exact: false })).toHaveCount(0)
  const progressCard = organizer.getByRole('heading', { name: 'Прогресс игры', exact: true }).locator('xpath=..')
  const giftInstruction = 'Отмечайте подарки прямо в карточке участника — прогресс обновится сразу.'
  await expect(progressCard.getByText(giftInstruction, { exact: true })).toBeVisible()
  await expect(progressCard.getByText('Отметить подарок', { exact: true })).toHaveCount(0)
  await expect(progressCard.getByText('Статус подарка', { exact: false })).toHaveCount(0)
  await expect(organizer.getByLabel('Участник для отметки подарка')).toHaveCount(0)
  await expect(organizer.getByRole('button', { name: /Подарок отправлен: / })).toHaveCount(0)
  await expect(organizer.getByRole('button', { name: /Подарок получен: / })).toHaveCount(0)

  await expect(organizer.getByText('Имя участника', { exact: true })).toBeVisible()
  await expect(organizer.getByLabel('Имя участника')).toHaveAttribute('placeholder', 'Аня')
  await expect(organizer.getByLabel('Имя участника')).not.toHaveAttribute('aria-label')
  await expect(organizer.getByText('Список имён через запятую', { exact: true })).toBeVisible()
  await expect(organizer.getByLabel('Список имён через запятую')).toHaveAttribute('placeholder', 'Аня, Борис, Вика')
  await expect(organizer.getByLabel('Список имён через запятую')).not.toHaveAttribute('aria-label')
  const emptyAddListLabel = 'Добавить список: введите имена в игре «Браузерная игра»'
  const emptyAddListButton = organizer.getByRole('button', { name: emptyAddListLabel, exact: true })
  await expect(emptyAddListButton).toBeVisible()
  await expect(emptyAddListButton).toBeDisabled()
  await expect(emptyAddListButton).toHaveText(emptyAddListLabel)
  await expect(emptyAddListButton).not.toHaveAttribute('aria-label')
  await expect(organizer.getByRole('button', { name: 'Добавить список: введите имена', exact: true })).toHaveCount(0)
  await expect(
    organizer.getByRole('button', {
      name: 'Добавить список: введите имена в игре «эта игра»',
      exact: true,
    }),
  ).toHaveCount(0)
  await expect(organizer.getByRole('button', { name: 'Добавить список', exact: true })).toHaveCount(0)
  await organizer.getByLabel('Список имён через запятую').fill('Аня, Борис')
  await expect(organizer.getByRole('button', { name: 'Добавить список: Аня, Борис', exact: true })).toBeVisible()
  await organizer.getByRole('button', { name: 'Добавить список: Аня, Борис', exact: true }).click()
  const participantsCard = organizer.getByRole('heading', { name: 'Участники', exact: true }).locator('xpath=..')
  await expect(participantsCard.getByText('Поиск участника', { exact: true })).toBeVisible()
  const participantSearch = participantsCard.getByLabel('Поиск участника')
  await expect(participantSearch).toBeVisible()
  await expect(participantSearch).toHaveAttribute('placeholder', 'Например, Аня')
  await expect(participantSearch).not.toHaveAttribute('aria-label')
  await expect(participantsCard.getByText('Статус участника', { exact: true })).toBeVisible()
  const participantStatus = participantsCard.getByLabel('Статус участника')
  await expect(participantStatus).toBeVisible()
  await expect(participantStatus).not.toHaveAttribute('aria-label')
  await expect(participantStatus).toHaveClass(/rounded-xl/)
  await expect(participantStatus.locator('option')).toHaveText(['Все', 'Участвует', 'Ожидаем'])
  await expect(participantsCard.getByText('Сортировка участников', { exact: true })).toBeVisible()
  const participantSort = participantsCard.getByLabel('Сортировка участников')
  await expect(participantSort).toBeVisible()
  await expect(participantSort).not.toHaveAttribute('aria-label')
  await expect(participantSort).toHaveClass(/rounded-xl/)
  await expect(participantSort.locator('option')).toHaveText([
    'Как в списке',
    'Сначала ожидающие',
    'Сначала участвующие',
  ])
  await expect(participantSort).toHaveValue('list')
  const statusNoMatchHint = participantsCard.getByText('В игре «Браузерная игра» нет участников с таким статусом.', {
    exact: true,
  })
  await expect(statusNoMatchHint).toHaveCount(0)
  await participantStatus.selectOption('filled')
  const aniaCard = participantsCard.getByRole('button', { name: /Аня.*(участвует|ожидаем)/ })
  const borisCard = participantsCard.getByRole('button', { name: /Борис.*(участвует|ожидаем)/ })
  const noMatchHint = participantsCard.getByText('В игре «Браузерная игра» нет участников с таким именем.', {
    exact: true,
  })
  await expect(aniaCard).toHaveCount(0)
  await expect(borisCard).toHaveCount(0)
  await expect(statusNoMatchHint).toBeVisible()
  await expect(noMatchHint).toHaveCount(0)
  await participantStatus.selectOption('waiting')
  await expect(aniaCard).toHaveCount(1)
  await expect(borisCard).toHaveCount(1)
  await expect(statusNoMatchHint).toHaveCount(0)
  await participantStatus.selectOption('all')
  await expect(noMatchHint).toHaveCount(0)
  await participantSearch.fill('бор')
  await expect(borisCard).toHaveCount(1)
  await expect(aniaCard).toHaveCount(0)
  await expect(noMatchHint).toHaveCount(0)
  await participantSearch.fill('Вика')
  await expect(aniaCard).toHaveCount(0)
  await expect(borisCard).toHaveCount(0)
  await expect(noMatchHint).toBeVisible()
  await expect(participantsCard.getByText('В этой игре нет участников с таким именем.', { exact: true })).toHaveCount(0)
  await participantSearch.fill('')
  await expect(aniaCard).toHaveCount(1)
  await expect(borisCard).toHaveCount(1)
  await expect(noMatchHint).toHaveCount(0)
  await expectParticipantGiftButtons(aniaCard, 'Аня')
  await expectParticipantGiftButtons(borisCard, 'Борис')

  const blankSearchPage = await organizerContext.newPage()
  await blankSearchPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, game: { ...payload.game, title: '   ' } } })
  })
  await blankSearchPage.goto(organizer.url())
  const blankParticipantsCard = blankSearchPage
    .getByRole('heading', { name: 'Участники', exact: true })
    .locator('xpath=..')
  const blankParticipantSearch = blankParticipantsCard.getByLabel('Поиск участника')
  const blankParticipantStatus = blankParticipantsCard.getByLabel('Статус участника')
  await expect(blankParticipantStatus.locator('option')).toHaveText(['Все', 'Участвует', 'Ожидаем'])
  await blankParticipantStatus.selectOption('filled')
  await expect(
    blankParticipantsCard.getByText('В этой игре нет участников с таким статусом.', { exact: true }),
  ).toBeVisible()
  await expect(
    blankParticipantsCard.getByText('В игре «эта игра» нет участников с таким статусом.', { exact: true }),
  ).toHaveCount(0)
  await blankParticipantStatus.selectOption('all')
  await blankParticipantSearch.fill('Вика')
  await expect(
    blankParticipantsCard.getByText('В этой игре нет участников с таким именем.', { exact: true }),
  ).toBeVisible()
  await expect(
    blankParticipantsCard.getByText('В игре «эта игра» нет участников с таким именем.', { exact: true }),
  ).toHaveCount(0)
  await blankSearchPage.close()

  await expect(organizer.getByLabel('Участник для отметки подарка')).toHaveCount(0)
  await expect(organizer.getByRole('button', { name: 'Подарок отправлен', exact: true })).toHaveCount(0)
  await expect(organizer.getByRole('button', { name: 'Подарок получен', exact: true })).toHaveCount(0)
  const aniaActions = await expectParticipantGiftButtons(aniaCard, 'Аня')
  const borisActions = await expectParticipantGiftButtons(borisCard, 'Борис')
  expect(aniaActions).toBeTruthy()
  expect(borisActions).toBeTruthy()
  const sentProgress = progressCard.locator('div').filter({ hasText: 'Отправили подарок' }).last()
  await expect(sentProgress.locator('span').last()).toHaveText('0%')
  await markGiftInCard(aniaCard, 'Аня', 'sent')
  await expect(sentProgress.locator('span').last()).toHaveText('50%')

  const aniaLink = organizer.getByRole('button', {
    name: 'Скопировать ссылку-приглашение для Аня — в игре «Браузерная игра»',
    exact: true,
  })
  const borisLink = organizer.getByRole('button', {
    name: 'Скопировать ссылку-приглашение для Борис — в игре «Браузерная игра»',
    exact: true,
  })
  await expect(aniaLink).toBeVisible()
  await expect(borisLink).toBeVisible()
  await expect(aniaLink).toHaveText('Скопировать ссылку-приглашение для Аня — в игре «Браузерная игра»')
  await expect(borisLink).toHaveText('Скопировать ссылку-приглашение для Борис — в игре «Браузерная игра»')
  await expect(
    organizer.getByRole('button', { name: 'Скопировать ссылку-приглашение для Аня', exact: true }),
  ).toHaveCount(0)
  await expect(aniaLink).not.toHaveAttribute('aria-label')
  await expect(borisLink).not.toHaveAttribute('aria-label')
  const aniaUrl = (await aniaLink.locator('xpath=..').locator('span').nth(1).textContent()).trim()
  const borisUrl = (await borisLink.locator('xpath=..').locator('span').nth(1).textContent()).trim()
  await aniaLink.click()
  expect(await organizer.evaluate(() => navigator.clipboard.readText())).toBe(aniaUrl)
  await borisLink.click()
  expect(await organizer.evaluate(() => navigator.clipboard.readText())).toBe(borisUrl)

  const copyAllInvitesLabel = 'Скопировать все приглашения: в игре «Браузерная игра»'
  const copyAllInvites = organizer.getByRole('button', { name: copyAllInvitesLabel, exact: true })
  await expect(organizer.getByRole('button', { name: /Скопировать все приглашения/ })).toHaveCount(1)
  await expect(copyAllInvites).toBeVisible()
  await expect(copyAllInvites).toHaveText(copyAllInvitesLabel)
  await expect(copyAllInvites).not.toHaveAttribute('aria-label')
  await expect(organizer.getByRole('button', { name: 'Скопировать все приглашения', exact: true })).toHaveCount(0)
  await expect(
    organizer.getByRole('button', { name: 'Скопировать все приглашения: в этой игре', exact: true }),
  ).toHaveCount(0)
  await copyAllInvites.click()
  expect(await organizer.evaluate(() => navigator.clipboard.readText())).toBe(`Аня: ${aniaUrl}\nБорис: ${borisUrl}`)
  const copiedAllInvitesStatus = organizer
    .locator('p[role="status"][aria-live="polite"]')
    .filter({ hasText: 'Все приглашения скопированы: в игре «Браузерная игра»' })
  await expect(copiedAllInvitesStatus).toBeVisible()
  await expect(copiedAllInvitesStatus).toHaveClass(/text-emerald-300/)

  await organizer.evaluate(() => {
    const original = navigator.clipboard.writeText.bind(navigator.clipboard)
    navigator.clipboard.writeText = () => Promise.reject(new Error('copy failed'))
    window.__restoreCopyAllInvites = () => {
      navigator.clipboard.writeText = original
    }
  })
  await copyAllInvites.click()
  const failedCopyAllInvitesStatus = organizer
    .locator('p[role="status"][aria-live="polite"]')
    .filter({ hasText: 'Не удалось скопировать все приглашения: в игре «Браузерная игра»' })
  await expect(failedCopyAllInvitesStatus).toBeVisible()
  await expect(failedCopyAllInvitesStatus).toHaveClass(/text-rose-300/)
  await organizer.evaluate(() => window.__restoreCopyAllInvites())

  const blankInvitesPage = await organizerContext.newPage()
  await blankInvitesPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, game: { ...payload.game, title: '   ' } } })
  })
  await blankInvitesPage.goto(organizer.url())
  const blankCopyAllInvites = blankInvitesPage.getByRole('button', {
    name: 'Скопировать все приглашения: в этой игре',
    exact: true,
  })
  await expect(blankCopyAllInvites).toBeVisible()
  await expect(blankCopyAllInvites).toHaveText('Скопировать все приглашения: в этой игре')
  await expect(blankCopyAllInvites).not.toHaveAttribute('aria-label')
  await expect(
    blankInvitesPage.getByRole('button', { name: 'Скопировать все приглашения: в игре «эта игра»', exact: true }),
  ).toHaveCount(0)
  await blankInvitesPage.close()

  const aniaContext = await browser.newContext()
  const ania = await aniaContext.newPage()
  await ania.goto(aniaUrl)
  await expect(ania.getByLabel('Почта (необязательно)', { exact: true })).toHaveAttribute(
    'placeholder',
    'name@example.com',
  )
  await expect(ania.getByLabel('Email по желанию', { exact: true })).toHaveCount(0)
  await expect(ania.getByLabel('Желания')).toHaveAttribute('placeholder', 'Книга "Мастер и Маргарита"')
  await expect(ania.getByLabel('Адрес доставки')).toHaveAttribute('placeholder', 'Москва, ул. Лесная, 5')
  await expect(ania.getByLabel('С кем хотите играть')).toHaveAttribute('placeholder', 'Аня, Борис, Вика')
  await expect(ania.getByLabel('Заметки организатору')).toHaveAttribute('placeholder', 'Не звонить после 21:00')
  await expect(ania.getByLabel('Код участия из прошлой игры (необязательно)')).toHaveAttribute(
    'placeholder',
    'Например, A1B2C3D4E5F60718293A4B5C6D7E8F90',
  )
  await expect(ania.getByLabel('Код участия из прошлой игры (необязательно)')).not.toHaveAttribute(
    'placeholder',
    'Например, A1B2-C3D4',
  )
  await expect(ania.getByLabel('Почта (необязательно)', { exact: true })).not.toHaveAttribute('aria-label')
  await expect(ania.getByLabel('Желания')).not.toHaveAttribute('aria-label')
  await expect(ania.getByLabel('Адрес доставки')).not.toHaveAttribute('aria-label')
  await expect(ania.getByLabel('С кем хотите играть')).not.toHaveAttribute('aria-label')
  await expect(ania.getByLabel('Заметки организатору')).not.toHaveAttribute('aria-label')
  await expect(ania.getByLabel('Код участия из прошлой игры (необязательно)')).not.toHaveAttribute('aria-label')
  await ania.getByLabel('Почта (необязательно)', { exact: true }).fill('ania@example.test')
  await ania.getByLabel('Желания').fill('Книга для Ани')
  await clickAddressedCardSubmit(ania, 'Подтвердить участие: в игре «Браузерная игра»')
  await expectUnrevealedPairHint(
    ania,
    'В игре «Браузерная игра» пара ещё не раскрыта. Как только организатор её откроет, здесь появятся анкета получателя и чат.',
  )
  await expectNoChatsHint(
    ania,
    'В игре «Браузерная игра» чаты появятся после раскрытия пары. До раскрытия собеседник неизвестен.',
  )
  const blankChatsPage = await aniaContext.newPage()
  await blankChatsPage.route('**/api/invites/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, игра: { ...payload.игра, название: '   ' } } })
  })
  await blankChatsPage.goto(aniaUrl)
  await expectUnrevealedPairHint(
    blankChatsPage,
    'В этой игре пара ещё не раскрыта. Как только организатор её откроет, здесь появятся анкета получателя и чат.',
  )
  await expect(
    blankChatsPage.getByText(
      'В игре «эта игра» пара ещё не раскрыта. Как только организатор её откроет, здесь появятся анкета получателя и чат.',
      { exact: true },
    ),
  ).toHaveCount(0)
  await expectNoChatsHint(
    blankChatsPage,
    'В этой игре чаты появятся после раскрытия пары. До раскрытия собеседник неизвестен.',
  )
  await expect(
    blankChatsPage.getByText(
      'В игре «эта игра» чаты появятся после раскрытия пары. До раскрытия собеседник неизвестен.',
      { exact: true },
    ),
  ).toHaveCount(0)
  await blankChatsPage.close()
  await expect(ania.getByText('Вы дарите')).toHaveCount(0)
  await ania.getByLabel('Любимый цвет', { exact: true }).fill('Синий')
  await clickAddressedSaveAnswers(ania, 'Сохранить ответы: Вопросы в игре «Браузерная игра»')
  await expect(ania.getByRole('textbox', { name: 'Любимый цвет', exact: true })).toHaveValue('Синий')

  const borisContext = await browser.newContext()
  const boris = await borisContext.newPage()
  await boris.goto(borisUrl)
  await boris.getByLabel('Желания').fill('Книга')
  await clickAddressedCardSubmit(boris, 'Подтвердить участие: в игре «Браузерная игра»')
  await expect(boris.getByText('Вы в игре')).toBeVisible()
  await boris.getByLabel('Любимый цвет', { exact: true }).fill('Зелёный')
  await clickAddressedSaveAnswers(boris, 'Сохранить ответы: Вопросы в игре «Браузерная игра»')
  await expect(boris.getByRole('textbox', { name: 'Любимый цвет', exact: true })).toHaveValue('Зелёный')
  await organizer.reload()
  const copyAllAnswersLabel = 'Скопировать все ответы: в игре «Браузерная игра»'
  const copyAllAnswers = organizer.getByRole('button', { name: copyAllAnswersLabel, exact: true })
  await expect(organizer.getByRole('button', { name: /Скопировать все ответы/ })).toHaveCount(1)
  await expect(copyAllAnswers).toBeVisible()
  await expect(copyAllAnswers).toHaveText(copyAllAnswersLabel)
  await expect(copyAllAnswers).not.toHaveAttribute('aria-label')
  await expect(organizer.getByRole('button', { name: 'Скопировать все ответы', exact: true })).toHaveCount(0)
  await copyAllAnswers.click()
  expect(await organizer.evaluate(() => navigator.clipboard.readText())).toBe(
    'Аня:\nЛюбимый цвет: Синий\n\nБорис:\nЛюбимый цвет: Зелёный',
  )
  const copiedAllAnswersStatus = organizer
    .locator('p[role="status"][aria-live="polite"]')
    .filter({ hasText: 'Ответы скопированы: в игре «Браузерная игра»' })
  await expect(copiedAllAnswersStatus).toBeVisible()
  await expect(copiedAllAnswersStatus).toHaveClass(/text-emerald-300/)

  await organizer.evaluate(() => {
    const original = navigator.clipboard.writeText.bind(navigator.clipboard)
    navigator.clipboard.writeText = () => Promise.reject(new Error('copy failed'))
    window.__restoreCopyAllAnswers = () => {
      navigator.clipboard.writeText = original
    }
  })
  await copyAllAnswers.click()
  const failedCopyAllAnswersStatus = organizer
    .locator('p[role="status"][aria-live="polite"]')
    .filter({ hasText: 'Не удалось скопировать все ответы: в игре «Браузерная игра»' })
  await expect(failedCopyAllAnswersStatus).toBeVisible()
  await expect(failedCopyAllAnswersStatus).toHaveClass(/text-rose-300/)
  await organizer.evaluate(() => window.__restoreCopyAllAnswers())

  const blankAnswersPage = await organizerContext.newPage()
  await blankAnswersPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, game: { ...payload.game, title: '   ' } } })
  })
  await blankAnswersPage.goto(organizer.url())
  const blankCopyAllAnswers = blankAnswersPage.getByRole('button', {
    name: 'Скопировать все ответы: в этой игре',
    exact: true,
  })
  await expect(blankCopyAllAnswers).toBeVisible()
  await expect(blankCopyAllAnswers).toHaveText('Скопировать все ответы: в этой игре')
  await expect(blankCopyAllAnswers).not.toHaveAttribute('aria-label')
  await expect(
    blankAnswersPage.getByRole('button', { name: 'Скопировать все ответы: в игре «эта игра»', exact: true }),
  ).toHaveCount(0)
  await blankAnswersPage.close()
  await expect(
    organizer.getByText('В игре «Браузерная игра» ответы появятся после того, как участники заполнят анкеты.', {
      exact: true,
    }),
  ).toHaveCount(0)
  await expect(
    organizer.getByText(
      'Исключения сохраняются при повторной жеребьёвке и очистке пар; ручные пары сохраняются только при повторной жеребьёвке',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(organizer.getByText(/ручные пары сохраняются при.*очистке пар/i)).toHaveCount(0)
  await expect(organizer.getByText('Ограничения сохраняются', { exact: false })).toHaveCount(0)
  const organizerCard = organizer.getByRole('heading', { name: 'Организатор', exact: true }).locator('xpath=../..')
  const pairsCard = organizer.getByRole('heading', { name: 'Пары', exact: true }).locator('xpath=../..')
  await expectAddressedDrawButton(organizerCard, 'Провести жеребьёвку: в игре «Браузерная игра»')
  await expectAddressedDrawButton(pairsCard, 'Провести жеребьёвку: в игре «Браузерная игра»')
  await expect(pairsCard.locator('ol > li').first()).toHaveText(
    'Пары появятся после жеребьёвки. Нажмите «Провести жеребьёвку: в игре «Браузерная игра»», когда все участники будут готовы.',
  )
  await expect(
    pairsCard.getByText(
      'Пары появятся после жеребьёвки. Нажмите «Провести жеребьёвку», когда все участники будут готовы.',
      { exact: true },
    ),
  ).toHaveCount(0)
  await expect(pairsCard.getByText('Пары ещё не распределены', { exact: false })).toHaveCount(0)

  for (const [name, text] of [
    ['Кто не дарит', 'Кто не дарит'],
    ['Кому не дарит', 'Кому не дарит'],
    ['Кто дарит в ручной паре', 'Кто дарит в ручной паре'],
    ['Кому дарит в ручной паре', 'Кому дарит в ручной паре'],
  ]) {
    await expect(
      organizer
        .locator('label')
        .filter({ has: organizer.getByLabel(name) })
        .locator('span')
        .getByText(text, { exact: true }),
    ).toBeVisible()
    await expect(organizer.getByLabel(name)).toBeVisible()
    await expect(organizer.getByLabel(name)).not.toHaveAttribute('aria-label')
  }

  for (const [label, optionText] of [
    ['Кто не дарит', 'Кто не дарит в игре «Браузерная игра»'],
    ['Кому не дарит', 'Кому не дарит в игре «Браузерная игра»'],
    ['Кто дарит в ручной паре', 'Кто дарит в игре «Браузерная игра»'],
    ['Кому дарит в ручной паре', 'Кому дарит в игре «Браузерная игра»'],
  ]) {
    await expect(organizer.getByLabel(label).locator('option[value=""]')).toHaveText(optionText)
  }
  await expect(
    organizer.getByRole('button', {
      name: 'Зафиксировать пару: выберите двух участников в игре «Браузерная игра»',
      exact: true,
    }),
  ).toBeVisible()
  await expect(
    organizer.getByRole('button', { name: 'Зафиксировать пару: выберите двух участников', exact: true }),
  ).toHaveCount(0)
  await expect(organizer.getByRole('button', { name: 'Исключить: выберите двух участников', exact: true })).toHaveCount(
    0,
  )
  await expect(organizer.getByText('в игре «эта игра»', { exact: true })).toHaveCount(0)
  await expect(
    organizer.getByRole('button', {
      name: 'Зафиксировать пару: Выберите участника дарит Выберите участника',
      exact: true,
    }),
  ).toHaveCount(0)
  await organizer.getByLabel('Кто дарит в ручной паре').selectOption({ label: 'Аня' })
  await organizer.getByLabel('Кому дарит в ручной паре').selectOption({ label: 'Аня' })
  const samePersonPairButton = organizer.getByRole('button', {
    name: 'Зафиксировать пару: Аня дарит Аня',
    exact: true,
  })
  await expect(samePersonPairButton).toBeVisible()
  await samePersonPairButton.click()
  const samePersonPairError = organizer.getByText('Выберите двух разных участников для ручной пары.', {
    exact: true,
  })
  await expect(samePersonPairError).toHaveAttribute('role', 'alert')
  await expect(samePersonPairError).toBeVisible()
  await expect(organizer.getByText('Выберите двух разных участников', { exact: true })).toHaveCount(0)
  await organizer.getByLabel('Кто дарит в ручной паре').selectOption({ label: 'Аня' })
  await organizer.getByLabel('Кому дарит в ручной паре').selectOption({ label: 'Борис' })
  const manualPairButton = organizer.getByRole('button', {
    name: 'Зафиксировать пару: Аня дарит Борис',
    exact: true,
  })
  await expect(manualPairButton).toBeVisible()
  await expect(organizer.getByRole('button', { name: 'Зафиксировать', exact: true })).toHaveCount(0)
  await manualPairButton.click()
  await expect(pairsCard.getByText('Дарит: Аня', { exact: true })).toBeVisible()
  await expect(pairsCard.getByText('Получает: Борис', { exact: true })).toBeVisible()
  await expect(pairsCard.getByText('Аня → Борис', { exact: true })).toHaveCount(0)
  const manualPairNotificationsResponse = organizer.waitForResponse(
    (response) => response.url().includes('/notifications') && response.request().method() === 'GET',
  )
  await refreshNotifications.click()
  expect((await manualPairNotificationsResponse).status()).toBe(200)
  await expect(organizer.getByText('В игре «Браузерная игра» пока нет уведомлений.', { exact: true })).toHaveCount(0)
  await expect(notifications.getByText('Распределение пар изменилось', { exact: true }).first()).toBeVisible()
  const unknownKindPage = await organizerContext.newPage()
  await unknownKindPage.route('**/api/games/*/notifications', async (route) => {
    await route.fulfill({
      json: [
        { id: 1, kind: 'draw_changed', payload: '{"text":"Распределение пар обновлено"}' },
        { id: 2, kind: 'future_kind', payload: '{"text":"Обновлены правила игры"}' },
      ],
    })
  })
  await unknownKindPage.goto(organizer.url())
  const mockedNotifications = unknownKindPage.getByRole('region', { name: 'Уведомления об изменениях' })
  await expectNotificationText(mockedNotifications, 'Распределение пар изменилось')
  await expectNotificationText(mockedNotifications, 'В игре «Браузерная игра»: Обновлены правила игры')
  await expect(mockedNotifications.getByText('future_kind', { exact: true })).toHaveCount(0)
  await unknownKindPage.close()
  const invalidTimePage = await organizerContext.newPage()
  await invalidTimePage.route('**/api/games/*/notifications', async (route) => {
    await route.fulfill({
      json: [
        { id: 1, kind: 'card_updated', created_at: '2026-01-02 03:04:05' },
        { id: 2, kind: 'card_updated', created_at: 'bad-date' },
      ],
    })
  })
  await invalidTimePage.goto(organizer.url())
  const timedNotifications = invalidTimePage.getByRole('region', { name: 'Уведомления об изменениях' })
  await expectNotificationTime(timedNotifications, '02.01.2026, 03:04')
  await expectNotificationTime(timedNotifications, 'Время уведомления в игре «Браузерная игра» пока не указано.')
  await expect(timedNotifications.getByText('2026-01-02 03:04:05', { exact: true })).toHaveCount(0)
  await invalidTimePage.close()
  const unknownQuestionTypePage = await organizerContext.newPage()
  await unknownQuestionTypePage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({
      response,
      json: {
        ...payload,
        questions: [
          {
            номер: 901,
            название: 'Любимый цвет',
            тип: 'single',
            варианты: ['Синий'],
            обязательно: false,
            подсказка: '',
            порядок: 0,
          },
          {
            номер: 902,
            название: 'Будущий тип',
            тип: 'future_type',
            варианты: null,
            обязательно: false,
            подсказка: '',
            порядок: 1,
          },
          {
            номер: 903,
            название: '   ',
            тип: 'boolean',
            варианты: null,
            обязательно: false,
            подсказка: '',
            порядок: 2,
          },
        ],
      },
    })
  })
  await unknownQuestionTypePage.goto(organizer.url())
  await expect(unknownQuestionTypePage.getByText('Любимый цвет · Один вариант', { exact: true })).toBeVisible()
  await expect(
    unknownQuestionTypePage.getByText(
      'Будущий тип · тип вопроса «Будущий тип» в игре «Браузерная игра» пока не указан.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(unknownQuestionTypePage.getByText('future_type', { exact: true })).toHaveCount(0)
  const questionManagement = unknownQuestionTypePage
    .getByRole('heading', { name: 'Вопросы анкеты', exact: true })
    .locator('xpath=..')
  const questionList = questionManagement.locator('ul').first()
  await expect(questionList.getByText('Любимый цвет · Один вариант', { exact: true })).toBeVisible()
  await expect(questionList.getByText('Один выбор', { exact: true })).toHaveCount(0)
  await expect(questionList.getByText('Несколько', { exact: true })).toHaveCount(0)
  await expect(
    questionList.getByText('Будущий тип · тип вопроса «Будущий тип» в игре «Браузерная игра» пока не указан.', {
      exact: true,
    }),
  ).toBeVisible()
  await expect(
    questionList.getByText('Вопрос в игре «Браузерная игра» без названия · Ответ да или нет', { exact: true }),
  ).toBeVisible()
  await expect(questionList.getByText('Да/Нет', { exact: true })).toHaveCount(0)
  const blankQuestionDelete = questionList.getByRole('button', {
    name: 'Удалить вопрос: Вопрос в игре «Браузерная игра» без названия',
    exact: true,
  })
  await expect(blankQuestionDelete).toBeVisible()
  await expect(blankQuestionDelete).not.toHaveAttribute('aria-label')
  await expect(questionList.getByText(/^\s*·\s*Да\/Нет$/)).toHaveCount(0)
  await unknownQuestionTypePage.close()
  const blankTitleQuestionPage = await organizerContext.newPage()
  await blankTitleQuestionPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({
      response,
      json: {
        ...payload,
        game: { ...payload.game, title: '   ' },
        questions: [
          {
            номер: 901,
            название: 'Любимый цвет',
            тип: 'single',
            варианты: ['Синий'],
            обязательно: false,
            подсказка: '',
            порядок: 0,
          },
          {
            номер: 902,
            название: 'Будущий тип',
            тип: 'future_type',
            варианты: null,
            обязательно: false,
            подсказка: '',
            порядок: 1,
          },
          {
            номер: 903,
            название: '   ',
            тип: 'boolean',
            варианты: null,
            обязательно: false,
            подсказка: '',
            порядок: 2,
          },
        ],
      },
    })
  })
  await blankTitleQuestionPage.goto(organizer.url())
  await expect(
    blankTitleQuestionPage.getByText('Будущий тип · тип вопроса «Будущий тип» в этой игре пока не указан.', {
      exact: true,
    }),
  ).toBeVisible()
  const blankTitleQuestionManagement = blankTitleQuestionPage
    .getByRole('heading', { name: 'Вопросы анкеты', exact: true })
    .locator('xpath=..')
  const blankTitleQuestionList = blankTitleQuestionManagement.locator('ul').first()
  await expect(
    blankTitleQuestionList.getByText('Вопрос в этой игре без названия · Ответ да или нет', { exact: true }),
  ).toBeVisible()
  await expect(blankTitleQuestionList.getByText('Да/Нет', { exact: true })).toHaveCount(0)
  const blankTitleQuestionDelete = blankTitleQuestionList.getByRole('button', {
    name: 'Удалить вопрос: Вопрос в этой игре без названия',
    exact: true,
  })
  await expect(blankTitleQuestionDelete).toBeVisible()
  await expect(
    blankTitleQuestionList.getByText('тип вопроса «Будущий тип» в игре «эта игра» пока не указан.', {
      exact: false,
    }),
  ).toHaveCount(0)
  await expect(blankTitleQuestionList.getByText('Вопрос в игре «эта игра» без названия', { exact: false })).toHaveCount(
    0,
  )
  await expect(
    blankTitleQuestionList.getByRole('button', {
      name: 'Удалить вопрос: Вопрос в игре «эта игра» без названия',
      exact: true,
    }),
  ).toHaveCount(0)
  await blankTitleQuestionPage.close()
  const unknownParticipantPage = await organizerContext.newPage()
  await unknownParticipantPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    const ania = payload.participants.find((person) => person.name === 'Аня')
    await route.fulfill({
      response,
      json: {
        ...payload,
        pairs: [{ id: 901, from_id: ania.id, to_id: 999999, manual: 0, revealed_at: null }],
        events: [
          {
            id: 901,
            kind: 'settings',
            text: 'Игра создана',
            actor: 'ghost-actor',
            created_at: '2026-01-02 03:04:05',
          },
        ],
      },
    })
  })
  await unknownParticipantPage.goto(organizer.url())
  const unknownPairCard = unknownParticipantPage
    .getByRole('heading', { name: 'Пары', exact: true })
    .locator('xpath=../..')
  await expect(unknownPairCard.getByText('Дарит: Аня', { exact: true })).toBeVisible()
  await expect(
    unknownPairCard.getByText('Получает: Участник в игре «Браузерная игра» без имени', { exact: true }),
  ).toBeVisible()
  await expect(
    unknownPairCard.getByRole('button', {
      name: 'Показать пару: Аня дарит Участник в игре «Браузерная игра» без имени',
      exact: true,
    }),
  ).toBeVisible()
  await expect(unknownPairCard.getByText('Участник', { exact: true })).toHaveCount(0)
  const unknownActorList = unknownParticipantPage
    .getByRole('heading', { name: 'История', exact: true })
    .locator('xpath=..')
    .locator('ol')
  await expect(
    unknownActorList.getByText('Инициатор: Участник в игре «Браузерная игра» без имени', { exact: true }),
  ).toBeVisible()
  await expect(unknownActorList.getByText('Участник', { exact: true })).toHaveCount(0)
  await unknownParticipantPage.close()
  const blankTitleUnknownParticipantPage = await organizerContext.newPage()
  await blankTitleUnknownParticipantPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    const ania = payload.participants.find((person) => person.name === 'Аня')
    await route.fulfill({
      response,
      json: {
        ...payload,
        game: { ...payload.game, title: '   ' },
        pairs: [{ id: 901, from_id: ania.id, to_id: 999999, manual: 0, revealed_at: null }],
        events: [
          { id: 901, kind: 'settings', text: 'Игра создана', actor: 'ghost-actor', created_at: '2026-01-02 03:04:05' },
        ],
      },
    })
  })
  await blankTitleUnknownParticipantPage.goto(organizer.url())
  const blankTitleUnknownPairCard = blankTitleUnknownParticipantPage
    .getByRole('heading', { name: 'Пары', exact: true })
    .locator('xpath=../..')
  await expect(
    blankTitleUnknownPairCard.getByText('Получает: Участник в этой игре без имени', { exact: true }),
  ).toBeVisible()
  await expect(
    blankTitleUnknownPairCard.getByRole('button', {
      name: 'Показать пару: Аня дарит Участник в этой игре без имени',
      exact: true,
    }),
  ).toBeVisible()
  const blankTitleUnknownActorList = blankTitleUnknownParticipantPage
    .getByRole('heading', { name: 'История', exact: true })
    .locator('xpath=..')
    .locator('ol')
  await expect(
    blankTitleUnknownActorList.getByText('Инициатор: Участник в этой игре без имени', { exact: true }),
  ).toBeVisible()
  await expect(
    blankTitleUnknownPairCard.getByText('Получает: Участник в игре «эта игра» без имени', { exact: true }),
  ).toHaveCount(0)
  await expect(
    blankTitleUnknownPairCard.getByRole('button', {
      name: 'Показать пару: Аня дарит Участник в игре «эта игра» без имени',
      exact: true,
    }),
  ).toHaveCount(0)
  await expect(
    blankTitleUnknownActorList.getByText('Инициатор: Участник в игре «эта игра» без имени', { exact: true }),
  ).toHaveCount(0)
  await blankTitleUnknownParticipantPage.close()
  const unknownOrganizerActorPage = await organizerContext.newPage()
  await unknownOrganizerActorPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({
      response,
      json: {
        ...payload,
        events: [
          { id: 901, kind: 'settings', text: 'Настройки обновлены', actor: '900', created_at: '2026-01-02 03:04:05' },
          { id: 902, kind: 'settings', text: 'Игра создана', actor: '901', created_at: '2026-01-02 03:05:05' },
        ],
      },
    })
  })
  await unknownOrganizerActorPage.route('**/api/games/*/organizers', async (route) => {
    const response = await route.fetch()
    const organizersPayload = await response.json()
    await route.fulfill({
      response,
      json: [
        ...organizersPayload,
        {
          id: 900,
          userId: 900,
          role: 'organizer',
          status: 'accepted',
          invited: false,
          displayName: 'Помощник организатора',
        },
        {
          id: 901,
          userId: 901,
          role: 'future_role',
          status: 'accepted',
          invited: false,
          displayName: 'Будущий помощник',
        },
      ],
    })
  })
  await unknownOrganizerActorPage.goto(organizer.url())
  const unknownOrganizerActorList = unknownOrganizerActorPage
    .getByRole('heading', { name: 'История', exact: true })
    .locator('xpath=..')
    .locator('ol')
  await expect(unknownOrganizerActorList.getByText('Инициатор: Организатор', { exact: true })).toBeVisible()
  await expect(
    unknownOrganizerActorList.getByText('Инициатор: Организатор в игре «Браузерная игра» с неизвестной ролью.', {
      exact: true,
    }),
  ).toBeVisible()
  await expect(unknownOrganizerActorList.getByText('future_role', { exact: true })).toHaveCount(0)
  await unknownOrganizerActorPage.close()
  const blankTitleUnknownOrganizerActorPage = await organizerContext.newPage()
  await blankTitleUnknownOrganizerActorPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({
      response,
      json: {
        ...payload,
        game: { ...payload.game, title: '   ' },
        events: [
          { id: 901, kind: 'settings', text: 'Настройки обновлены', actor: '900', created_at: '2026-01-02 03:04:05' },
          { id: 902, kind: 'settings', text: 'Игра создана', actor: '901', created_at: '2026-01-02 03:05:05' },
        ],
      },
    })
  })
  await blankTitleUnknownOrganizerActorPage.route('**/api/games/*/organizers', async (route) => {
    const response = await route.fetch()
    const organizersPayload = await response.json()
    await route.fulfill({
      response,
      json: [
        ...organizersPayload,
        {
          id: 900,
          userId: 900,
          role: 'organizer',
          status: 'accepted',
          invited: false,
          displayName: 'Помощник организатора',
        },
        {
          id: 901,
          userId: 901,
          role: 'future_role',
          status: 'accepted',
          invited: false,
          displayName: 'Будущий помощник',
        },
      ],
    })
  })
  await blankTitleUnknownOrganizerActorPage.goto(organizer.url())
  const blankTitleUnknownOrganizerActorList = blankTitleUnknownOrganizerActorPage
    .getByRole('heading', { name: 'История', exact: true })
    .locator('xpath=..')
    .locator('ol')
  await expect(
    blankTitleUnknownOrganizerActorList.getByText('Инициатор: Организатор в этой игре с неизвестной ролью.', {
      exact: true,
    }),
  ).toBeVisible()
  await expect(
    blankTitleUnknownOrganizerActorList.getByText('Инициатор: Организатор в игре «эта игра» с неизвестной ролью.', {
      exact: true,
    }),
  ).toHaveCount(0)
  await blankTitleUnknownOrganizerActorPage.close()
  const filledGameDetailsPage = await organizerContext.newPage()
  await filledGameDetailsPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({
      response,
      json: {
        ...payload,
        game: {
          ...payload.game,
          budget: '1500 ₽',
          exchange_date: '25 декабря',
        },
      },
    })
  })
  await filledGameDetailsPage.goto(organizer.url())
  await expect(filledGameDetailsPage.getByText('1500 ₽', { exact: true })).toBeVisible()
  await expect(filledGameDetailsPage.getByText('25 декабря', { exact: true })).toBeVisible()
  await expect(filledGameDetailsPage.getByText('В игре «Браузерная игра» пока не задан.', { exact: true })).toHaveCount(
    0,
  )
  await expect(
    filledGameDetailsPage.getByText('В игре «Браузерная игра» пока не задана.', { exact: true }),
  ).toHaveCount(0)
  await filledGameDetailsPage.close()
  await expectAddressedDrawButton(organizerCard, 'Перемешать заново: в игре «Браузерная игра»')
  await expectAddressedDrawButton(pairsCard, 'Перемешать заново: в игре «Браузерная игра»')
  const exclusionsHeading = organizer.getByRole('heading', { name: 'Исключения и ручные пары', exact: true })
  const exclusionsCard = exclusionsHeading.locator('xpath=../..')
  const clearPairsLabel = 'Очистить пары: в игре «Браузерная игра» (исключения останутся)'
  const clearPairsInExclusions = await expectAddressedClearPairs(exclusionsCard, clearPairsLabel)
  await expectAddressedClearPairs(pairsCard, clearPairsLabel)
  const rawClearPairsLabel = 'Очистить пары: Браузерная игра (исключения останутся)'
  await expect(exclusionsCard.getByRole('button', { name: rawClearPairsLabel, exact: true })).toHaveCount(0)
  await expect(pairsCard.getByRole('button', { name: rawClearPairsLabel, exact: true })).toHaveCount(0)
  await expect(organizer.getByRole('button', { name: 'Сбросить пары', exact: false })).toHaveCount(0)

  const aniaCabinet = await aniaContext.newPage()
  await aniaCabinet.goto('/my')
  const cabinetExchange = aniaCabinet.getByText('Браузерная игра', { exact: true }).locator('xpath=../..')
  await expectCabinetRecipientHiddenHint(
    cabinetExchange,
    'В игре «Браузерная игра» получатель станет известен после раскрытия пары.',
  )
  const cabinetGamesSection = aniaCabinet.getByRole('heading', { name: 'Игры', exact: true }).locator('xpath=..')
  const cabinetSearch = cabinetGamesSection.getByLabel('Поиск по названию игры', { exact: true })
  await expect(
    cabinetGamesSection.getByRole('button', { name: 'Открыть игру Браузерная игра', exact: true }),
  ).toBeVisible()
  await cabinetSearch.fill('нет такой игры')
  await expect(cabinetExchange).toBeVisible()
  await expect(
    cabinetGamesSection.getByRole('button', { name: 'Открыть игру Браузерная игра', exact: true }),
  ).toHaveCount(0)
  await cabinetSearch.fill('')
  const blankRecipientCabinet = await aniaContext.newPage()
  await blankRecipientCabinet.route('**/api/me/exchanges', async (route) => {
    const response = await route.fetch()
    const exchanges = await response.json()
    await route.fulfill({
      response,
      json: exchanges.map((exchange) => (exchange.датаРаскрытия ? exchange : { ...exchange, название: '   ' })),
    })
  })
  await blankRecipientCabinet.goto('/my')
  await expectCabinetRecipientHiddenHint(
    blankRecipientCabinet,
    'В этой игре получатель станет известен после раскрытия пары.',
  )
  await expect(
    blankRecipientCabinet.getByText('В игре «эта игра» получатель станет известен после раскрытия пары.', {
      exact: true,
    }),
  ).toHaveCount(0)
  await blankRecipientCabinet.close()

  await expect(pairsCard.getByRole('button', { name: 'Показать пару', exact: true })).toHaveCount(0)
  await expect(pairsCard.getByRole('button', { name: 'Показать пару: Аня дарит Борис', exact: true })).toBeVisible()
  organizer.once('dialog', (dialog) => dialog.accept())
  await pairsCard.getByRole('button', { name: 'Показать пару: Аня дарит Борис', exact: true }).click()

  await ania.reload()
  await expect(ania.getByText('Вы дарите: Борис')).toBeVisible()
  await expect(
    ania.getByText(
      'В игре «Браузерная игра» пара ещё не раскрыта. Как только организатор её откроет, здесь появятся анкета получателя и чат.',
      { exact: true },
    ),
  ).toHaveCount(0)
  await expect(
    ania.getByText('В игре «Браузерная игра» чаты появятся после раскрытия пары. До раскрытия собеседник неизвестен.', {
      exact: true,
    }),
  ).toHaveCount(0)
  await boris.reload()
  const borisRealContactName = (await boris.getByLabel('Собеседник').locator('option:checked').textContent()).trim()
  expect(borisRealContactName).toBe('Аня')
  await expectChatContactLabel(boris, borisRealContactName)
  await aniaCabinet.reload()
  await expect(
    cabinetExchange.getByText('В игре «Браузерная игра» получатель станет известен после раскрытия пары.', {
      exact: true,
    }),
  ).toHaveCount(0)
  await expectCabinetRecipientRevealedHint(cabinetExchange, 'Вы дарите: Борис')
  const blankTitleCabinet = await aniaContext.newPage()
  await blankTitleCabinet.route('**/api/me/exchanges', async (route) => {
    const response = await route.fetch()
    const exchanges = await response.json()
    await route.fulfill({ response, json: exchanges })
  })
  await blankTitleCabinet.route('**/api/games/*/questions', async (route) => {
    const response = await route.fetch()
    const questions = await response.json()
    await route.fulfill({
      response,
      json: questions.map((question, index) => (index === 0 ? { ...question, название: '   ' } : question)),
    })
  })
  await blankTitleCabinet.goto('/my')
  const blankTitleExchange = blankTitleCabinet.getByText('Браузерная игра', { exact: true }).locator('xpath=../..')
  await expect(
    blankTitleExchange.getByText('Вопрос в игре «Браузерная игра» без названия', { exact: true }),
  ).toBeVisible()
  const blankTitleAnswer = blankTitleExchange.getByRole('textbox', {
    name: 'Вопрос в игре «Браузерная игра» без названия',
    exact: true,
  })
  await expect(blankTitleAnswer).toBeVisible()
  await expect(blankTitleAnswer).toHaveValue('Зелёный')
  await expect(blankTitleExchange.getByText('Вопрос в игре «эта игра» без названия', { exact: true })).toHaveCount(0)
  await blankTitleCabinet.close()
  const namelessCabinet = await aniaContext.newPage()
  await namelessCabinet.route('**/api/me/exchanges', async (route) => {
    const response = await route.fetch()
    const exchanges = await response.json()
    await route.fulfill({
      response,
      json: exchanges.map((exchange) => (exchange.датаРаскрытия ? { ...exchange, имяПолучателя: null } : exchange)),
    })
  })
  await namelessCabinet.goto('/my')
  const namelessExchange = namelessCabinet.getByText('Браузерная игра', { exact: true }).locator('xpath=../..')
  await expectCabinetRecipientRevealedHint(namelessExchange, 'Имя получателя в игре «Браузерная игра» пока не указано.')
  const namelessAniaChat = await aniaContext.newPage()
  await namelessAniaChat.route('**/api/games/*/my-pair', async (route) => {
    const response = await route.fetch()
    const pair = await response.json()
    await route.fulfill({ response, json: { ...pair, имяПолучателя: null } })
  })
  await namelessAniaChat.route('**/api/me/exchanges', async (route) => {
    const response = await route.fetch()
    const exchanges = await response.json()
    await route.fulfill({
      response,
      json: exchanges.map((exchange) => (exchange.датаРаскрытия ? { ...exchange, имяПолучателя: null } : exchange)),
    })
  })
  await namelessAniaChat.goto(aniaUrl)
  await expectChatContactLabel(namelessAniaChat, 'Получатель в игре «Браузерная игра»')
  const namelessBorisChat = await borisContext.newPage()
  await namelessBorisChat.route('**/api/games/*/my-pair', async (route) => {
    const response = await route.fetch()
    const pair = await response.json()
    await route.fulfill({ response, json: { ...pair, имяОтправителя: null } })
  })
  await namelessBorisChat.goto(borisUrl)
  await expectChatContactLabel(namelessBorisChat, 'Санта в игре «Браузерная игра»')
  const blankNamelessAniaChat = await aniaContext.newPage()
  await blankNamelessAniaChat.route('**/api/invites/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, игра: { ...payload.игра, название: '   ' } } })
  })
  await blankNamelessAniaChat.route('**/api/games/*/my-pair', async (route) => {
    const response = await route.fetch()
    const pair = await response.json()
    await route.fulfill({ response, json: { ...pair, имяПолучателя: null } })
  })
  await blankNamelessAniaChat.route('**/api/me/exchanges', async (route) => {
    const response = await route.fetch()
    const exchanges = await response.json()
    await route.fulfill({
      response,
      json: exchanges.map((exchange) => (exchange.датаРаскрытия ? { ...exchange, имяПолучателя: null } : exchange)),
    })
  })
  await blankNamelessAniaChat.goto(aniaUrl)
  await expectChatContactLabel(blankNamelessAniaChat, 'Получатель в этой игре')
  await expect(blankNamelessAniaChat.getByText('Получатель в игре «эта игра»', { exact: true })).toHaveCount(0)
  await blankNamelessAniaChat.close()
  const blankNamelessBorisChat = await borisContext.newPage()
  await blankNamelessBorisChat.route('**/api/invites/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, игра: { ...payload.игра, название: '   ' } } })
  })
  await blankNamelessBorisChat.route('**/api/games/*/my-pair', async (route) => {
    const response = await route.fetch()
    const pair = await response.json()
    await route.fulfill({ response, json: { ...pair, имяОтправителя: null } })
  })
  await blankNamelessBorisChat.goto(borisUrl)
  await expectChatContactLabel(blankNamelessBorisChat, 'Санта в этой игре')
  await expect(blankNamelessBorisChat.getByText('Санта в игре «эта игра»', { exact: true })).toHaveCount(0)
  await blankNamelessBorisChat.close()
  const blankNamelessCabinet = await aniaContext.newPage()
  await blankNamelessCabinet.route('**/api/me/exchanges', async (route) => {
    const response = await route.fetch()
    const exchanges = await response.json()
    await route.fulfill({
      response,
      json: exchanges.map((exchange) =>
        exchange.датаРаскрытия ? { ...exchange, название: '   ', имяПолучателя: null } : exchange,
      ),
    })
  })
  await blankNamelessCabinet.goto('/my')
  await expectCabinetRecipientRevealedHint(blankNamelessCabinet, 'Имя получателя в этой игре пока не указано.')
  await expect(
    blankNamelessCabinet.getByText('Имя получателя в игре «эта игра» пока не указано.', { exact: true }),
  ).toHaveCount(0)
  await expectChatContactLabel(blankNamelessCabinet, 'Получатель в этой игре')
  await blankNamelessCabinet.close()
  await expect(ania.getByText('Желания: Книга')).toBeVisible()
  await expect(ania.getByRole('button', { name: 'Получателю' })).toBeVisible()
  await expect(ania.getByRole('button', { name: 'Получателю' })).toHaveAttribute('aria-pressed', 'true')

  await boris.reload()
  await expect(boris.getByRole('button', { name: 'От Санты' })).toBeVisible()
  await expect(boris.getByRole('button', { name: 'От Санты' })).toHaveAttribute('aria-pressed', 'true')

  const historyCard = organizer.getByRole('heading', { name: 'История', exact: true }).locator('xpath=..')
  const historyList = historyCard.locator('ol')
  const historyRows = historyList.locator('li')
  await expect(historyRows.first()).toBeVisible()
  for (const row of await historyRows.all()) {
    await expect(row.getByText('Когда:', { exact: true })).toBeVisible()
    await expect(row.getByText('Событие:', { exact: true })).toBeVisible()
  }
  const actorRow = historyRows.filter({ hasText: 'Инициатор:' }).first()
  await expect(actorRow).toBeVisible()
  await expect(actorRow.getByText('Инициатор:', { exact: true })).toBeVisible()
  await expect(historyList.getByText('Создатель', { exact: false }).first()).toBeVisible()
  await expect(historyList.getByText('Кто:', { exact: true })).toHaveCount(0)
  for (const label of await historyList.getByText('Инициатор:', { exact: true }).all()) {
    await expect(label.locator('xpath=..')).not.toHaveText(/@|\d/)
  }
  await expect(historyList.getByText(/—\s+\S/)).toHaveCount(0)
  await expect(historyList.getByText(' · ', { exact: false })).toHaveCount(0)
  await expect(historyList.getByText(/\d{1,2}\.\d{1,2}\./).first()).toBeVisible()
  await expect(historyList.getByText(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/)).toHaveCount(0)
  const historyKindSelect = historyCard.getByLabel(/^Тип события/)
  const historyParticipantSelect = historyCard.getByLabel(/^Участник/)
  const historyPeriodSelect = historyCard.getByLabel(/^Период/)
  await expect(historyKindSelect).toBeVisible()
  await expect(historyParticipantSelect).toBeVisible()
  await expect(historyPeriodSelect).toBeVisible()
  await expect(historyCard.getByText('Поиск по событиям', { exact: true })).toBeVisible()
  const historySearch = historyCard.getByLabel('Поиск по событиям')
  await expect(historySearch).toBeVisible()
  await expect(historySearch).toHaveAttribute('placeholder', 'Например, жеребьёвка')
  await expect(historySearch).not.toHaveAttribute('aria-label')
  await expect(historySearch).toHaveClass(/rounded-xl/)
  const historyResetButton = historyCard.getByRole('button', { name: 'Сбросить фильтры истории', exact: true })
  await expect(historyResetButton).toBeVisible()
  await expect(historyResetButton).toHaveAttribute('type', 'button')
  await expect(historyResetButton).not.toHaveAttribute('aria-label')
  await expect(historyResetButton).not.toBeDisabled()
  await expect(historyResetButton).toHaveClass(/rounded-full/)
  await expect(ania.getByRole('button', { name: 'Сбросить фильтры истории', exact: true })).toHaveCount(0)
  await expect(historyCard.getByRole('combobox')).toHaveCount(3)
  await expect(historyCard.getByRole('combobox', { name: /^\s*$/ })).toHaveCount(0)
  const initialHistoryRowCount = await historyRows.count()
  expect(initialHistoryRowCount).toBeGreaterThan(1)
  const historyNoMatchHint = historyCard.getByText(
    'Под выбранные условия событий пока нет. Попробуйте другой фильтр или период.',
    { exact: true },
  )
  const allHistoryOption = historyKindSelect.locator('option', { hasText: 'Все' })
  await expect(allHistoryOption).toHaveText('Все', { exact: true })
  await expect(allHistoryOption).toHaveAttribute('value', 'all')
  await expect(historyKindSelect).toHaveValue('all')
  await expect(organizer.getByText('Все события', { exact: true })).toHaveCount(0)
  await historySearch.fill('ИГРА СОЗДАНА')
  await expect(historyRows).toHaveCount(1)
  await expect(historyRows.first()).toContainText('Игра создана')
  await historyKindSelect.selectOption('settings')
  await historyPeriodSelect.selectOption('1')
  await expect(historyRows).toHaveCount(1)
  await historyParticipantSelect.selectOption({ label: 'Аня' })
  await expect(historyRows).toHaveCount(1)
  await expect(historyNoMatchHint).toBeVisible()
  await historyResetButton.click()
  await expect(historyKindSelect).toHaveValue('all')
  await expect(historyParticipantSelect).toHaveValue('')
  await expect(historyPeriodSelect).toHaveValue('all')
  await expect(historySearch).toHaveValue('')
  await expect(historyNoMatchHint).toHaveCount(0)
  await expect(historyRows).toHaveCount(initialHistoryRowCount)

  await historyParticipantSelect.selectOption({ label: 'Аня' })
  await historySearch.fill('ПОДТВЕРДИЛ УЧАСТИЕ')
  await expect(historyRows).toHaveCount(1)
  await expect(historyRows.first()).toContainText('Аня подтвердил участие')
  await historySearch.fill('несуществующее событие')
  await expect(historyRows).toHaveCount(1)
  await expect(historyNoMatchHint).toBeVisible()
  await historySearch.fill('')
  await historyParticipantSelect.selectOption('')
  await expect(historyRows).toHaveCount(initialHistoryRowCount)

  await historyKindSelect.selectOption('message')
  await expect(historyNoMatchHint).toBeVisible()
  await expect(historyCard.getByText('Событий по фильтру нет', { exact: true })).toHaveCount(0)
  await historyKindSelect.selectOption('all')
  await expect(historyRows).toHaveCount(initialHistoryRowCount)

  await expect(
    ania
      .locator('label')
      .filter({ has: ania.getByLabel('Собеседник') })
      .getByText('Собеседник', { exact: true }),
  ).toBeVisible()
  const interlocutorSelect = ania.locator('label').filter({ hasText: 'Собеседник' }).getByLabel('Собеседник')
  await expect(interlocutorSelect).toBeVisible()
  await expect(interlocutorSelect).not.toHaveAttribute('aria-label')
  await expect(
    ania
      .locator('label')
      .filter({ has: ania.getByLabel('Текст сообщения') })
      .locator('span')
      .getByText('Текст сообщения', { exact: true }),
  ).toBeVisible()
  await expect(
    ania
      .locator('label')
      .filter({ has: ania.getByLabel('Ссылка на изображение (необязательно)') })
      .locator('span')
      .getByText('Ссылка на изображение (необязательно)', { exact: true }),
  ).toBeVisible()
  await expect(ania.getByLabel('Текст сообщения')).toHaveAttribute('placeholder', 'Привет! Спасибо за подарок.')
  await expect(ania.getByLabel('Ссылка на изображение (необязательно)')).toHaveAttribute(
    'placeholder',
    'https://example.com/gift.jpg',
  )
  await expect(ania.getByLabel('Текст сообщения')).not.toHaveAttribute('aria-label')
  await expect(ania.getByLabel('Ссылка на изображение (необязательно)')).not.toHaveAttribute('aria-label')

  const chatForm = ania.locator('form').filter({ has: ania.getByLabel('Текст сообщения') })
  const contactName = (await interlocutorSelect.locator('option:checked').textContent()).trim()
  expect(contactName).toBe('Борис')
  await expectChatContactLabel(ania, contactName)
  await expectEmptyChatHint(ania, `Сообщений пока нет: ${contactName}.`)
  const chatSubmitLabel = `Отправить сообщение: ${contactName}`
  const chatSubmitButton = chatForm.getByRole('button', { name: chatSubmitLabel, exact: true })
  await expect(chatSubmitButton).toBeVisible()
  await expect(chatSubmitButton).toHaveText(chatSubmitLabel)
  await expect(chatSubmitButton).not.toHaveAttribute('aria-label')
  await expect(chatForm.getByRole('button', { name: 'Отправить сообщение', exact: true })).toHaveCount(0)
  await expect(chatForm.getByRole('button', { name: 'Отправить', exact: true })).toHaveCount(0)
  const chatEndpoint = /\/api\/games\/[^/]+\/chat(?:\?|$)/
  const captureChatCreatedAt = async (route, body, save) => {
    const response = await route.fetch()
    const payload = await response.json()
    const items = Array.isArray(payload) ? payload : [payload]
    const message = items.find((item) => item.body === body)
    if (message?.createdAt) save(message.createdAt)
    await route.fulfill({ response, json: payload })
  }
  const formatMessageTime = (scope, createdAt) =>
    scope.evaluate(
      (value) => new Date(value).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      createdAt,
    )
  const aniaMessageBody = 'Привет, Борис!'
  let aniaCreatedAt = ''
  await ania.route(chatEndpoint, (route) =>
    captureChatCreatedAt(route, aniaMessageBody, (value) => {
      aniaCreatedAt = value
    }),
  )
  await ania.getByLabel('Текст сообщения').fill(aniaMessageBody)
  await ania.getByLabel('Ссылка на изображение (необязательно)').fill('https://example.com/gift.jpg')
  await chatSubmitButton.click()
  await expect(ania.getByText(aniaMessageBody)).toBeVisible()
  expect(aniaCreatedAt).toBeTruthy()
  const aniaTime = await formatMessageTime(ania, aniaCreatedAt)
  const aniaSentLabel = `Вы, ${aniaTime}`
  const aniaSentMessage = ania.locator('div').filter({ hasText: aniaMessageBody }).last()
  await expect(aniaSentMessage.getByText(aniaSentLabel, { exact: true })).toBeVisible()
  await expect(aniaSentMessage.getByText(aniaSentLabel, { exact: true })).not.toHaveAttribute('aria-label')
  await expect(aniaSentMessage.getByText('Вы', { exact: true })).toHaveCount(0)
  await expect(aniaSentMessage.getByText('Собеседник', { exact: true })).toHaveCount(0)
  await ania.unroute(chatEndpoint)
  const imageLabel = `Открыть изображение: ${contactName}`
  const imageLink = ania.getByRole('link', { name: imageLabel, exact: true })
  await expect(imageLink).toBeVisible()
  await expect(imageLink).toHaveText(imageLabel)
  await expect(imageLink).not.toHaveAttribute('aria-label')
  await expect(ania.getByRole('link', { name: 'Открыть изображение (внешняя ссылка)', exact: true })).toHaveCount(0)
  await expect(imageLink).toHaveAttribute('href', 'https://example.com/gift.jpg')
  const imageHint = imageLink.locator('xpath=..')
  await expect(
    imageHint.getByText('Ссылка ведёт на другой сайт. Изображение откроется в новой вкладке.', { exact: true }),
  ).toBeVisible()
  await expect(
    imageHint.getByText('Ссылка внешняя — картинка загружается только по вашему действию.', { exact: true }),
  ).toHaveCount(0)

  await boris.reload()
  await expect(boris.getByText('Привет, Борис!')).toBeVisible()
  const borisContactName = (await boris.getByLabel('Собеседник').locator('option:checked').textContent()).trim()
  const borisImageLabel = `Открыть изображение: ${borisContactName}`
  const borisImageLink = boris.getByRole('link', { name: borisImageLabel, exact: true })
  await expect(borisImageLink).toBeVisible()
  await expect(borisImageLink).toHaveText(borisImageLabel)
  await expect(borisImageLink).not.toHaveAttribute('aria-label')
  await expect(boris.getByRole('link', { name: 'Открыть изображение (внешняя ссылка)', exact: true })).toHaveCount(0)
  await expect(borisImageLink).toHaveAttribute('href', 'https://example.com/gift.jpg')
  const borisImageHint = borisImageLink.locator('xpath=..')
  await expect(
    borisImageHint.getByText('Ссылка ведёт на другой сайт. Изображение откроется в новой вкладке.', { exact: true }),
  ).toBeVisible()
  await expect(
    borisImageHint.getByText('Ссылка внешняя — картинка загружается только по вашему действию.', { exact: true }),
  ).toHaveCount(0)

  const borisReceivedMessage = boris.locator('div').filter({ hasText: aniaMessageBody }).last()
  const borisReceivedLabel = `Собеседник, ${aniaTime}`
  await expect(borisReceivedMessage.getByText(borisReceivedLabel, { exact: true })).toBeVisible()
  await expect(borisReceivedMessage.getByText(borisReceivedLabel, { exact: true })).not.toHaveAttribute('aria-label')
  await expect(borisReceivedMessage.getByText('Вы', { exact: true })).toHaveCount(0)
  await expect(borisReceivedMessage.getByText('Собеседник', { exact: true })).toHaveCount(0)

  const borisReplyBody = 'Привет, Аня!'
  let borisCreatedAt = ''
  await boris.route(chatEndpoint, (route) =>
    captureChatCreatedAt(route, borisReplyBody, (value) => {
      borisCreatedAt = value
    }),
  )
  const borisChatForm = boris.locator('form').filter({ has: boris.getByLabel('Текст сообщения') })
  await boris.getByLabel('Текст сообщения').fill(borisReplyBody)
  await borisChatForm.getByRole('button', { name: `Отправить сообщение: ${borisContactName}`, exact: true }).click()
  await expect(boris.getByText(borisReplyBody)).toBeVisible()
  expect(borisCreatedAt).toBeTruthy()
  const borisTime = await formatMessageTime(boris, borisCreatedAt)
  const borisSentLabel = `Вы, ${borisTime}`
  const borisSentMessage = boris.locator('div').filter({ hasText: borisReplyBody }).last()
  await expect(borisSentMessage.getByText(borisSentLabel, { exact: true })).toBeVisible()
  await expect(borisSentMessage.getByText(borisSentLabel, { exact: true })).not.toHaveAttribute('aria-label')
  await expect(borisSentMessage.getByText('Вы', { exact: true })).toHaveCount(0)
  await expect(borisSentMessage.getByText('Собеседник', { exact: true })).toHaveCount(0)
  await boris.unroute(chatEndpoint)

  await expect(ania.getByText(borisReplyBody)).toBeVisible()
  const aniaReceivedMessage = ania.locator('div').filter({ hasText: borisReplyBody }).last()
  const aniaReceivedLabel = `Собеседник, ${borisTime}`
  await expect(aniaReceivedMessage.getByText(aniaReceivedLabel, { exact: true })).toBeVisible()
  await expect(aniaReceivedMessage.getByText(aniaReceivedLabel, { exact: true })).not.toHaveAttribute('aria-label')
  await expect(aniaReceivedMessage.getByText('Вы', { exact: true })).toHaveCount(0)
  await expect(aniaReceivedMessage.getByText('Собеседник', { exact: true })).toHaveCount(0)

  const fallbackAnia = await aniaContext.newPage()
  await fallbackAnia.route(chatEndpoint, async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({
      response,
      json: payload.map((message, index) => ({
        ...message,
        createdAt: index === 0 ? null : 'не дата',
      })),
    })
  })
  await fallbackAnia.goto(ania.url())
  const fallbackSentMessage = fallbackAnia.locator('div').filter({ hasText: aniaMessageBody }).last()
  const fallbackReceivedMessage = fallbackAnia.locator('div').filter({ hasText: borisReplyBody }).last()
  await expect(fallbackSentMessage.getByText('Вы, время не указано.', { exact: true })).toBeVisible()
  await expect(fallbackReceivedMessage.getByText('Собеседник, время не указано.', { exact: true })).toBeVisible()
  await expect(fallbackSentMessage.getByText('Вы', { exact: true })).toHaveCount(0)
  await expect(fallbackReceivedMessage.getByText('Собеседник', { exact: true })).toHaveCount(0)
  await fallbackAnia.close()

  const remindersSection = organizer
    .getByRole('heading', { name: 'Массовые напоминания', exact: true })
    .locator('xpath=..')
  await remindersSection.getByLabel('Текст напоминания').fill('Напоминание для Ани и Бориса')
  await expect(
    remindersSection.getByText('Получатели не выбраны в игре «Браузерная игра»', { exact: true }),
  ).toBeVisible()
  await expect(remindersSection.getByText('Получатели не выбраны', { exact: true })).toHaveCount(0)
  await expect(
    remindersSection.getByText('Можно напомнить: 1. Без почты: 1 в игре «Браузерная игра».', { exact: true }),
  ).toBeVisible()
  await expect(remindersSection.getByLabel('Получатели напоминания').locator('option')).toHaveText([
    'Аня — почта указана',
    'Борис — без почты',
  ])
  const copyReminderEmailsLabel = 'Скопировать почты выбранных получателей: в игре «Браузерная игра»'
  const copyReminderEmails = await expectCopyReminderEmails(remindersSection, copyReminderEmailsLabel, false)
  const emptyReminderSubmit = await expectAddressedReminderSubmit(
    remindersSection,
    'Отправить напоминание: выберите получателей в игре «Браузерная игра»',
  )
  await expect(emptyReminderSubmit).toBeDisabled()
  await expect(
    remindersSection.getByRole('button', { name: 'Отправить напоминание: выберите получателей', exact: true }),
  ).toHaveCount(0)
  await expect(remindersSection.getByRole('button', { name: 'Отправить напоминание', exact: true })).toHaveCount(0)
  await remindersSection
    .getByLabel('Получатели напоминания')
    .selectOption([{ label: 'Аня — почта указана' }, { label: 'Борис — без почты' }])
  await expect(remindersSection.getByText('Получатели: Аня, Борис', { exact: true })).toBeVisible()
  await expect(remindersSection.getByRole('button', { name: 'Отправить', exact: true })).toHaveCount(0)
  await expect(copyReminderEmails).toBeEnabled()
  await copyReminderEmails.click()
  expect(await organizer.evaluate(() => navigator.clipboard.readText())).toBe('ania@example.test')
  const copiedReminderEmailsStatus = remindersSection
    .locator('p[role="status"][aria-live="polite"]')
    .filter({ hasText: 'Почты получателей скопированы: в игре «Браузерная игра»' })
  await expect(copiedReminderEmailsStatus).toBeVisible()
  await expect(copiedReminderEmailsStatus).toHaveClass(/text-emerald-300/)
  await organizer.evaluate(() => {
    const original = navigator.clipboard.writeText.bind(navigator.clipboard)
    navigator.clipboard.writeText = () => Promise.reject(new Error('copy failed'))
    window.__restoreReminderEmailsCopy = () => {
      navigator.clipboard.writeText = original
    }
  })
  await copyReminderEmails.click()
  const failedReminderEmailsStatus = remindersSection
    .locator('p[role="status"][aria-live="polite"]')
    .filter({ hasText: 'Не удалось скопировать почты получателей: в игре «Браузерная игра»' })
  await expect(failedReminderEmailsStatus).toBeVisible()
  await expect(failedReminderEmailsStatus).toHaveClass(/text-rose-300/)
  await organizer.evaluate(() => window.__restoreReminderEmailsCopy())
  const reminderSubmit = await expectAddressedReminderSubmit(remindersSection, 'Отправить напоминание: Аня, Борис')
  await expect(reminderSubmit).toBeEnabled()
  await reminderSubmit.click()
  const reminderList = remindersSection.locator('ul')
  const reminderRows = reminderList.locator('li')
  await expect(reminderRows).toHaveCount(2)
  await expect(
    organizer.getByText('В игре «Браузерная игра» пока нет напоминаний. Отправленные напоминания появятся здесь.', {
      exact: true,
    }),
  ).toHaveCount(0)
  for (const row of await reminderRows.all()) {
    await expect(row.getByText('Когда:', { exact: true })).toBeVisible()
    await expect(row.getByText('Кому:', { exact: true })).toBeVisible()
    await expect(row.getByText('Статус:', { exact: true })).toBeVisible()
  }
  await expect(reminderRows.getByText(/\d{1,2}\.\d{1,2}\./).first()).toBeVisible()
  await expect(reminderRows.getByText(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/)).toHaveCount(0)
  const reminderErrorRow = reminderRows.filter({ hasText: 'Почта не указана' }).first()
  await expect(reminderErrorRow).toBeVisible()
  await expect(reminderErrorRow.getByText('Причина:', { exact: true })).toBeVisible()
  await expect(reminderList.getByText('— Email не указан', { exact: false })).toHaveCount(0)
  await expectReminderStatus(reminderList, 'Отправлено')
  await expectReminderStatus(reminderList, 'В очереди')
  await expect(reminderList.getByText(/sent|queued/)).toHaveCount(0)
  const unknownStatusPage = await organizerContext.newPage()
  await unknownStatusPage.route('**/api/games/*/reminders', async (route) => {
    const response = await route.fetch()
    const items = await response.json()
    await route.fulfill({
      response,
      json: items.map((item) => ({ ...item, status: 'unknown' })),
    })
  })
  await unknownStatusPage.goto(organizer.url())
  const unknownRemindersSection = unknownStatusPage
    .getByRole('heading', { name: 'Массовые напоминания', exact: true })
    .locator('xpath=..')
  await expectReminderStatus(unknownRemindersSection, 'Неизвестно для Ани в игре «Браузерная игра».')
  await expectReminderStatus(unknownRemindersSection, 'Неизвестно для Бориса в игре «Браузерная игра».')
  await unknownStatusPage.close()
  const blankTitleUnknownStatusPage = await organizerContext.newPage()
  await blankTitleUnknownStatusPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({
      response,
      json: {
        ...payload,
        game: { ...payload.game, title: '   ' },
      },
    })
  })
  await blankTitleUnknownStatusPage.route('**/api/games/*/reminders', async (route) => {
    const response = await route.fetch()
    const items = await response.json()
    await route.fulfill({
      response,
      json: items.map((item) => ({ ...item, status: 'unknown' })),
    })
  })
  await blankTitleUnknownStatusPage.goto(organizer.url())
  const blankTitleUnknownRemindersSection = blankTitleUnknownStatusPage
    .getByRole('heading', { name: 'Массовые напоминания', exact: true })
    .locator('xpath=..')
  await expectReminderStatus(blankTitleUnknownRemindersSection, 'Неизвестно для Ани в этой игре.')
  await expectReminderStatus(blankTitleUnknownRemindersSection, 'Неизвестно для Бориса в этой игре.')
  await expect(
    blankTitleUnknownRemindersSection.getByText('Получатели не выбраны в этой игре', { exact: true }),
  ).toBeVisible()
  await expect(
    blankTitleUnknownRemindersSection.getByText('Можно напомнить: 1. Без почты: 1 в этой игре.', { exact: true }),
  ).toBeVisible()
  const blankEmptyReminderSubmit = await expectAddressedReminderSubmit(
    blankTitleUnknownRemindersSection,
    'Отправить напоминание: выберите получателей в этой игре',
  )
  await expect(blankEmptyReminderSubmit).toBeDisabled()
  for (const oldText of [
    'Получатели не выбраны',
    'Отправить напоминание: выберите получателей',
    'Отправить напоминание',
    'в игре «эта игра»',
  ]) {
    await expect(blankTitleUnknownRemindersSection.getByText(oldText, { exact: true })).toHaveCount(0)
  }
  await expect(
    blankTitleUnknownRemindersSection.getByText('Статус напоминания для Ани в игре «эта игра» неизвестен.', {
      exact: false,
    }),
  ).toHaveCount(0)
  await expect(
    blankTitleUnknownRemindersSection.getByText('Статус напоминания для Бориса в игре «эта игра» неизвестен.', {
      exact: false,
    }),
  ).toHaveCount(0)
  const blankTitleHistoryCard = blankTitleUnknownStatusPage
    .getByRole('heading', { name: 'История', exact: true })
    .locator('xpath=..')
  const blankTitleHistoryRows = blankTitleHistoryCard.locator('ol').locator('li')
  const blankTitleHistorySearch = blankTitleHistoryCard.getByLabel('Поиск по событиям')
  const blankTitleHistoryNoMatchHint = blankTitleHistoryCard.getByText(
    'Под выбранные условия событий пока нет. Попробуйте другой фильтр или период.',
    { exact: true },
  )
  const blankTitleHistoryResetButton = blankTitleHistoryCard.getByRole('button', {
    name: 'Сбросить фильтры истории',
    exact: true,
  })
  const initialBlankTitleHistoryRowCount = await blankTitleHistoryRows.count()
  expect(initialBlankTitleHistoryRowCount).toBeGreaterThan(1)
  await blankTitleHistorySearch.fill('несуществующее событие')
  await expect(blankTitleHistoryNoMatchHint).toBeVisible()
  await blankTitleHistoryResetButton.click()
  await expect(blankTitleHistorySearch).toHaveValue('')
  await expect(blankTitleHistoryNoMatchHint).toHaveCount(0)
  await expect(blankTitleHistoryRows).toHaveCount(initialBlankTitleHistoryRowCount)
  await blankTitleUnknownStatusPage.close()
  const invalidDateTimePage = await organizerContext.newPage()
  await invalidDateTimePage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({
      response,
      json: {
        ...payload,
        events: [
          { id: 901, kind: 'settings', text: 'Игра создана', actor: null, created_at: '2026-01-02 03:04:05' },
          { id: 902, kind: 'settings', text: 'Настройки обновлены', actor: null, created_at: 'bad-date' },
        ],
      },
    })
  })
  await invalidDateTimePage.route('**/api/games/*/reminders', async (route) => {
    await route.fulfill({
      json: [
        { id: 901, participant_name: 'Аня', status: 'sent', created_at: '2026-01-02 03:04:05' },
        { id: 902, participant_name: 'Борис', status: 'queued', created_at: 'bad-date' },
      ],
    })
  })
  await invalidDateTimePage.goto(organizer.url())
  const invalidDateTimeHistory = invalidDateTimePage
    .getByRole('heading', { name: 'История', exact: true })
    .locator('xpath=..')
    .locator('ol')
  const invalidDateTimeReminders = invalidDateTimePage
    .getByRole('heading', { name: 'Массовые напоминания', exact: true })
    .locator('xpath=..')
    .locator('ul')
  await expectDateTime(invalidDateTimeHistory, '02.01.2026, 03:04')
  await expectDateTime(
    invalidDateTimeHistory,
    'Время события «Настройки обновлены» в игре «Браузерная игра» пока не указано.',
  )
  await expectDateTime(invalidDateTimeReminders, '02.01.2026, 03:04')
  await expectDateTime(
    invalidDateTimeReminders,
    'Время напоминания для Бориса в игре «Браузерная игра» пока не указано.',
  )
  await expect(invalidDateTimePage.locator('body')).not.toContainText('bad-date')
  await expect(invalidDateTimePage.locator('body')).not.toContainText('2026-01-02 03:04:05')
  await invalidDateTimePage.close()
  const blankTitleInvalidDateTimePage = await organizerContext.newPage()
  await blankTitleInvalidDateTimePage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({
      response,
      json: {
        ...payload,
        game: { ...payload.game, title: '   ' },
        events: [
          { id: 901, kind: 'settings', text: 'Игра создана', actor: null, created_at: '2026-01-02 03:04:05' },
          { id: 902, kind: 'settings', text: 'Настройки обновлены', actor: null, created_at: 'bad-date' },
        ],
      },
    })
  })
  await blankTitleInvalidDateTimePage.route('**/api/games/*/reminders', async (route) => {
    await route.fulfill({
      json: [
        { id: 901, participant_name: 'Аня', status: 'sent', created_at: '2026-01-02 03:04:05' },
        { id: 902, participant_name: 'Борис', status: 'queued', created_at: 'bad-date' },
      ],
    })
  })
  await blankTitleInvalidDateTimePage.goto(organizer.url())
  const blankTitleInvalidDateTimeHistory = blankTitleInvalidDateTimePage
    .getByRole('heading', { name: 'История', exact: true })
    .locator('xpath=..')
    .locator('ol')
  const blankTitleInvalidDateTimeReminders = blankTitleInvalidDateTimePage
    .getByRole('heading', { name: 'Массовые напоминания', exact: true })
    .locator('xpath=..')
    .locator('ul')
  await expectDateTime(
    blankTitleInvalidDateTimeHistory,
    'Время события «Настройки обновлены» в этой игре пока не указано.',
  )
  await expectDateTime(blankTitleInvalidDateTimeReminders, 'Время напоминания для Бориса в этой игре пока не указано.')
  await expect(
    blankTitleInvalidDateTimeHistory.getByText(
      'Время события «Настройки обновлены» в игре «эта игра» пока не указано.',
      { exact: false },
    ),
  ).toHaveCount(0)
  await expect(
    blankTitleInvalidDateTimeReminders.getByText('Время напоминания для Бориса в игре «эта игра» пока не указано.', {
      exact: false,
    }),
  ).toHaveCount(0)
  await blankTitleInvalidDateTimePage.close()

  await organizer.getByLabel('Список имён через запятую').fill('Вика, Дима')
  await organizer.getByRole('button', { name: 'Добавить список: Вика, Дима', exact: true }).click()
  const newDrawLabel = 'Жеребьёвка для новых участников: 2 в игре «Браузерная игра»'
  const newDrawButton = organizer.getByRole('button', { name: newDrawLabel, exact: true })
  await expect(newDrawButton).toBeVisible()
  await expect(newDrawButton).toHaveText(newDrawLabel)
  await expect(newDrawButton).not.toHaveAttribute('aria-label')
  await expect(organizer.getByRole('button', { name: 'Жеребьёвка для новых участников: 2', exact: true })).toHaveCount(
    0,
  )
  await expect(organizer.getByRole('button', { name: 'Доп. жеребьёвка', exact: false })).toHaveCount(0)
  const blankTitleNewDrawPage = await organizerContext.newPage()
  await blankTitleNewDrawPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({
      response,
      json: {
        ...payload,
        game: { ...payload.game, title: '   ' },
      },
    })
  })
  await blankTitleNewDrawPage.goto(organizer.url())
  const blankNewDrawLabel = 'Жеребьёвка для новых участников: 2 в этой игре'
  const blankTitleNewDrawButton = blankTitleNewDrawPage.getByRole('button', {
    name: blankNewDrawLabel,
    exact: true,
  })
  await expect(blankTitleNewDrawButton).toBeVisible()
  await expect(blankTitleNewDrawButton).toHaveText(blankNewDrawLabel)
  await expect(blankTitleNewDrawButton).not.toHaveAttribute('aria-label')
  await expect(
    blankTitleNewDrawPage.getByRole('button', {
      name: 'Жеребьёвка для новых участников: 2 в игре «эта игра»',
      exact: true,
    }),
  ).toHaveCount(0)
  for (const [label, optionText] of [
    ['Кто не дарит', 'Кто не дарит в этой игре'],
    ['Кому не дарит', 'Кому не дарит в этой игре'],
    ['Кто дарит в ручной паре', 'Кто дарит в этой игре'],
    ['Кому дарит в ручной паре', 'Кому дарит в этой игре'],
  ]) {
    await expect(blankTitleNewDrawPage.getByLabel(label).locator('option[value=""]')).toHaveText(optionText)
  }
  await expect(
    blankTitleNewDrawPage.getByRole('button', {
      name: 'Исключить: выберите двух участников в этой игре',
      exact: true,
    }),
  ).toBeVisible()
  await expect(
    blankTitleNewDrawPage.getByRole('button', {
      name: 'Зафиксировать пару: выберите двух участников в этой игре',
      exact: true,
    }),
  ).toBeVisible()
  await expect(
    blankTitleNewDrawPage.getByRole('button', { name: 'Исключить: выберите двух участников', exact: true }),
  ).toHaveCount(0)
  await expect(
    blankTitleNewDrawPage.getByRole('button', { name: 'Зафиксировать пару: выберите двух участников', exact: true }),
  ).toHaveCount(0)
  await expect(blankTitleNewDrawPage.getByText('в игре «эта игра»', { exact: true })).toHaveCount(0)
  await blankTitleNewDrawPage.close()

  await expect(
    organizer.getByRole('button', {
      name: 'Исключить: выберите двух участников в игре «Браузерная игра»',
      exact: true,
    }),
  ).toBeVisible()
  await expect(
    organizer.getByRole('button', {
      name: 'Исключить: Выберите участника не дарит Выберите участника',
      exact: true,
    }),
  ).toHaveCount(0)
  await organizer.getByLabel('Кто не дарит').selectOption({ label: 'Аня' })
  await organizer.getByLabel('Кому не дарит').selectOption({ label: 'Аня' })
  const samePersonExclusionButton = organizer.getByRole('button', {
    name: 'Исключить: Аня не дарит Аня',
    exact: true,
  })
  await expect(samePersonExclusionButton).toBeVisible()
  await samePersonExclusionButton.click()
  const samePersonExclusionError = organizer.getByText('Выберите двух разных участников для исключения.', {
    exact: true,
  })
  await expect(samePersonExclusionError).toHaveAttribute('role', 'alert')
  await expect(samePersonExclusionError).toBeVisible()
  await expect(organizer.getByText('Выберите двух разных участников', { exact: true })).toHaveCount(0)
  await organizer.getByLabel('Кто не дарит').selectOption({ label: 'Аня' })
  await organizer.getByLabel('Кому не дарит').selectOption({ label: 'Борис' })
  const createExclusion = organizer.getByRole('button', {
    name: 'Исключить: Аня не дарит Борис',
    exact: true,
  })
  await expect(createExclusion).toBeVisible()
  await expect(organizer.getByRole('button', { name: 'Исключить', exact: true })).toHaveCount(0)
  await createExclusion.click()
  await expect(organizer.getByText('В игре «Браузерная игра» пока нет исключений.', { exact: true })).toHaveCount(0)
  const exclusionText = organizer.getByText('Аня не дарит Борис', { exact: true })
  const exclusionRow = exclusionText.locator('xpath=..')
  const removeExclusion = exclusionRow.getByRole('button', {
    name: 'Убрать исключение: Аня не дарит Борис',
    exact: true,
  })
  await expect(exclusionText).toBeVisible()
  await expect(removeExclusion).toBeVisible()
  await expect(exclusionRow.getByRole('button', { name: 'Убрать', exact: true })).toHaveCount(0)
  const drawnPairs = await organizer.evaluate(async () => {
    const token = location.pathname.split('/').filter(Boolean).pop()
    const response = await fetch(`/api/games/${encodeURIComponent(token)}`)
    if (!response.ok) throw new Error('Не удалось прочитать пары')
    return (await response.json()).pairs
  })
  await clearPairsInExclusions.click()
  await expect(pairsCard.locator('ol > li').first()).toHaveText(
    'Пары появятся после жеребьёвки. Нажмите «Провести жеребьёвку: в игре «Браузерная игра»», когда все участники будут готовы.',
  )
  await expect(
    pairsCard.getByText(
      'Пары появятся после жеребьёвки. Нажмите «Провести жеребьёвку», когда все участники будут готовы.',
      { exact: true },
    ),
  ).toHaveCount(0)
  await expect(pairsCard.getByRole('button', { name: clearPairsLabel, exact: true })).toBeDisabled()
  await expect(exclusionText).toBeVisible()
  await removeExclusion.click()
  await expect(exclusionRow).toHaveCount(0)

  await expectAddressedSettingsSave(organizer, 'Сохранить настройки: Браузерная игра')
  await organizer.getByLabel('Название', { exact: true }).fill('')
  const clearedSettingsSave = await expectAddressedSettingsSave(
    organizer,
    'Сохранить настройки: укажите название в игре «Браузерная игра»',
  )
  await expect(clearedSettingsSave).not.toHaveAttribute('aria-label')
  await expect(
    organizer.getByRole('button', { name: 'Сохранить настройки: укажите название', exact: true }),
  ).toHaveCount(0)
  await organizer.getByLabel('Название', { exact: true }).fill('Браузерная игра')
  await organizer.getByLabel('Название', { exact: true }).fill('Браузерная игра: настройки')
  const saveRenamedSettings = await expectAddressedSettingsSave(
    organizer,
    'Сохранить настройки: Браузерная игра: настройки',
  )
  const settingsResponse = organizer.waitForResponse(
    (response) => response.url().includes('/games/') && response.request().method() === 'PATCH',
  )
  await saveRenamedSettings.click()
  expect((await settingsResponse).status()).toBe(200)
  await expect(organizer.getByRole('heading', { name: 'Браузерная игра: настройки' })).toBeVisible()
  await expect(organizer.getByLabel('Название', { exact: true })).toHaveValue('Браузерная игра: настройки')

  const blankGameTitleLabelsPage = await organizerContext.newPage()
  await blankGameTitleLabelsPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({
      response,
      json: { ...payload, game: { ...payload.game, title: '   ' }, pairs: drawnPairs },
    })
  })
  let blankNotificationItems = []
  await blankGameTitleLabelsPage.route('**/api/games/*/notifications', async (route) => {
    await route.fulfill({ json: blankNotificationItems })
  })
  await blankGameTitleLabelsPage.goto(organizer.url())
  const blankSettingsSave = await expectAddressedSettingsSave(
    blankGameTitleLabelsPage,
    'Сохранить настройки: укажите название в этой игре',
  )
  await expect(blankSettingsSave).not.toHaveAttribute('aria-label')
  await expect(
    blankGameTitleLabelsPage.getByRole('button', { name: 'Сохранить настройки: укажите название', exact: true }),
  ).toHaveCount(0)
  await expect(
    blankGameTitleLabelsPage.getByRole('button', {
      name: 'Сохранить настройки: укажите название в игре «эта игра»',
      exact: true,
    }),
  ).toHaveCount(0)
  const blankEmptyTenantLabel = 'Сохранить адрес игры: введите адрес в этой игре'
  const blankSaveTenantButton = blankGameTitleLabelsPage.getByRole('button', {
    name: blankEmptyTenantLabel,
    exact: true,
  })
  await expect(blankSaveTenantButton).toBeVisible()
  await expect(blankSaveTenantButton).toBeDisabled()
  await expect(blankSaveTenantButton).toHaveText(blankEmptyTenantLabel)
  await expect(blankSaveTenantButton).not.toHaveAttribute('aria-label')
  await expect(
    blankGameTitleLabelsPage.getByRole('button', { name: 'Сохранить адрес игры: введите адрес', exact: true }),
  ).toHaveCount(0)
  await expect(
    blankGameTitleLabelsPage.getByRole('button', {
      name: 'Сохранить адрес игры: введите адрес в игре «эта игра»',
      exact: true,
    }),
  ).toHaveCount(0)
  const blankSelfCard = blankGameTitleLabelsPage.getByRole('button', {
    name: 'Открыть мою карточку: в этой игре',
    exact: true,
  })
  if (await blankSelfCard.count()) {
    await expect(blankSelfCard).toBeVisible()
    await expect(blankSelfCard).not.toHaveAttribute('aria-label')
  }
  const blankCommonInvite = blankGameTitleLabelsPage.getByRole('button', {
    name: 'Скопировать общую ссылку на игру: в этой игре',
    exact: true,
  })
  const blankPersonalInvite = blankGameTitleLabelsPage.getByRole('button', {
    name: 'Скопировать ссылку-приглашение для Аня — в этой игре',
    exact: true,
  })
  const blankAssistantInvite = blankGameTitleLabelsPage.getByRole('button', {
    name: 'Пригласить помощника в игру: в этой игре',
    exact: true,
  })
  await expect(blankCommonInvite).toBeVisible()
  await expect(blankPersonalInvite).toBeVisible()
  await expect(blankAssistantInvite).toBeVisible()
  await expect(blankCommonInvite).not.toHaveAttribute('aria-label')
  await expect(blankPersonalInvite).not.toHaveAttribute('aria-label')
  await expect(blankAssistantInvite).not.toHaveAttribute('aria-label')
  for (const label of [
    'Открыть мою карточку: игра',
    'Скопировать общую ссылку на игру: игра',
    'Скопировать ссылку-приглашение для Аня — игра',
    'Пригласить помощника в игру: игра',
    'Скопировать приглашение помощника: игра',
  ]) {
    await expect(blankGameTitleLabelsPage.getByRole('button', { name: label, exact: true })).toHaveCount(0)
  }
  await expect(
    blankGameTitleLabelsPage.getByRole('link', { name: 'Открыть адрес игры: игра', exact: true }),
  ).toHaveCount(0)
  const blankNotifications = blankGameTitleLabelsPage.getByRole('region', { name: 'Уведомления об изменениях' })
  await expectEmptyNotificationsHint(blankNotifications, 'В этой игре пока нет уведомлений.')
  await expect(blankNotifications.getByText('В игре «эта игра» пока нет уведомлений.', { exact: true })).toHaveCount(0)
  const blankRefreshNotifications = blankNotifications.getByRole('button', {
    name: 'Обновить уведомления: в этой игре',
    exact: true,
  })
  await expect(blankRefreshNotifications).toBeVisible()
  await expect(blankRefreshNotifications).toHaveText('Обновить уведомления: в этой игре')
  await expect(blankRefreshNotifications).not.toHaveAttribute('aria-label')
  await expect(
    blankGameTitleLabelsPage.getByRole('button', { name: 'Обновить уведомления: игра', exact: true }),
  ).toHaveCount(0)
  blankNotificationItems = [
    { id: 1, kind: 'future_kind', payload: '{"text":"Обновлены правила игры"}' },
    { id: 2, kind: 'future_kind', payload: '{}' },
    { id: 3, kind: 'card_updated', created_at: 'bad-date' },
  ]
  const blankNotificationsResponse = blankGameTitleLabelsPage.waitForResponse(
    (response) => response.url().includes('/notifications') && response.request().method() === 'GET',
  )
  await blankRefreshNotifications.click()
  expect((await blankNotificationsResponse).status()).toBe(200)
  await expectNotificationText(blankNotifications, 'В этой игре: Обновлены правила игры')
  await expectNotificationText(blankNotifications, 'В этой игре появилось новое уведомление.')
  await expectNotificationTime(blankNotifications, 'Время уведомления в этой игре пока не указано.')
  for (const label of [
    'В игре «эта игра»: Обновлены правила игры',
    'В игре «эта игра» появилось новое уведомление.',
    'Время уведомления в игре «эта игра» пока не указано.',
  ]) {
    await expect(blankNotifications.getByText(label, { exact: true })).toHaveCount(0)
  }
  const blankOrganizerCard = blankGameTitleLabelsPage
    .getByRole('heading', { name: 'Организатор', exact: true })
    .locator('xpath=../..')
  const blankExclusionsCard = blankGameTitleLabelsPage
    .getByRole('heading', { name: 'Исключения и ручные пары', exact: true })
    .locator('xpath=../..')
  const blankPairsCard = blankGameTitleLabelsPage
    .getByRole('heading', { name: 'Пары', exact: true })
    .locator('xpath=../..')
  for (const scope of [blankOrganizerCard, blankPairsCard]) {
    await expectAddressedDrawButton(scope, 'Перемешать заново: в этой игре')
    for (const label of ['Перемешать заново: эта игра', 'Перемешать заново: Браузерная игра: настройки']) {
      await expect(scope.getByRole('button', { name: label, exact: true })).toHaveCount(0)
    }
  }
  for (const scope of [blankExclusionsCard, blankPairsCard]) {
    await expectAddressedClearPairs(scope, 'Очистить пары: в этой игре (исключения останутся)')
    for (const label of [
      'Очистить пары: эта игра (исключения останутся)',
      'Очистить пары: Браузерная игра: настройки (исключения останутся)',
    ]) {
      await expect(scope.getByRole('button', { name: label, exact: true })).toHaveCount(0)
    }
  }
  const blankAddQuestionLabel = 'Добавить вопрос: введите название в этой игре'
  const blankAddQuestionButton = blankGameTitleLabelsPage.getByRole('button', {
    name: blankAddQuestionLabel,
    exact: true,
  })
  await expect(blankAddQuestionButton).toBeVisible()
  await expect(blankAddQuestionButton).toBeDisabled()
  await expect(blankAddQuestionButton).toHaveText(blankAddQuestionLabel)
  await expect(blankAddQuestionButton).not.toHaveAttribute('aria-label')
  await expect(
    blankGameTitleLabelsPage.getByRole('button', { name: 'Добавить вопрос: введите название', exact: true }),
  ).toHaveCount(0)
  await expect(
    blankGameTitleLabelsPage.getByRole('button', {
      name: 'Добавить вопрос: введите название в игре «эта игра»',
      exact: true,
    }),
  ).toHaveCount(0)
  const blankAddParticipantLabel = 'Добавить участника: введите имя в этой игре'
  const blankAddParticipantButton = blankGameTitleLabelsPage.getByRole('button', {
    name: blankAddParticipantLabel,
    exact: true,
  })
  await expect(blankAddParticipantButton).toBeVisible()
  await expect(blankAddParticipantButton).toBeDisabled()
  await expect(blankAddParticipantButton).toHaveText(blankAddParticipantLabel)
  await expect(blankAddParticipantButton).not.toHaveAttribute('aria-label')
  await expect(
    blankGameTitleLabelsPage.getByRole('button', { name: 'Добавить участника: введите имя', exact: true }),
  ).toHaveCount(0)
  await expect(
    blankGameTitleLabelsPage.getByRole('button', {
      name: 'Добавить участника: введите имя в игре «эта игра»',
      exact: true,
    }),
  ).toHaveCount(0)
  const blankAddListLabel = 'Добавить список: введите имена в этой игре'
  const blankAddListButton = blankGameTitleLabelsPage.getByRole('button', {
    name: blankAddListLabel,
    exact: true,
  })
  await expect(blankAddListButton).toBeVisible()
  await expect(blankAddListButton).toBeDisabled()
  await expect(blankAddListButton).toHaveText(blankAddListLabel)
  await expect(blankAddListButton).not.toHaveAttribute('aria-label')
  await expect(
    blankGameTitleLabelsPage.getByRole('button', { name: 'Добавить список: введите имена', exact: true }),
  ).toHaveCount(0)
  await expect(
    blankGameTitleLabelsPage.getByRole('button', {
      name: 'Добавить список: введите имена в игре «эта игра»',
      exact: true,
    }),
  ).toHaveCount(0)
  await blankGameTitleLabelsPage.close()

  await organizerContext.close()
  await aniaContext.close()
  await borisContext.close()
})

test('past-game autofill button inserts the saved code into the questionnaire', async ({ browser }) => {
  const organizerContext = await browser.newContext()
  const organizer = await organizerContext.newPage()

  await organizer.goto('/new')
  const origin = await organizer.evaluate(() => window.location.origin)
  await organizerContext.grantPermissions(['clipboard-read', 'clipboard-write'], { origin })
  await organizer.getByLabel('Название').fill('Первая игра')
  await clickAddressedCreateGame(organizer, 'Первая игра')
  await expect(organizer).toHaveURL(/\/game\//)
  const firstCommonButton = organizer.getByRole('button', {
    name: 'Скопировать общую ссылку на игру: в игре «Первая игра»',
    exact: true,
  })
  await expect(firstCommonButton).toBeVisible()
  await expect(organizer.getByRole('button', { name: 'Скопировать общую ссылку на игру', exact: true })).toHaveCount(0)
  const firstCommonUrl = String(await firstCommonButton.locator('xpath=..').locator('span').textContent()).trim()
  await firstCommonButton.click()
  expect(await organizer.evaluate(() => navigator.clipboard.readText())).toBe(firstCommonUrl)
  const firstCommonPath = new URL(firstCommonUrl).pathname

  const participantContext = await browser.newContext()
  const participant = await participantContext.newPage()
  await participant.goto(firstCommonPath)
  await participant.getByLabel('Ваше имя').fill('Аня')
  await participant.getByRole('button', { name: 'Присоединиться к игре: Аня', exact: true }).click()
  await expect(participant).toHaveURL(/\/join\//)
  await participant.goto(firstCommonPath)
  await expect(
    participant.getByRole('button', { name: 'Открыть мою карточку: в игре «Первая игра»', exact: true }),
  ).toBeVisible()
  await expect(participant.getByRole('button', { name: 'Открыть мою карточку', exact: true })).toHaveCount(0)
  await participant.getByRole('button', { name: 'Открыть мою карточку: в игре «Первая игра»', exact: true }).click()
  await expect(participant).toHaveURL(/\/join\//)
  await expect(participant.getByRole('heading', { name: 'Анкета' })).toBeVisible()
  await clickAddressedCardSubmit(participant, 'Подтвердить участие: в игре «Первая игра»')
  await expect(participant.getByText('Вы в игре')).toBeVisible()

  const savedCode = await participant.evaluate(async () => {
    const response = await fetch('/api/me/past-games', { credentials: 'include' })
    const games = await response.json()
    const token = games.find((game) => game.кодУчастия)?.кодУчастия
    localStorage.setItem('santa-past-identity-token', token ?? '')
    return token
  })
  expect(savedCode).toBeTruthy()

  await organizer.goto('/new')
  await organizer.getByLabel('Название').fill('Вторая игра')
  await clickAddressedCreateGame(organizer, 'Вторая игра')
  await expect(organizer).toHaveURL(/\/game\//)
  const secondCommonUrl = String(
    await organizer
      .getByRole('button', { name: 'Скопировать общую ссылку на игру: в игре «Вторая игра»', exact: true })
      .locator('xpath=..')
      .locator('span')
      .textContent(),
  ).trim()
  const secondCommonPath = new URL(secondCommonUrl).pathname

  await participant.goto(secondCommonPath)
  await participant.getByLabel('Ваше имя').fill('Аня')
  await participant.getByRole('button', { name: 'Присоединиться к игре: Аня', exact: true }).click()
  await expect(participant).toHaveURL(/\/join\//)
  const pastCodeField = participant.getByLabel('Код участия из прошлой игры (необязательно)')
  const autofillButton = participant.getByRole('button', {
    name: 'Подставить код из прошлой игры: из игры «Первая игра»',
    exact: true,
  })
  await expect(autofillButton).toBeVisible()
  await expect(autofillButton).toHaveText('Подставить код из прошлой игры: из игры «Первая игра»')
  await expect(autofillButton).not.toHaveAttribute('aria-label')
  await expect(participant.getByRole('button', { name: 'Подставить код из прошлой игры', exact: true })).toHaveCount(0)
  await pastCodeField.fill('')
  await autofillButton.click()
  await expect(pastCodeField).toHaveValue(savedCode)

  const pastTitleInviteKey = `santa-invite:${secondCommonPath.split('/').filter(Boolean).pop()}`
  await participant.evaluate((key) => localStorage.removeItem(key), pastTitleInviteKey)
  const blankPastTitlePage = await participantContext.newPage()
  await blankPastTitlePage.route('**/api/me/past-games', async (route) => {
    const response = await route.fetch()
    const games = await response.json()
    await route.fulfill({
      response,
      json: games.map((game, index) => (index === 0 ? { ...game, название: '   ' } : game)),
    })
  })
  await blankPastTitlePage.goto(secondCommonPath)
  await blankPastTitlePage.getByLabel('Ваше имя').fill('Аня без названия')
  await blankPastTitlePage.getByRole('button', { name: 'Присоединиться к игре: Аня без названия', exact: true }).click()
  await expect(blankPastTitlePage).toHaveURL(/\/join\//)
  await blankPastTitlePage.goto(secondCommonPath)
  await blankPastTitlePage
    .getByRole('button', { name: 'Открыть мою карточку: в игре «Вторая игра»', exact: true })
    .click()
  await expect(blankPastTitlePage).toHaveURL(/\/join\//)
  const blankPastAutofill = blankPastTitlePage.getByRole('button', {
    name: 'Подставить код из прошлой игры: из прошлой игры без названия',
    exact: true,
  })
  await expect(blankPastAutofill).toBeVisible()
  await expect(blankPastAutofill).not.toHaveAttribute('aria-label')
  await expect(
    blankPastTitlePage.getByRole('button', { name: 'Подставить код из прошлой игры: игра', exact: true }),
  ).toHaveCount(0)
  await blankPastAutofill.click()
  await expect(blankPastTitlePage.getByLabel('Код участия из прошлой игры (необязательно)')).toHaveValue(savedCode)
  await blankPastTitlePage.close()

  await organizerContext.close()
  await participantContext.close()
})

test('past pairs import button is addressed by the selected game', async ({ browser }) => {
  const organizerContext = await browser.newContext()
  const organizer = await organizerContext.newPage()

  await organizer.goto('/new')
  const origin = await organizer.evaluate(() => window.location.origin)
  await organizerContext.grantPermissions(['clipboard-read', 'clipboard-write'], { origin })
  await organizer.getByLabel('Название').fill('Прошлая игра для импорта')
  await clickAddressedCreateGame(organizer, 'Прошлая игра для импорта')
  await expect(organizer).toHaveURL(/\/game\//)
  const commonGameButton = organizer.getByRole('button', {
    name: 'Скопировать общую ссылку на игру: в игре «Прошлая игра для импорта»',
    exact: true,
  })
  await expect(commonGameButton).toBeVisible()
  const commonGameUrl = String(await commonGameButton.locator('xpath=..').locator('span').textContent()).trim()
  const commonGamePath = new URL(commonGameUrl).pathname

  const participantContext = await browser.newContext()
  const participant = await participantContext.newPage()
  await participant.goto(commonGamePath)
  await participant.getByLabel('Ваше имя').fill('Аня')
  await participant.getByRole('button', { name: 'Присоединиться к игре: Аня', exact: true }).click()
  await expect(participant).toHaveURL(/\/join\//)
  await participant.goto(commonGamePath)
  await participant
    .getByRole('button', { name: 'Открыть мою карточку: в игре «Прошлая игра для импорта»', exact: true })
    .click()
  await expect(participant).toHaveURL(/\/join\//)
  await clickAddressedCardSubmit(participant, 'Подтвердить участие: в игре «Прошлая игра для импорта»')
  await expect(participant.getByText('Вы в игре')).toBeVisible()

  await organizer.getByLabel('Имя участника').fill('Борис')
  await organizer.getByRole('button', { name: 'Добавить участника: Борис', exact: true }).click()
  const pastOrganizerCard = organizer.getByRole('heading', { name: 'Организатор', exact: true }).locator('xpath=../..')
  const pastPairsCard = organizer.getByRole('heading', { name: 'Пары', exact: true }).locator('xpath=../..')
  await expect(pastPairsCard.getByRole('button', { name: /Скопировать пары/ })).toHaveCount(0)
  await expect(pastPairsCard.locator('p[role="status"][aria-live="polite"]')).toHaveCount(0)
  await expectAddressedDrawButton(pastOrganizerCard, 'Провести жеребьёвку: в игре «Прошлая игра для импорта»')
  const pastDrawButton = await expectAddressedDrawButton(
    pastPairsCard,
    'Провести жеребьёвку: в игре «Прошлая игра для импорта»',
  )
  await pastDrawButton.click()
  await expectAddressedDrawButton(pastOrganizerCard, 'Перемешать заново: в игре «Прошлая игра для импорта»')
  await expectAddressedDrawButton(pastPairsCard, 'Перемешать заново: в игре «Прошлая игра для импорта»')
  await expect(pastPairsCard.locator('ol > li')).toHaveCount(2)
  const expectedPairsClipboard = await pastPairsCard.locator('ol > li').evaluateAll((items) =>
    items.map((item) =>
      [...item.querySelectorAll(':scope > span')]
        .slice(0, 2)
        .map((span) => span.textContent.trim())
        .join('; '),
    ),
  )
  expect(expectedPairsClipboard.join('\n')).not.toContain('→')
  expect(expectedPairsClipboard.join('\n')).not.toMatch(/\b\d+\b/)
  const copyPairsLabel = 'Скопировать пары: в игре «Прошлая игра для импорта»'
  const copyPairs = pastPairsCard.getByRole('button', { name: copyPairsLabel, exact: true })
  await expect(pastPairsCard.getByRole('button', { name: /Скопировать пары/ })).toHaveCount(1)
  await expect(copyPairs).toBeVisible()
  await expect(copyPairs).toBeEnabled()
  await expect(copyPairs).toHaveText(copyPairsLabel)
  await expect(copyPairs).not.toHaveAttribute('aria-label')
  await expect(pastPairsCard.getByRole('button', { name: 'Скопировать пары', exact: true })).toHaveCount(0)
  await copyPairs.click()
  expect(await organizer.evaluate(() => navigator.clipboard.readText())).toBe(expectedPairsClipboard.join('\n'))
  const copiedPairsStatus = pastPairsCard
    .locator('p[role="status"][aria-live="polite"]')
    .filter({ hasText: 'Пары скопированы: в игре «Прошлая игра для импорта»' })
  await expect(copiedPairsStatus).toBeVisible()
  await expect(copiedPairsStatus).toHaveClass(/text-emerald-300/)
  await expect(pastPairsCard.getByText('Скопировано', { exact: true })).toHaveCount(0)
  await expect(pastPairsCard.getByText('Пары скопированы', { exact: true })).toHaveCount(0)

  await organizer.evaluate(() => {
    const original = navigator.clipboard.writeText.bind(navigator.clipboard)
    navigator.clipboard.writeText = () => Promise.reject(new Error('copy failed'))
    window.__restoreCopyPairs = () => {
      navigator.clipboard.writeText = original
    }
  })
  await copyPairs.click()
  const failedCopyPairsStatus = pastPairsCard
    .locator('p[role="status"][aria-live="polite"]')
    .filter({ hasText: 'Не удалось скопировать пары: в игре «Прошлая игра для импорта»' })
  await expect(failedCopyPairsStatus).toBeVisible()
  await expect(failedCopyPairsStatus).toHaveClass(/text-rose-300/)
  await organizer.evaluate(() => window.__restoreCopyPairs())

  const blankPairsPage = await organizerContext.newPage()
  await blankPairsPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, game: { ...payload.game, title: '   ' } } })
  })
  await blankPairsPage.goto(organizer.url())
  const blankPairsCard = blankPairsPage.getByRole('heading', { name: 'Пары', exact: true }).locator('xpath=../..')
  const blankCopyPairs = blankPairsCard.getByRole('button', {
    name: 'Скопировать пары: в этой игре',
    exact: true,
  })
  await expect(blankCopyPairs).toBeVisible()
  await expect(blankCopyPairs).toBeEnabled()
  await expect(blankCopyPairs).not.toHaveAttribute('aria-label')
  await blankCopyPairs.click()
  await expect(
    blankPairsCard.locator('p[role="status"][aria-live="polite"]').filter({ hasText: 'Пары скопированы: в этой игре' }),
  ).toBeVisible()
  await expect(blankPairsCard.getByText('Пары скопированы: в игре «эта игра»', { exact: true })).toHaveCount(0)
  await blankPairsPage.close()

  await participant.goto('/new')
  await participant.getByLabel('Название').fill('Новая игра для импорта')
  await clickAddressedCreateGame(participant, 'Новая игра для импорта')
  await expect(participant).toHaveURL(/\/game\//)
  await expect(
    participant.getByText(
      'В игре «Новая игра для импорта» пока нет прошлых игр. Они появятся после вашего участия в другой игре.',
      { exact: true },
    ),
  ).toHaveCount(0)
  const pastGamesSection = participant
    .getByRole('heading', { name: 'Прошлые игры', exact: true })
    .locator('xpath=../..')
  await expect(pastGamesSection.getByText('Импортировано пар: 0', { exact: true })).toBeVisible()
  const emptyPastImport = await expectAddressedPastImport(
    pastGamesSection,
    'Импортировать пары из игры: выберите прошлую игру в игре «Новая игра для импорта»',
  )
  await expect(emptyPastImport).toBeDisabled()
  await expect(pastGamesSection.getByLabel('Прошлая игра для импорта пар').locator('option[value=""]')).toHaveText(
    'Выберите прошлую игру в игре «Новая игра для импорта»',
  )
  await expect(pastGamesSection.getByText('Выберите прошлую игру', { exact: true })).toHaveCount(0)
  await expect(
    pastGamesSection.getByRole('button', {
      name: 'Импортировать пары из игры: выберите прошлую игру',
      exact: true,
    }),
  ).toHaveCount(0)
  await pastGamesSection
    .getByLabel('Прошлая игра для импорта пар')
    .selectOption({ label: 'Прошлая игра для импорта · без даты' })
  const pastImport = await expectAddressedPastImport(
    pastGamesSection,
    'Импортировать пары из игры: Прошлая игра для импорта',
  )
  await expect(pastImport).toBeEnabled()
  const importResponse = participant.waitForResponse(
    (response) => response.url().includes('/past-pairs/import') && response.request().method() === 'POST',
  )
  await pastImport.click()
  expect((await importResponse).status()).toBe(201)
  await expect(pastGamesSection.getByText('Импортировано пар: 2', { exact: true })).toBeVisible()

  await organizerContext.close()
  await participantContext.close()
})

test('participants join by the common link and the organizer can remove a bad name', async ({ browser }) => {
  const organizerContext = await browser.newContext()
  const organizer = await organizerContext.newPage()

  await organizer.goto('/new')
  await organizer.getByLabel('Название').fill('Игра с общими приглашениями')
  await clickAddressedCreateGame(organizer, 'Игра с общими приглашениями')
  await expect(organizer).toHaveURL(/\/game\//)

  await organizer.getByLabel('Название вопроса').fill('Любите ли вы читать?')
  const questionTypeSelect = organizer.getByLabel('Тип вопроса')
  await expect(questionTypeSelect).toHaveCSS('appearance', 'none')
  await expect(questionTypeSelect).toHaveCSS('color-scheme', 'dark')
  await expect(organizer.getByLabel('Тип вопроса').locator('option[value="boolean"]')).toHaveText('Ответ да или нет', {
    exact: true,
  })
  await questionTypeSelect.selectOption('boolean')
  await organizer.getByLabel('Обязательно').check()
  await organizer.getByRole('button', { name: 'Добавить вопрос: Любите ли вы читать?', exact: true }).click()
  await expect(organizer.getByText('Любите ли вы читать? · Ответ да или нет', { exact: true })).toBeVisible()
  await expect(organizer.getByText('Да/Нет', { exact: true })).toHaveCount(0)

  const commonButton = organizer.getByRole('button', {
    name: 'Скопировать общую ссылку на игру: в игре «Игра с общими приглашениями»',
    exact: true,
  })
  await expect(commonButton).toBeVisible()
  await expect(commonButton).toHaveText('Скопировать общую ссылку на игру: в игре «Игра с общими приглашениями»')
  await expect(organizer.getByRole('button', { name: 'Скопировать общую ссылку на игру', exact: true })).toHaveCount(0)
  await expect(commonButton).not.toHaveAttribute('aria-label')
  const commonUrl = String(await commonButton.locator('xpath=..').locator('span').textContent()).trim()
  const commonPath = commonUrl.startsWith('http') ? new URL(commonUrl).pathname : commonUrl

  const joinerContext = await browser.newContext()
  const joiner = await joinerContext.newPage()
  await joiner.goto(commonPath)
  await expect(joiner.getByText('Присоединиться к игре', { exact: true })).toBeVisible()
  await expect(joiner.getByText('Ваше имя', { exact: true })).toBeVisible()
  await expect(joiner.getByLabel('Ваше имя')).toHaveAttribute('placeholder', 'Аня')
  await expect(joiner.getByLabel('Ваше имя')).not.toHaveAttribute('aria-label')
  const emptySelfJoinLabel = 'Присоединиться к игре: введите имя в игре «Игра с общими приглашениями»'
  const emptySelfJoinButton = joiner.getByRole('button', { name: emptySelfJoinLabel, exact: true })
  await expect(emptySelfJoinButton).toBeVisible()
  await expect(emptySelfJoinButton).toBeDisabled()
  await expect(emptySelfJoinButton).toHaveText(emptySelfJoinLabel)
  await expect(emptySelfJoinButton).not.toHaveAttribute('aria-label')
  await expect(joiner.getByRole('button', { name: 'Присоединиться к игре: введите имя', exact: true })).toHaveCount(0)
  await expect(
    joiner.getByRole('button', {
      name: 'Присоединиться к игре: введите имя в игре «эта игра»',
      exact: true,
    }),
  ).toHaveCount(0)
  await expect(joiner.getByRole('button', { name: 'Присоединиться', exact: true })).toHaveCount(0)
  await joiner.getByLabel('Ваше имя').fill('Глупое имя')
  await expect(joiner.getByRole('button', { name: 'Присоединиться к игре: Глупое имя', exact: true })).toBeVisible()
  await expect(joiner.getByRole('button', { name: 'Присоединиться', exact: true })).toHaveCount(0)
  await joiner.getByRole('button', { name: 'Присоединиться к игре: Глупое имя', exact: true }).click()
  await expect(joiner).toHaveURL(/\/join\//)
  await expect(joiner.getByRole('heading', { name: 'Анкета' })).toBeVisible()
  await expect(joiner.getByText('Любите ли вы читать? (обязательно)', { exact: true })).toBeVisible()
  await joiner.getByLabel('Любите ли вы читать? (обязательно)').selectOption('да')
  await clickAddressedSaveAnswers(joiner, 'Сохранить ответы: Вопросы в игре «Игра с общими приглашениями»')
  await expect(joiner.getByRole('combobox', { name: 'Любите ли вы читать? (обязательно)' })).toHaveValue('да')

  const inviteKey = `santa-invite:${commonPath.split('/').filter(Boolean).pop()}`
  const savedInvite = await joiner.evaluate((key) => localStorage.getItem(key), inviteKey)
  const joinerCookies = await joinerContext.cookies()
  await joinerContext.clearCookies()
  const blankGameTitlePage = await joinerContext.newPage()
  await blankGameTitlePage.addInitScript((key) => localStorage.removeItem(key), inviteKey)
  await blankGameTitlePage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({
      response,
      json: { ...payload, title: '   ', game: { ...payload.game, title: '   ' } },
    })
  })
  await blankGameTitlePage.route('**/api/games/*/questions', async (route) => {
    const response = await route.fetch()
    const questions = await response.json()
    await route.fulfill({
      response,
      json: questions.map((question, index) => (index === 0 ? { ...question, название: '   ' } : question)),
    })
  })
  await blankGameTitlePage.route('**/api/invites/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, игра: { ...payload.игра, название: '   ' } } })
  })
  await blankGameTitlePage.goto(commonPath)
  const blankSelfJoinLabel = 'Присоединиться к игре: введите имя в этой игре'
  const blankSelfJoinButton = blankGameTitlePage.getByRole('button', {
    name: blankSelfJoinLabel,
    exact: true,
  })
  await expect(blankSelfJoinButton).toBeVisible()
  await expect(blankSelfJoinButton).toBeDisabled()
  await expect(blankSelfJoinButton).toHaveText(blankSelfJoinLabel)
  await expect(blankSelfJoinButton).not.toHaveAttribute('aria-label')
  await expect(
    blankGameTitlePage.getByRole('button', { name: 'Присоединиться к игре: введите имя', exact: true }),
  ).toHaveCount(0)
  await expect(
    blankGameTitlePage.getByRole('button', {
      name: 'Присоединиться к игре: введите имя в игре «эта игра»',
      exact: true,
    }),
  ).toHaveCount(0)
  await blankGameTitlePage.getByLabel('Ваше имя').fill('Новый участник')
  await blankGameTitlePage.getByRole('button', { name: 'Присоединиться к игре: Новый участник', exact: true }).click()
  await expect(blankGameTitlePage).toHaveURL(/\/join\//)
  await expect(
    blankGameTitlePage.getByText('Вопрос в этой игре без названия (обязательно)', { exact: true }),
  ).toBeVisible()
  await expect(
    blankGameTitlePage.getByRole('combobox', {
      name: 'Вопрос в этой игре без названия (обязательно)',
    }),
  ).toBeVisible()
  await expect(
    blankGameTitlePage.getByText('Вопрос в игре «эта игра» без названия (обязательно)', { exact: true }),
  ).toHaveCount(0)
  const blankGameTitleSave = blankGameTitlePage.getByRole('button', {
    name: 'Сохранить ответы: Вопросы в этой игре',
    exact: true,
  })
  await expect(blankGameTitleSave).toBeVisible()
  await expect(blankGameTitleSave).not.toHaveAttribute('aria-label')
  await expect(blankGameTitlePage.getByRole('button', { name: 'Сохранить ответы: игра', exact: true })).toHaveCount(0)
  await blankGameTitleSave.click()
  const blankGameTitleSelect = blankGameTitlePage.getByRole('combobox', {
    name: 'Вопрос в этой игре без названия (обязательно)',
  })
  await expect(blankGameTitleSelect).toHaveAttribute('aria-invalid', 'true')
  const blankGameTitleErrorId = await blankGameTitleSelect.getAttribute('aria-describedby')
  expect(blankGameTitleErrorId).toBeTruthy()
  const blankGameTitleError = blankGameTitlePage.locator(`[id="${blankGameTitleErrorId}"]`)
  await expect(blankGameTitleError).toHaveAttribute('role', 'alert')
  await expect(blankGameTitleError).toHaveText(
    'Ответьте на обязательный вопрос: Вопрос в этой игре без названия (обязательно)',
  )
  await expect(blankGameTitlePage.getByText('Ответьте на обязательный вопрос', { exact: true })).toHaveCount(0)
  await blankGameTitlePage.close()

  const blankCardPage = await joinerContext.newPage()
  await blankCardPage.addInitScript((key) => localStorage.removeItem(key), inviteKey)
  await blankCardPage.route('**/api/invites/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, игра: { ...payload.игра, название: '   ' } } })
  })
  await blankCardPage.goto(commonPath)
  await blankCardPage.getByLabel('Ваше имя').fill('Карточка без названия')
  await blankCardPage.getByRole('button', { name: 'Присоединиться к игре: Карточка без названия', exact: true }).click()
  await expect(blankCardPage).toHaveURL(/\/join\//)
  const blankCardConfirm = blankCardPage.getByRole('button', {
    name: 'Подтвердить участие: в этой игре',
    exact: true,
  })
  await expect(blankCardConfirm).toBeVisible()
  await expect(blankCardConfirm).not.toHaveAttribute('aria-label')
  await expect(blankCardPage.getByRole('button', { name: 'Подтвердить участие: игра', exact: true })).toHaveCount(0)
  await blankCardConfirm.click()
  await expect(blankCardPage.getByText('Вы в игре')).toBeVisible()
  const blankCardUpdate = blankCardPage.getByRole('button', {
    name: 'Обновить карточку: в этой игре',
    exact: true,
  })
  await expect(blankCardUpdate).toBeVisible()
  await expect(blankCardUpdate).not.toHaveAttribute('aria-label')
  await expect(blankCardPage.getByRole('button', { name: 'Обновить карточку: игра', exact: true })).toHaveCount(0)
  await blankCardPage.close()

  await joinerContext.addCookies(joinerCookies)
  await joiner.evaluate(
    ({ key, value }) => {
      if (value === null) localStorage.removeItem(key)
      else localStorage.setItem(key, value)
    },
    { key: inviteKey, value: savedInvite },
  )

  await joiner.route('**/api/games/*/questions', async (route) => {
    const response = await route.fetch()
    const questions = await response.json()
    await route.fulfill({
      response,
      json: questions.map((question, index) => (index === 0 ? { ...question, название: '   ' } : question)),
    })
  })
  await joiner.reload()
  await expect(
    joiner.getByText('Вопрос в игре «Игра с общими приглашениями» без названия (обязательно)', { exact: true }),
  ).toBeVisible()
  await expect(
    joiner.getByRole('combobox', {
      name: 'Вопрос в игре «Игра с общими приглашениями» без названия (обязательно)',
    }),
  ).toBeVisible()
  await expect(joiner.getByText('Любите ли вы читать? (обязательно)', { exact: true })).toHaveCount(0)
  await joiner.unroute('**/api/games/*/questions')
  await joiner.reload()
  await expect(joiner.getByText('Любите ли вы читать? (обязательно)', { exact: true })).toBeVisible()
  await expect(
    joiner.getByText('Вопрос в игре «Игра с общими приглашениями» без названия (обязательно)', { exact: true }),
  ).toHaveCount(0)

  await joiner.getByLabel('Желания').fill('Книга')
  await clickAddressedCardSubmit(joiner, 'Подтвердить участие: в игре «Игра с общими приглашениями»')
  await expect(joiner.getByText('Вы в игре')).toBeVisible()

  await organizer.reload()
  const badInvite = organizer.getByRole('button', {
    name: 'Скопировать ссылку-приглашение для Глупое имя — в игре «Игра с общими приглашениями»',
    exact: true,
  })
  await expect(badInvite).toBeVisible()
  await organizer.getByRole('button', { name: /Глупое имя.*участвует/ }).click()
  const cardForm = organizer.locator('form').filter({ has: organizer.getByLabel('Имя', { exact: true }) })
  const cardEmail = cardForm.getByLabel('Почта (необязательно)', { exact: true })
  await expect(cardEmail).toBeVisible()
  await expect(cardEmail.locator('xpath=..')).toHaveText('Почта (необязательно)')
  await expect(cardEmail).not.toHaveAttribute('aria-label')
  await expect(cardForm.getByText('Email', { exact: true })).toHaveCount(0)
  await expectAddressedParticipantSave(organizer, 'Сохранить карточку: Глупое имя')
  await organizer.getByLabel('Имя', { exact: true }).fill('Аня')
  const saveRenamedCard = await expectAddressedParticipantSave(organizer, 'Сохранить карточку: Аня')
  await saveRenamedCard.click()
  await expect(badInvite).toHaveCount(0)
  const renamedInvite = organizer.getByRole('button', {
    name: 'Скопировать ссылку-приглашение для Аня — в игре «Игра с общими приглашениями»',
    exact: true,
  })
  await expect(renamedInvite).toBeVisible()
  const renamedCard = organizer.getByRole('button', { name: /Аня.*участвует/ })
  await expect(renamedCard).toBeVisible()
  await renamedCard.click()
  organizer.once('dialog', (dialog) => dialog.accept())
  const removeBadName = organizer.getByRole('button', { name: 'Удалить участника Аня' })
  await expect(removeBadName).not.toHaveAttribute('aria-label')
  await expect(removeBadName).toHaveText('Удалить участника Аня')
  await removeBadName.click()
  await expect(renamedInvite).toHaveCount(0)

  await organizerContext.close()
  await joinerContext.close()
})

test('assistant invite is accepted in another browser context and survives page reload', async ({ browser }) => {
  const organizerContext = await browser.newContext()
  const organizer = await organizerContext.newPage()

  await organizer.goto('/new')
  const origin = await organizer.evaluate(() => window.location.origin)
  await organizerContext.grantPermissions(['clipboard-read', 'clipboard-write'], { origin })
  await organizer.getByLabel('Название').fill('Игра с помощником')
  await clickAddressedCreateGame(organizer, 'Игра с помощником')
  await expect(organizer).toHaveURL(/\/game\//)
  await expect(organizer.getByRole('heading', { name: 'Игра с помощником' })).toBeVisible()
  const emptyOrganizersRoute = '**/api/games/*/organizers'
  await organizer.route(emptyOrganizersRoute, (route) => route.fulfill({ json: [] }))
  await organizer.reload()
  await expectEmptyOrganizersHint(organizer, 'В игре «Игра с помощником» пока нет организаторов.')
  await organizer.unroute(emptyOrganizersRoute)
  await organizer.reload()
  await expect(organizer.getByTestId('organizer-team').getByText('Создатель игры', { exact: true })).toBeVisible()
  await expect(organizer.getByText('В игре «Игра с помощником» пока нет организаторов.', { exact: true })).toHaveCount(
    0,
  )
  await expect(organizer.getByText('Максимум три организатора')).toBeVisible()

  await organizer.getByLabel('Список имён через запятую').fill('Вера, Глеб')
  await organizer.getByRole('button', { name: 'Добавить список: Вера, Глеб', exact: true }).click()
  await expect(
    organizer.getByRole('button', {
      name: 'Скопировать ссылку-приглашение для Вера — в игре «Игра с помощником»',
      exact: true,
    }),
  ).toBeVisible()

  const inviteAssistant = organizer.getByRole('button', {
    name: 'Пригласить помощника в игру: в игре «Игра с помощником»',
    exact: true,
  })
  await expect(inviteAssistant).toBeVisible()
  await expect(organizer.getByRole('button', { name: 'Пригласить помощника', exact: true })).toHaveCount(0)
  const inviteResponsePromise = organizer.waitForResponse(
    (response) => response.url().includes('/organizers/invite') && response.request().method() === 'POST',
  )
  await inviteAssistant.click()
  const inviteResponse = await inviteResponsePromise
  expect(inviteResponse.status()).toBe(201)
  const inviteUrl = (await inviteResponse.json()).url
  const invitePath = new URL(inviteUrl).pathname
  const assistantInviteCopy = organizer.getByRole('button', {
    name: 'Скопировать приглашение помощника: в игре «Игра с помощником»',
    exact: true,
  })
  await expect(assistantInviteCopy).toBeVisible()
  await expect(organizer.getByRole('button', { name: 'Скопировать приглашение помощника', exact: true })).toHaveCount(0)
  await assistantInviteCopy.click()
  const assistantInviteStatus = assistantInviteCopy.locator('xpath=..').getByRole('status')
  await expect(assistantInviteStatus).toHaveText('Приглашение помощника скопировано: в игре «Игра с помощником»')
  await expect(assistantInviteStatus).not.toHaveText(/^Скопировано$/)
  expect(await organizer.evaluate(() => navigator.clipboard.readText())).toBe(inviteUrl)

  const readOrganizers = () =>
    organizer.evaluate(async () => {
      const token = location.pathname.split('/').filter(Boolean).pop()
      const response = await fetch(`/api/games/${encodeURIComponent(token)}/organizers`)
      if (!response.ok) throw new Error('Не удалось прочитать организаторов')
      return response.json()
    })
  await organizer.reload()
  const pendingOrganizers = await readOrganizers()
  const owner = pendingOrganizers.find((item) => item.role === 'owner')
  const pending = pendingOrganizers.find((item) => item.invited)
  expect(owner?.displayName).toBe('Создатель игры')
  expect(pending?.displayName).toBe('Приглашённый организатор')
  expect(pending?.createdAt).toBeTruthy()
  const pendingInviteDate = new Date(String(pending.createdAt).replace(' ', 'T')).toLocaleDateString('ru-RU')

  const team = organizer.getByTestId('organizer-team')
  await expect(team.getByText('Создатель игры', { exact: true })).toBeVisible()
  await expect(team.getByText('Приглашённый организатор', { exact: true })).toBeVisible()
  await expect(team.getByText(`Приглашение создано: ${pendingInviteDate}`, { exact: true })).toBeVisible()
  await expect(team.getByText('Ожидает принятия', { exact: true })).toHaveCount(0)
  await expect(team.getByText('создатель', { exact: true })).toHaveCount(1)
  await expect(team.getByText('ожидает принятия', { exact: true })).toHaveCount(1)
  await expect(team.getByText('организатор', { exact: true })).toHaveCount(0)
  await expect(team.getByText('Приглашение ещё не принято')).toHaveCount(0)
  await expect(team).not.toContainText('@')
  await expect(team).not.toContainText('/organizer/')
  await expect(team).not.toContainText('Организатор #')
  const pendingCancel = team.getByRole('button', {
    name: 'Отменить приглашение: Приглашённый организатор',
    exact: true,
  })
  await expect(pendingCancel).toBeVisible()
  await expect(team.getByRole('button', { name: 'Отменить', exact: true })).toHaveCount(0)
  await expect(team.getByRole('button', { name: 'Удалить', exact: true })).toHaveCount(0)

  const assistantContext = await browser.newContext()
  const assistant = await assistantContext.newPage()
  await assistant.goto(invitePath)
  await expect(assistant).toHaveURL(/\/game\//)
  await expect(assistant.getByRole('heading', { name: 'Игра с помощником' })).toBeVisible()

  await organizer.reload()
  const acceptedOrganizers = await readOrganizers()
  const accepted = acceptedOrganizers.find((item) => item.role === 'organizer' && item.status === 'accepted')
  expect(accepted?.displayName).toBe('Помощник организатора')
  expect(accepted?.createdAt).toBeTruthy()

  const organizerTeam = organizer.getByTestId('organizer-team')
  await expect(organizerTeam.getByText('Помощник организатора', { exact: true })).toBeVisible()
  await expect(organizerTeam.getByText(/Приглашение создано:/)).toHaveCount(0)
  await expect(organizerTeam.getByText('создатель', { exact: true })).toHaveCount(1)
  await expect(organizerTeam.getByText('организатор', { exact: true })).toHaveCount(1)
  await expect(organizerTeam.getByText('ожидает принятия', { exact: true })).toHaveCount(0)
  await expect(organizerTeam.getByText('Приглашение ещё не принято')).toHaveCount(0)
  await expect(organizerTeam).not.toContainText('@')
  await expect(organizerTeam).not.toContainText('/organizer/')
  await expect(organizerTeam).not.toContainText('Организатор #')
  const unknownOrganizerPage = await organizerContext.newPage()
  await unknownOrganizerPage.route('**/api/games/*/organizers', async (route) => {
    const response = await route.fetch()
    const organizersPayload = await response.json()
    await route.fulfill({
      response,
      json: [
        ...organizersPayload,
        { id: 901, role: 'future_role', status: 'accepted', invited: false, displayName: 'Будущий помощник' },
        {
          id: 902,
          role: 'organizer',
          status: 'future_status',
          invited: false,
          displayName: 'Помощник с будущим статусом',
        },
      ],
    })
  })
  await unknownOrganizerPage.goto(organizer.url())
  const unknownOrganizerTeam = unknownOrganizerPage.getByTestId('organizer-team')
  await expect(unknownOrganizerTeam.getByText('создатель', { exact: true })).toHaveCount(1)
  await expect(unknownOrganizerTeam.getByText('организатор', { exact: true })).toHaveCount(1)
  await expect(
    unknownOrganizerTeam.getByText(
      'Статус организатора «Будущий помощник» в игре «Игра с помощником» пока не указан.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(
    unknownOrganizerTeam.getByText(
      'Статус организатора «Помощник с будущим статусом» в игре «Игра с помощником» пока не указан.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(unknownOrganizerTeam.getByText('future_role', { exact: true })).toHaveCount(0)
  await expect(unknownOrganizerTeam.getByText('future_status', { exact: true })).toHaveCount(0)
  await unknownOrganizerPage.close()
  const blankTitleUnknownOrganizerPage = await organizerContext.newPage()
  await blankTitleUnknownOrganizerPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, game: { ...payload.game, title: '   ' } } })
  })
  await blankTitleUnknownOrganizerPage.route('**/api/games/*/organizers', async (route) => {
    const response = await route.fetch()
    const organizersPayload = await response.json()
    await route.fulfill({
      response,
      json: [
        ...organizersPayload,
        { id: 901, role: 'future_role', status: 'accepted', invited: false, displayName: 'Будущий помощник' },
        {
          id: 902,
          role: 'organizer',
          status: 'future_status',
          invited: false,
          displayName: 'Помощник с будущим статусом',
        },
      ],
    })
  })
  await blankTitleUnknownOrganizerPage.goto(organizer.url())
  const blankTitleUnknownOrganizerTeam = blankTitleUnknownOrganizerPage.getByTestId('organizer-team')
  await expect(
    blankTitleUnknownOrganizerTeam.getByText('Статус организатора «Будущий помощник» в этой игре пока не указан.', {
      exact: true,
    }),
  ).toBeVisible()
  await expect(
    blankTitleUnknownOrganizerTeam.getByText(
      'Статус организатора «Помощник с будущим статусом» в этой игре пока не указан.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(
    blankTitleUnknownOrganizerTeam.getByText(
      'Статус организатора «Будущий помощник» в игре «эта игра» пока не указан.',
      { exact: true },
    ),
  ).toHaveCount(0)
  await expect(
    blankTitleUnknownOrganizerTeam.getByText(
      'Статус организатора «Помощник с будущим статусом» в игре «эта игра» пока не указан.',
      { exact: true },
    ),
  ).toHaveCount(0)
  await blankTitleUnknownOrganizerPage.close()
  const removeAssistant = organizerTeam.getByRole('button', {
    name: 'Удалить организатора: Помощник организатора',
    exact: true,
  })
  await expect(removeAssistant).toBeVisible()
  await expect(organizerTeam.getByRole('button', { name: 'Удалить', exact: true })).toHaveCount(0)

  await assistant.reload()
  const assistantTeam = assistant.getByTestId('organizer-team')
  await expect(assistantTeam.getByText('создатель', { exact: true })).toHaveCount(1)
  await expect(assistantTeam.getByText('организатор', { exact: true })).toHaveCount(1)
  await expect(assistantTeam.getByText('ожидает принятия', { exact: true })).toHaveCount(0)

  const removeResponsePromise = organizer.waitForResponse(
    (response) => response.url().includes('/organizers/') && response.request().method() === 'DELETE',
  )
  let removeDialogMessage
  organizer.once('dialog', async (dialog) => {
    removeDialogMessage = dialog.message()
    await dialog.accept()
  })
  await removeAssistant.click()
  expect(removeDialogMessage).toBe('Удалить организатора: Помощник организатора?')
  expect(removeDialogMessage).not.toBe('Удалить организатора?')
  expect(removeDialogMessage).not.toBe('Отменить приглашение организатора?')
  expect((await removeResponsePromise).status()).toBe(200)
  await expect(removeAssistant).toHaveCount(0)

  const secondInviteResponsePromise = organizer.waitForResponse(
    (response) => response.url().includes('/organizers/invite') && response.request().method() === 'POST',
  )
  await organizer
    .getByRole('button', { name: 'Пригласить помощника в игру: в игре «Игра с помощником»', exact: true })
    .click()
  expect((await secondInviteResponsePromise).status()).toBe(201)
  await organizer.reload()
  const cancelOrganizers = await readOrganizers()
  const cancelTarget = cancelOrganizers.find((item) => item.invited)
  expect(cancelTarget?.displayName).toBe('Приглашённый организатор')
  const cancelInvite = organizer
    .getByTestId('organizer-team')
    .getByRole('button', { name: 'Отменить приглашение: Приглашённый организатор', exact: true })
  await expect(cancelInvite).toBeVisible()
  const cancelResponsePromise = organizer.waitForResponse(
    (response) => response.url().includes('/organizers/') && response.request().method() === 'DELETE',
  )
  let cancelDialogMessage
  organizer.once('dialog', async (dialog) => {
    cancelDialogMessage = dialog.message()
    await dialog.accept()
  })
  await cancelInvite.click()
  expect(cancelDialogMessage).toBe('Отменить приглашение: Приглашённый организатор?')
  expect(cancelDialogMessage).not.toBe('Отменить приглашение организатора?')
  expect(cancelDialogMessage).not.toBe('Удалить организатора?')
  expect((await cancelResponsePromise).status()).toBe(200)
  await expect(cancelInvite).toHaveCount(0)
  await expect(organizer.getByRole('button', { name: 'Отменить', exact: true })).toHaveCount(0)

  await organizerContext.close()
  await assistantContext.close()
})

test('my games copies an absolute game link from the cabinet', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const title = 'Игра с кабинетной ссылкой'

  await page.goto('/new')
  const origin = await page.evaluate(() => window.location.origin)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin })

  await page.getByLabel('Название').fill(title)
  await clickAddressedCreateGame(page, title)
  await expect(page).toHaveURL(/\/game\/[^/]+$/)
  const gameToken = new URL(page.url()).pathname.split('/').pop()
  await expect(page.getByLabel('Формат')).toHaveCSS('color-scheme', 'dark')
  await expectDateFieldTheme(page, 'dark', 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.15)', '%23cbd5e1')

  const blankBudgetDateText = 'Бюджет в этой игре пока не задан. · Дата обмена в этой игре пока не задана.'
  const blankBudgetDatePage = await context.newPage()
  await blankBudgetDatePage.route('**/api/me/games', async (route) => {
    const response = await route.fetch()
    const gamesPayload = await response.json()
    await route.fulfill({
      response,
      json: gamesPayload.map((game, index) =>
        index === 0 ? { ...game, название: '   ', бюджет: '', датаОбмена: '' } : game,
      ),
    })
  })
  await blankBudgetDatePage.goto('/my')
  await expect(blankBudgetDatePage.getByText(blankBudgetDateText, { exact: true })).toHaveText(blankBudgetDateText)
  await expect(blankBudgetDatePage.getByText('Бюджет в игре «эта игра» пока не задан.', { exact: true })).toHaveCount(0)
  await expect(
    blankBudgetDatePage.getByText('Дата обмена в игре «эта игра» пока не задана.', { exact: true }),
  ).toHaveCount(0)
  await blankBudgetDatePage.close()

  await page.goto('/my')
  await expect(page).toHaveURL(/\/my$/)
  await expect(page.getByRole('heading', { name: 'Мои игры и обмены' })).toBeVisible()
  await expect(page.getByText(/\/game\/[0-9a-f-]/i)).toHaveCount(0)
  const cabinetGameCard = page.getByRole('button', { name: `Открыть игру ${title}` }).locator('xpath=..')
  await expect(cabinetGameCard.getByText('создатель', { exact: true })).toBeVisible()
  const emptyBudgetText = `Бюджет в игре «${title}» пока не задан.`
  const emptyExchangeDateText = `Дата обмена в игре «${title}» пока не задана.`
  const budgetDateLine = cabinetGameCard.locator('p').first()
  await expect(budgetDateLine).toHaveText(`${emptyBudgetText} · ${emptyExchangeDateText}`)
  await expect(page.getByText('без бюджета', { exact: false })).toHaveCount(0)
  await expect(page.getByText('дата не задана', { exact: false })).toHaveCount(0)

  await page.route('**/api/me/games', async (route) => {
    const response = await route.fetch()
    const gamesPayload = await response.json()
    await route.fulfill({
      response,
      json: gamesPayload.map((game, index) =>
        index === 0 ? { ...game, бюджет: '1500 ₽', датаОбмена: '25 декабря' } : game,
      ),
    })
  })
  await page.reload()
  await expect(budgetDateLine).toHaveText('1500 ₽ · 25 декабря')
  await expect(page.getByText(emptyBudgetText, { exact: false })).toHaveCount(0)
  await expect(page.getByText(emptyExchangeDateText, { exact: false })).toHaveCount(0)

  const copyButton = page.getByRole('button', { name: `Скопировать ссылку на игру ${title}` })
  await expect(copyButton).toBeVisible()
  await expect(copyButton).toHaveText(`Скопировать ссылку на игру ${title}`)
  await expect(copyButton).not.toHaveAttribute('aria-label')
  expect(await copyButton.evaluate((element) => element.tagName)).toBe('BUTTON')
  expect(await copyButton.evaluate((element) => element.querySelector('button, a, [role="button"]') !== null)).toBe(
    false,
  )

  await copyButton.click()
  await expect(page.getByText(`Ссылка на игру скопирована: ${title}`, { exact: true })).toBeVisible()
  await expect(page.getByText('Скопировано', { exact: true })).toHaveCount(0)
  const clipboard = await page.evaluate(() => navigator.clipboard.readText())
  expect(clipboard).toBe(`${origin}/game/${gameToken}`)

  const unknownRoleFallback = `Роль в игре «${title}» пока не указана.`
  const participantRolePage = await context.newPage()
  await participantRolePage.route('**/api/me/games', async (route) => {
    const response = await route.fetch()
    const gamesPayload = await response.json()
    await route.fulfill({
      response,
      json: gamesPayload.map((game, index) => (index === 0 ? { ...game, роль: 'participant' } : game)),
    })
  })
  await participantRolePage.goto('/my')
  const participantRoleCard = participantRolePage
    .getByRole('button', { name: `Открыть игру ${title}` })
    .locator('xpath=..')
  await expect(participantRoleCard.getByText('участник', { exact: true })).toBeVisible()
  await expect(participantRoleCard.getByText(unknownRoleFallback, { exact: true })).toHaveCount(0)
  await participantRolePage.close()

  const futureRolePage = await context.newPage()
  await futureRolePage.route('**/api/me/games', async (route) => {
    const response = await route.fetch()
    const gamesPayload = await response.json()
    await route.fulfill({
      response,
      json: gamesPayload.map((game, index) => (index === 0 ? { ...game, роль: 'future_role' } : game)),
    })
  })
  await futureRolePage.goto('/my')
  const futureRoleCard = futureRolePage.getByRole('button', { name: `Открыть игру ${title}` }).locator('xpath=..')
  await expect(futureRoleCard.getByText(unknownRoleFallback, { exact: true })).toBeVisible()
  await expect(futureRoleCard.getByText('участник', { exact: true })).toHaveCount(0)
  await expect(futureRoleCard.getByText('future_role', { exact: true })).toHaveCount(0)
  await futureRolePage.close()

  await context.close()
})

test('cabinet game search filters only real game cards', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const firstTitle = 'Летняя игра кабинета'
  const secondTitle = 'Зимняя игра кабинета'

  await page.goto('/my')
  await expectEmptyGamesHint(page, 'В этом кабинете пока нет игр.')
  await expect(page.getByText('В этом кабинете нет игр с названием', { exact: false })).toHaveCount(0)

  await page.goto('/new')
  await page.getByLabel('Название').fill(firstTitle)
  await clickAddressedCreateGame(page, firstTitle)
  await expect(page).toHaveURL(/\/game\//)
  await page.goto('/new')
  await page.getByLabel('Название').fill(secondTitle)
  await clickAddressedCreateGame(page, secondTitle)
  await expect(page).toHaveURL(/\/game\//)

  await page.goto('/my')
  const gamesSection = page.getByRole('heading', { name: 'Игры', exact: true }).locator('xpath=..')
  const searchInput = gamesSection.getByLabel('Поиск по названию игры', { exact: true })
  const searchLabel = gamesSection.locator('label').filter({ hasText: 'Поиск по названию игры' })
  await expect(searchLabel.locator('span').first()).toHaveText('Поиск по названию игры')
  await expect(searchLabel.locator('span').first()).toBeVisible()
  await expect(searchInput).toBeVisible()
  await expect(searchInput).toHaveAttribute('placeholder', 'Например, Браузерная игра')
  await expect(searchInput).not.toHaveAttribute('aria-label')
  await expect(searchInput).toHaveClass(/rounded-xl/)
  await expect(searchInput).toHaveClass(/border-white\/15/)

  const firstGame = page.getByRole('button', { name: `Открыть игру ${firstTitle}`, exact: true })
  const secondGame = page.getByRole('button', { name: `Открыть игру ${secondTitle}`, exact: true })
  await expect(firstGame).toBeVisible()
  await expect(secondGame).toBeVisible()

  await searchInput.fill('  ЛЕТНЯЯ  ')
  await expect(firstGame).toBeVisible()
  await expect(secondGame).toHaveCount(0)

  await searchInput.fill('нет такой игры')
  await expect(firstGame).toHaveCount(0)
  await expect(secondGame).toHaveCount(0)
  await expect(
    gamesSection.getByText('В этом кабинете нет игр с названием «нет такой игры».', { exact: true }),
  ).toBeVisible()
  await expect(gamesSection.getByRole('link', { name: 'Создайте первую игру', exact: true })).toHaveCount(0)

  await searchInput.fill('   ')
  await expect(firstGame).toBeVisible()
  await expect(secondGame).toBeVisible()
  await expect(gamesSection.getByText('В этом кабинете нет игр с названием', { exact: false })).toHaveCount(0)

  const blankTitlePage = await context.newPage()
  await blankTitlePage.route('**/api/me/games', async (route) => {
    const response = await route.fetch()
    const gamesPayload = await response.json()
    await route.fulfill({
      response,
      json: gamesPayload.map((game) => (game.название === firstTitle ? { ...game, название: '   ' } : game)),
    })
  })
  await blankTitlePage.goto('/my')
  const blankSearch = blankTitlePage.getByLabel('Поиск по названию игры', { exact: true })
  await blankSearch.fill('ЭТА ИГРА')
  await expect(blankTitlePage.getByRole('button', { name: /Открыть игру/ })).toHaveCount(1)
  await expect(blankTitlePage.getByRole('button', { name: `Открыть игру ${secondTitle}`, exact: true })).toHaveCount(0)
  await blankSearch.fill('')
  await expect(blankTitlePage.getByRole('button', { name: /Открыть игру/ })).toHaveCount(2)
  await blankTitlePage.close()

  await context.close()
})

test('anonymous access is restored from a recovery code in a clean context', async ({ browser }) => {
  const ownerContext = await browser.newContext()
  const owner = await ownerContext.newPage()
  const title = 'Игра с восстановлением доступа'

  await owner.goto('/new')
  const origin = await owner.evaluate(() => window.location.origin)
  await ownerContext.grantPermissions(['clipboard-read', 'clipboard-write'], { origin })

  await owner.getByLabel('Название').fill(title)
  await clickAddressedCreateGame(owner, title)
  await expect(owner).toHaveURL(/\/game\//)

  await owner.goto('/my')
  const ownerCodes = owner.getByRole('region', { name: 'Код восстановления' })
  await expect(
    ownerCodes.getByText(
      'Сохраните код: он вернёт доступ к играм в другом браузере. Код одноразовый — после восстановления появится новый.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(
    ownerCodes.getByText('Сохраните код: он вернёт доступ к играм в другом браузере.', { exact: true }),
  ).toHaveCount(0)
  const copyButton = await expectRecoveryCopyButton(ownerCodes)
  await copyButton.click()
  const recoveryCode = await owner.evaluate(() => navigator.clipboard.readText())
  expect(recoveryCode).toMatch(/^[0-9A-F]{32}$/)
  expect(await copyButton.textContent()).not.toContain(recoveryCode)
  const ownerGameButton = owner.getByRole('button', { name: `Открыть игру ${title}` })
  const ownerGameCard = ownerGameButton.locator('xpath=..')
  await expect(ownerGameButton).toBeVisible()
  await expect(ownerGameButton).toHaveText(`Открыть игру ${title}`)
  await expect(ownerGameButton).not.toHaveAttribute('aria-label')
  await expect(ownerGameCard.getByText('создатель', { exact: true })).toBeVisible()
  await ownerGameButton.click()
  await expect(owner).toHaveURL(/\/game\//)
  await ownerContext.close()

  const cleanContext = await browser.newContext()
  const restored = await cleanContext.newPage()

  await restored.goto('/my')
  await expect(
    restored.getByText('Без регистрации: ваши игры доступны в этом браузере.', { exact: true }),
  ).toBeVisible()
  await expect(restored.getByText('Анонимный доступ: игры привязаны к этому браузеру', { exact: true })).toHaveCount(0)
  const recoveryInput = restored.getByRole('textbox', { name: 'Код восстановления' })
  await expect(recoveryInput).toBeVisible()
  await expect(recoveryInput).not.toHaveAttribute('aria-label')
  await expect(recoveryInput).toHaveAttribute('placeholder', 'Например, A1B2C3D4E5F60718293A4B5C6D7E8F90')
  await expect(recoveryInput).not.toHaveAttribute('placeholder', 'Например, A1B2C3D4')
  await expect(
    restored
      .getByRole('textbox', { name: 'Код восстановления' })
      .locator('..')
      .getByText('Код восстановления', { exact: true }),
  ).toBeVisible()
  await expect(restored.getByRole('heading', { name: 'Мои игры и обмены' })).toBeVisible()
  await expectEmptyGamesHint(restored, 'В этом кабинете пока нет игр.')
  const exchangesSection = restored.getByRole('heading', { name: 'Мой обмен', exact: true }).locator('xpath=../..')
  await expect(
    exchangesSection.getByText('Вы пока не участвуете в играх: здесь появятся пары после жеребьёвки.', { exact: true }),
  ).toBeVisible()
  await expect(exchangesSection.getByText('Пары появятся после жеребьёвки.', { exact: true })).toHaveCount(0)
  await expect(restored.getByRole('button', { name: `Открыть игру ${title}` })).toHaveCount(0)

  const emptyRecoverySubmitLabel = 'Восстановить доступ: код ••••введите код'
  const recoverySuffix = recoveryCode.trim().slice(-4)
  const filledRecoverySubmitLabel = `Восстановить доступ: код ••••${recoverySuffix}`
  const busyRecoverySubmitLabel = `Восстанавливаем доступ: код ••••${recoverySuffix}`
  const recoveryButton = await expectRecoverySubmitButton(restored, emptyRecoverySubmitLabel)
  await expect(recoveryButton).toBeDisabled()
  expect(await recoveryButton.textContent()).not.toContain(recoveryCode)
  await recoveryInput.fill(recoveryCode)
  const readyRecoveryButton = await expectRecoverySubmitButton(restored, filledRecoverySubmitLabel)
  await expect(readyRecoveryButton).toBeEnabled()
  expect(await readyRecoveryButton.textContent()).not.toContain(recoveryCode)
  await restored.route('**/api/auth/recovery', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700))
    await route.continue()
  })
  const recoveryResponsePromise = restored.waitForResponse(
    (response) => response.url().includes('/api/auth/recovery') && response.request().method() === 'POST',
  )
  await readyRecoveryButton.click()
  await expectRecoverySubmitButton(restored, busyRecoverySubmitLabel)
  const recoveryResponse = await recoveryResponsePromise
  await restored.unroute('**/api/auth/recovery')
  expect(recoveryResponse.status()).toBe(200)

  await expect(restored.getByRole('button', { name: `Открыть игру ${title}` })).toBeVisible()
  await expect(
    exchangesSection.getByText('В ваших играх пока нет пар: они появятся после жеребьёвки.', { exact: true }),
  ).toBeVisible()
  await expect(exchangesSection.getByText('Пары появятся после жеребьёвки.', { exact: true })).toHaveCount(0)
  const restoredCodes = restored.getByRole('region', { name: 'Код восстановления' })
  await expect(restoredCodes).not.toHaveAttribute('aria-label')
  const restoredCodesHeading = restoredCodes.getByRole('heading', { name: 'Код восстановления' })
  await expect(restoredCodesHeading).toBeVisible()
  const restoredCodesTitleId = await restoredCodesHeading.getAttribute('id')
  expect(restoredCodesTitleId).toBeTruthy()
  await expect(restoredCodes).toHaveAttribute('aria-labelledby', restoredCodesTitleId)
  await expect(restoredCodes).not.toHaveAttribute('aria-labelledby', 'recovery-codes-title')
  await expectRecoveryCopyButton(restoredCodes)
  const restoredCodeValues = await restoredCodes.locator('code').allInnerTexts()
  expect(restoredCodeValues.map((value) => value.trim())).not.toContain(recoveryCode)
  expect(restoredCodeValues[0].trim()).toMatch(/^[0-9A-F]{32}$/)

  await cleanContext.close()
})

test('login clears recovery codes and logout starts a fresh anonymous session', async ({ browser, request }) => {
  const email = 'session-switch@example.test'
  const password = 'secret123'
  const account = await request.post('/api/auth/register', { data: { email, password } })
  expect(account.ok()).toBeTruthy()

  const context = await browser.newContext()
  const page = await context.newPage()
  const title = 'Игра со сменой доступа'

  await page.goto('/new')
  await page.getByLabel('Название').fill(title)
  await clickAddressedCreateGame(page, title)
  await expect(page).toHaveURL(/\/game\//)

  await page.goto('/my')
  await expect(page.getByText('Без регистрации: ваши игры доступны в этом браузере.', { exact: true })).toBeVisible()
  await expect(page.getByText('Анонимный доступ: игры привязаны к этому браузеру', { exact: true })).toHaveCount(0)
  const cabinetAuthForm = page.locator('form').filter({ has: page.getByLabel('Почта') })
  await expect(cabinetAuthForm.getByLabel('Почта')).toHaveAttribute('placeholder', 'name@example.com')
  await expect(page.getByLabel('Пароль')).toHaveAttribute('placeholder', 'Например, СинийЗонт2026')
  await expect(cabinetAuthForm.getByLabel('Почта').locator('xpath=..')).toHaveText('Почта')
  await expect(page.getByLabel('Пароль').locator('xpath=..')).toHaveText('Пароль')
  await expect(cabinetAuthForm.getByLabel('Почта')).not.toHaveAttribute('aria-label')
  await expect(page.getByLabel('Пароль')).not.toHaveAttribute('aria-label')
  await expect(cabinetAuthForm.getByText('Email', { exact: true })).toHaveCount(0)
  await expect(cabinetAuthForm.getByText('Почта', { exact: true })).toBeVisible()
  await expect(page.getByText('Пароль', { exact: true })).toBeVisible()
  const codes = page.getByRole('region', { name: 'Код восстановления' })
  await expectRecoveryCopyButton(codes)
  const oldCodes = (await codes.locator('code').allInnerTexts()).map((value) => value.trim())
  expect(oldCodes[0]).toMatch(/^[0-9A-F]{32}$/)
  await expect(page.getByRole('button', { name: `Открыть игру ${title}` })).toBeVisible()
  await expectAuthButton(page, 'Зарегистрироваться: сначала введите почту')
  await expectAuthButton(page, 'Войти: сначала введите почту')
  for (const oldLabel of [
    'Зарегистрироваться: укажите почту',
    'Создаём аккаунт: укажите почту',
    'Войти: укажите почту',
    'Входим: укажите почту',
  ]) {
    await expect(page.getByRole('button', { name: oldLabel, exact: true })).toHaveCount(0)
  }

  await cabinetAuthForm.getByLabel('Почта').fill(email)
  await page.getByLabel('Пароль').fill(password)
  const registerButton = await expectAuthButton(page, `Зарегистрироваться: ${email}`)
  const loginButton = await expectAuthButton(page, `Войти: ${email}`)
  for (const button of [registerButton, loginButton]) {
    const labelText = await button.textContent()
    expect(labelText).not.toContain(password)
    expect(labelText).not.toContain(oldCodes[0])
  }
  const authAlert = page.getByRole('alert')
  await page.route('**/api/auth/register', (route) =>
    route.fulfill({ status: 409, json: { ошибка: 'Эта почта уже занята' } }),
  )
  await registerButton.click()
  await expect(authAlert).toBeVisible()
  await expect(authAlert).toHaveText('Эта почта уже занята', { exact: true })

  await page.unroute('**/api/auth/register')
  await page.route('**/api/auth/login', (route) =>
    route.fulfill({ status: 401, json: { ошибка: 'Неверная почта или пароль' } }),
  )
  await loginButton.click()
  await expect(authAlert).toBeVisible()
  await expect(authAlert).toHaveText('Неверная почта или пароль', { exact: true })
  await expect(page.getByText('Этот email уже занят', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Неверный email или пароль', { exact: true })).toHaveCount(0)

  await page.unroute('**/api/auth/login')
  await page.route('**/api/auth/login', (route) => route.fulfill({ status: 500, body: '' }))
  await loginButton.click()
  await expect(authAlert).toBeVisible()
  await expect(authAlert).toHaveText('Не удалось выполнить действие. Попробуйте ещё раз.', { exact: true })
  await expect(page.getByText(/Ошибка запроса \(\d+\)/)).toHaveCount(0)

  await page.unroute('**/api/auth/login')
  await page.route('**/api/auth/login', (route) =>
    route.fulfill({ status: 500, json: { ошибка: 'Не удалось выполнить действие. Попробуйте ещё раз.' } }),
  )
  await loginButton.click()
  await expect(authAlert).toBeVisible()
  await expect(authAlert).toHaveText('Не удалось выполнить действие. Попробуйте ещё раз.', { exact: true })
  await expect(page.getByText('Внутренняя ошибка сервера', { exact: true })).toHaveCount(0)

  await page.unroute('**/api/auth/login')
  await page.route('**/api/auth/login', (route) => route.fulfill({ status: 200, body: 'не JSON' }))
  await loginButton.click()
  await expect(authAlert).toBeVisible()
  await expect(authAlert).toHaveText('Не удалось выполнить действие. Попробуйте ещё раз.', { exact: true })
  await expect(page.getByText('Сервер вернул неожиданный ответ', { exact: true })).toHaveCount(0)
  await expect(page.getByText('CSRF-токен недействителен', { exact: true })).toHaveCount(0)

  const csrfPage = await context.newPage()
  await csrfPage.goto('/new')
  await csrfPage.route('**/api/games', (route) =>
    route.fulfill({
      status: 403,
      json: { ошибка: 'Действие не удалось: обновите страницу и попробуйте снова.' },
    }),
  )
  await csrfPage.getByLabel('Название').fill(title)
  await clickAddressedCreateGame(csrfPage, title)
  const csrfAlert = csrfPage.getByRole('alert')
  await expect(csrfAlert).toBeVisible()
  await expect(csrfAlert).toHaveText('Действие не удалось: обновите страницу и попробуйте снова.', { exact: true })
  await expect(csrfPage.getByText('CSRF-токен недействителен', { exact: true })).toHaveCount(0)
  await csrfPage.unroute('**/api/games')
  await csrfPage.close()

  await page.unroute('**/api/auth/login')
  await loginButton.click()

  await expect(page.getByText(`Вы вошли как ${email}`)).toBeVisible()
  await expect(page.getByText('Анонимный доступ: игры привязаны к этому браузеру', { exact: true })).toHaveCount(0)
  await expectEmptyGamesHint(page, `В аккаунте ${email} пока нет игр.`)
  await expect(codes).toHaveCount(0)
  await expect(page.getByRole('button', { name: `Открыть игру ${title}` })).toHaveCount(0)

  const logoutButton = await expectLogoutButton(page, email)
  expect(await logoutButton.textContent()).not.toContain(password)
  expect(await logoutButton.textContent()).not.toContain(oldCodes[0])
  await logoutButton.click()

  await expect(page.getByText('Без регистрации: ваши игры доступны в этом браузере.', { exact: true })).toBeVisible()
  await expect(page.getByText('Анонимный доступ: игры привязаны к этому браузеру', { exact: true })).toHaveCount(0)
  const freshCodes = page.getByRole('region', { name: 'Код восстановления' })
  await expectRecoveryCopyButton(freshCodes)
  const freshCodeValues = (await freshCodes.locator('code').allInnerTexts()).map((value) => value.trim())
  expect(freshCodeValues[0]).toMatch(/^[0-9A-F]{32}$/)
  expect(freshCodeValues).not.toEqual(oldCodes)
  await expect(page.getByRole('button', { name: `Открыть игру ${title}` })).toHaveCount(0)

  await context.close()
})

test('clipboard failure stays local to each copy button', async ({ browser }) => {
  const context = await browser.newContext()
  await context.addInitScript(() => {
    window.__clipboardFail = true
    window.__copiedText = ''
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text) => {
          if (window.__clipboardFail) {
            throw new Error('отказ')
          }
          window.__copiedText = text
        },
        readText: async () => window.__copiedText,
      },
    })
  })
  const page = await context.newPage()
  const title = 'Игра с недоступным буфером'

  await page.goto('/new')
  await page.getByLabel('Название').fill(title)
  await clickAddressedCreateGame(page, title)
  await expect(page).toHaveURL(/\/game\//)
  const origin = await page.evaluate(() => window.location.origin)
  const gameToken = new URL(page.url()).pathname.split('/').pop()
  const gameUrl = `${origin}/game/${gameToken}`

  await page.goto('/my')
  const gamesHeading = page.getByRole('heading', { name: 'Игры', exact: true })
  await expect(gamesHeading).toBeVisible()

  const gameButton = page.getByRole('button', { name: `Открыть игру ${title}` })
  const gameCard = gameButton.locator('xpath=..')
  const copyLinkButton = gameCard.getByRole('button', {
    name: `Скопировать ссылку на игру ${title}`,
    exact: true,
  })
  const failureStatus = `Не удалось скопировать ссылку на игру: ${title}`
  const successStatus = `Ссылка на игру скопирована: ${title}`
  await copyLinkButton.click()
  await expect(gamesHeading).toBeVisible()
  await expect(gameButton).toBeVisible()
  await expect(gameCard.getByText(failureStatus, { exact: true })).toBeVisible()
  await expect(gameCard.getByText('Не удалось скопировать ссылку', { exact: true })).toHaveCount(0)

  const codesRegion = page.getByRole('region', { name: 'Код восстановления' })
  const copyCodeButton = await expectRecoveryCopyButton(codesRegion)
  const codeRow = copyCodeButton.locator('xpath=../..')
  const recoveryCode = String(await codeRow.locator('code').textContent()).trim()
  const codeFailureStatus = 'Не удалось скопировать код восстановления'
  const codeSuccessStatus = 'Код восстановления скопирован'
  await copyCodeButton.click()
  await expect(gamesHeading).toBeVisible()
  await expect(codeRow.getByText(codeFailureStatus, { exact: true })).toBeVisible()
  await expect(codeRow.getByText('Не удалось скопировать код', { exact: true })).toHaveCount(0)

  await page.evaluate(() => {
    window.__clipboardFail = false
  })
  await copyLinkButton.click()
  await expect(gameCard.getByText(failureStatus, { exact: true })).toHaveCount(0)
  await expect(gameCard.getByText('Скопировано', { exact: true })).toHaveCount(0)
  await expect(gameCard.getByText(successStatus, { exact: true })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(gameUrl)
  await expect(codeRow.getByText(codeFailureStatus, { exact: true })).toBeVisible()

  await copyCodeButton.click()
  await expect(codeRow.getByText(codeFailureStatus, { exact: true })).toHaveCount(0)
  await expect(codeRow.getByText('Скопировано', { exact: true })).toHaveCount(0)
  await expect(codeRow.getByText(codeSuccessStatus, { exact: true })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(recoveryCode)
  await expect(gameCard.getByText(successStatus, { exact: true })).toBeVisible()

  await context.close()
})

test('game copy links show local clipboard status', async ({ browser }) => {
  const context = await browser.newContext()
  await context.addInitScript(() => {
    window.__clipboardFail = true
    window.__copiedText = ''
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text) => {
          if (window.__clipboardFail) {
            throw new Error('отказ')
          }
          window.__copiedText = text
        },
        readText: async () => window.__copiedText,
      },
    })
  })
  const page = await context.newPage()
  const title = 'Игра с локальным статусом копирования'

  await page.goto('/new')
  await page.getByLabel('Название').fill(title)
  await clickAddressedCreateGame(page, title)
  await expect(page).toHaveURL(/\/game\//)

  await expect(page.getByText('Имя участника', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Имя участника')).toHaveAttribute('placeholder', 'Аня')
  const emptyAddParticipantLabel = `Добавить участника: введите имя в игре «${title}»`
  const emptyAddParticipantButton = page.getByRole('button', { name: emptyAddParticipantLabel, exact: true })
  await expect(emptyAddParticipantButton).toBeVisible()
  await expect(emptyAddParticipantButton).toBeDisabled()
  await expect(emptyAddParticipantButton).toHaveText(emptyAddParticipantLabel)
  await expect(emptyAddParticipantButton).not.toHaveAttribute('aria-label')
  await expect(page.getByRole('button', { name: 'Добавить участника: введите имя', exact: true })).toHaveCount(0)
  await expect(
    page.getByRole('button', {
      name: 'Добавить участника: введите имя в игре «эта игра»',
      exact: true,
    }),
  ).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Добавить', exact: true })).toHaveCount(0)
  await page.getByLabel('Имя участника').fill('Аня')
  await expect(page.getByRole('button', { name: 'Добавить участника: Аня', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Добавить', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Добавить участника: Аня', exact: true }).click()

  const gameHeading = page.getByRole('heading', { name: title, level: 1 })
  await expect(gameHeading).toBeVisible()

  const commonButton = page.getByRole('button', {
    name: `Скопировать общую ссылку на игру: в игре «${title}»`,
    exact: true,
  })
  const commonRow = commonButton.locator('xpath=..')
  const commonUrl = String(await commonButton.locator('xpath=following-sibling::span[1]').textContent()).trim()
  const commonFailureStatus = `Не удалось скопировать общую ссылку на игру: в игре «${title}»`
  const commonSuccessStatus = `Общая ссылка на игру скопирована: в игре «${title}»`
  await expect(commonButton).toBeVisible()
  await commonButton.click()
  await expect(gameHeading).toBeVisible()
  await expect(commonRow.getByText(commonFailureStatus, { exact: true })).toBeVisible()
  await expect(commonRow.getByText('Не удалось скопировать ссылку', { exact: true })).toHaveCount(0)

  await page.evaluate(() => {
    window.__clipboardFail = false
  })
  await commonButton.click()
  await expect(commonRow.getByText(commonFailureStatus, { exact: true })).toHaveCount(0)
  await expect(commonRow.getByText('Скопировано', { exact: true })).toHaveCount(0)
  await expect(commonRow.getByText(commonSuccessStatus, { exact: true })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(commonUrl)

  await page.evaluate(() => {
    window.__clipboardFail = true
  })

  const inviteButton = page.getByRole('button', {
    name: `Скопировать ссылку-приглашение для Аня — в игре «${title}»`,
    exact: true,
  })
  const inviteRow = inviteButton.locator('xpath=..')
  const inviteUrl = String(await inviteButton.locator('xpath=following-sibling::span[1]').textContent()).trim()
  const failureStatus = `Не удалось скопировать ссылку-приглашение: Аня — в игре «${title}»`
  const successStatus = `Ссылка-приглашение скопирована: Аня — в игре «${title}»`
  await expect(inviteButton).toBeVisible()
  await expect(inviteRow).toContainText('Аня')
  await inviteButton.click()
  await expect(gameHeading).toBeVisible()
  await expect(inviteRow.getByText(failureStatus, { exact: true })).toBeVisible()
  await expect(inviteRow.getByText('Не удалось скопировать ссылку', { exact: true })).toHaveCount(0)

  await page.evaluate(() => {
    window.__clipboardFail = false
  })
  await inviteButton.click()
  await expect(inviteRow.getByText(failureStatus, { exact: true })).toHaveCount(0)
  await expect(inviteRow.getByText('Скопировано', { exact: true })).toHaveCount(0)
  await expect(inviteRow.getByText(successStatus, { exact: true })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(inviteUrl)

  await context.close()
})

test('support form sends two requests in one session', async ({ page }) => {
  await page.goto('/support')
  await expect(page.getByText('Опишите ситуацию — если вы укажете почту, мы ответим на неё.')).toBeVisible()

  const email = page.getByLabel('Почта для ответа', { exact: true })
  const subject = page.getByLabel('Тема')
  const body = page.getByLabel('Сообщение')
  const confirmation = page.getByText('Обращение отправлено. Если вы указали почту, мы ответим на неё.', {
    exact: true,
  })

  await expect(page.getByText('Почта для ответа', { exact: true })).toBeVisible()
  await expect(page.getByText('Email для ответа', { exact: true })).toHaveCount(0)
  await expect(
    page.getByText('Обращение отправлено. Если вы указали email, мы ответим на него.', { exact: true }),
  ).toHaveCount(0)
  await expect(email).toHaveAttribute('placeholder', 'name@example.com')
  await expect(subject).toHaveAttribute('placeholder', 'Вопрос по игре')
  await expect(body).toHaveAttribute('placeholder', 'Не пришло приглашение, подскажите, что делать')
  const emptySubmit = await expectSupportSubmitButton(page, 'Отправить обращение: введите тему')
  await expect(emptySubmit).toBeDisabled()

  await subject.fill('Первый вопрос')
  await body.fill('Первое обращение')
  await page.route('**/api/support', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700))
    await route.continue()
  })
  const firstResponse = page.waitForResponse(
    (response) => response.url().includes('/api/support') && response.request().method() === 'POST',
  )
  const firstSubmit = await expectSupportSubmitButton(page, 'Отправить обращение: Первый вопрос')
  await firstSubmit.click()
  await expectSupportBusySubmit(page, 'Отправляем обращение: Первый вопрос')
  await expect(page.getByRole('button', { name: 'Отправляем…: Первый вопрос', exact: true })).toHaveCount(0)
  const first = await firstResponse
  await page.unroute('**/api/support')
  expect(first.status()).toBe(201)
  expect(JSON.parse(first.request().postData() ?? '{}')).toEqual({
    subject: 'Первый вопрос',
    body: 'Первое обращение',
  })
  await expect(confirmation).toBeVisible()
  const supportAgain = await expectSupportAgainButton(page, 'Написать ещё: Первый вопрос')
  await supportAgain.click()
  await expect(email).toHaveValue('')
  await expect(subject).toHaveValue('')
  await expect(body).toHaveValue('')
  await expect(confirmation).toHaveCount(0)

  await email.fill('user@example.test')
  await subject.fill('Второй вопрос')
  await body.fill('Второе обращение')
  const secondResponse = page.waitForResponse(
    (response) => response.url().includes('/api/support') && response.request().method() === 'POST',
  )
  const secondSubmit = await expectSupportSubmitButton(page, 'Отправить обращение: Второй вопрос')
  await secondSubmit.click()
  const second = await secondResponse
  expect(second.status()).toBe(201)
  expect(JSON.parse(second.request().postData() ?? '{}')).toEqual({
    email: 'user@example.test',
    subject: 'Второй вопрос',
    body: 'Второе обращение',
  })
  await expect(confirmation).toBeVisible()
  await expectSupportAgainButton(page, 'Написать ещё: Второй вопрос')
})

test('randomizer draws pairs and reports clipboard status', async ({ browser }) => {
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] })
  await context.addInitScript(() => {
    window.__clipboardFail = false
    const nativeWriteText = navigator.clipboard.writeText.bind(navigator.clipboard)
    Object.defineProperty(navigator.clipboard, 'writeText', {
      configurable: true,
      value: async (text) => {
        if (window.__clipboardFail) {
          throw new Error('отказ')
        }
        return nativeWriteText(text)
      },
    })
  })
  const page = await context.newPage()

  await page.goto('/')
  await expect(page.getByRole('button', { name: 'тайный санта.' })).toBeVisible()
  const quickDrawLink = page.getByRole('main').getByRole('link', { name: 'Быстрая жеребьёвка' })
  await expect(quickDrawLink).toBeVisible()
  await quickDrawLink.click()
  await expect(page).toHaveURL(/\/randomizer/)
  await expect(
    page
      .locator('label')
      .filter({ has: page.getByPlaceholder('Аня, Борис, Вика') })
      .locator('span')
      .getByText('Имена участников', { exact: true }),
  ).toBeVisible()
  await expect(page.getByLabel('Имена участников')).toHaveAttribute('placeholder', 'Аня, Борис, Вика')
  await expect(page.getByLabel('Имена участников')).not.toHaveAttribute('aria-label')
  const emptyDrawButton = await expectAddressedRandomizerDraw(
    page,
    'Провести жеребьёвку: введите имена через запятую или с новой строки',
  )
  await expect(emptyDrawButton).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Провести жеребьёвку: введите имена', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Проводим жеребьёвку: введите имена', exact: true })).toHaveCount(0)
  await page.getByPlaceholder('Аня, Борис, Вика').fill('Аня, Борис, Вика')
  const drawButton = await expectAddressedRandomizerDraw(page, 'Провести жеребьёвку: Аня, Борис, Вика')
  await expect(drawButton).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Перемешать', exact: false })).toHaveCount(0)
  await drawButton.click()

  const pairItems = page.locator('ol li')
  await expect(pairItems).toHaveCount(3)
  const pairTexts = (await pairItems.allTextContents()).map((text) => text.trim())
  const parsedPairs = pairTexts.map((text) => {
    const match = /^Дарит: (.+); Получает: (.+)$/.exec(text)
    if (!match) throw new Error(`Unexpected randomizer pair: ${text}`)
    return { from: match[1], to: match[2] }
  })
  expect(parsedPairs.map((pair) => pair.from).sort()).toEqual(['Аня', 'Борис', 'Вика'])
  expect(parsedPairs.map((pair) => pair.to).sort()).toEqual(['Аня', 'Борис', 'Вика'])
  await expect(page.getByText('Аня → Борис', { exact: false })).toHaveCount(0)
  await expect(pairItems.getByText(/→/)).toHaveCount(0)

  const pairCountLabel = `${pairTexts.length} пары`
  const successStatus = `Пары скопированы: ${pairCountLabel}`
  const failureStatus = `Не удалось скопировать пары: ${pairCountLabel}`
  const copyButton = page.getByRole('button', { name: `Скопировать пары: ${pairCountLabel}`, exact: true })
  await expect(copyButton).toBeVisible()
  await expect(copyButton).toHaveText(`Скопировать пары: ${pairCountLabel}`)
  await expect(page.getByRole('button', { name: 'Скопировать пары', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Скопировать', exact: true })).toHaveCount(0)
  await copyButton.click()
  await expect(page.getByText(successStatus, { exact: true })).toBeVisible()
  await expect(page.getByText('Пары скопированы', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Скопировано', { exact: true })).toHaveCount(0)
  const clipboardText = await page.evaluate(() => navigator.clipboard.readText())
  expect(clipboardText).toBe(pairTexts.join('\n'))
  expect(clipboardText).not.toContain('→')

  await page.evaluate(() => {
    window.__clipboardFail = true
  })
  await copyButton.click()
  const failureStatusElement = page.getByText(failureStatus, { exact: true })
  await expect(failureStatusElement).toBeVisible()
  await expect(failureStatusElement).toHaveClass(/text-rose-300/)
  await expect(page.getByText('Не удалось скопировать пары', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Не удалось скопировать результат', { exact: false })).toHaveCount(0)
  await expect(pairItems).toHaveCount(3)
  expect((await pairItems.allTextContents()).map((text) => text.trim())).toEqual(pairTexts)

  await context.close()
})

test('tenant warning stays on game route and clears in the cabinet', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()

  await page.goto('/new')
  await page.getByLabel('Название').fill('Игра с предупреждением')
  await clickAddressedCreateGame(page, 'Игра с предупреждением')
  await expect(page).toHaveURL(/\/game\//)

  await page.route('**/api/tenants/current', (route) => route.abort())
  await page.reload()

  const warning = page.getByText('Не удалось проверить адрес игры. Данные на странице могут быть неактуальны.')
  await expect(warning).toBeVisible()
  await expect(page).toHaveURL(/\/game\//)

  const desktopNavigation = page.getByRole('navigation', { name: 'Навигация' })
  await expect(desktopNavigation).not.toHaveAttribute('aria-label')
  await expect(desktopNavigation.getByText('Навигация', { exact: true })).toBeVisible()
  await desktopNavigation.getByRole('button', { name: 'Мои игры' }).click()
  await expect(page).toHaveURL(/\/my$/)
  await expect(warning).toHaveCount(0)

  await context.close()
})

test('organizer creates a choice question through the game form', async ({ browser }) => {
  const organizerContext = await browser.newContext()
  const organizer = await organizerContext.newPage()

  await organizer.goto('/new')
  await organizer.getByLabel('Название').fill('Игра с вариантами вопроса')
  await clickAddressedCreateGame(organizer, 'Игра с вариантами вопроса')
  await expect(organizer).toHaveURL(/\/game\//)
  await expectEmptyQuestionsHint(organizer, 'В игре «Игра с вариантами вопроса» пока нет вопросов.')

  await expect(organizer.getByText('Название вопроса', { exact: true })).toBeVisible()
  await expect(organizer.getByText('Подсказка', { exact: true })).toBeVisible()
  await expect(organizer.getByText('Тип вопроса', { exact: true })).toBeVisible()
  await expect(organizer.getByLabel('Название вопроса')).toHaveAttribute('placeholder', 'Любимый цвет')
  await expect(organizer.getByLabel('Подсказка')).toHaveAttribute('placeholder', 'Например, синий')
  await expect(organizer.getByLabel('Название вопроса')).not.toHaveAttribute('aria-label')
  await expect(organizer.getByLabel('Подсказка')).not.toHaveAttribute('aria-label')
  await expect(organizer.getByLabel('Тип вопроса')).not.toHaveAttribute('aria-label')
  const emptyAddQuestionLabel = 'Добавить вопрос: введите название в игре «Игра с вариантами вопроса»'
  const emptyAddQuestionButton = organizer.getByRole('button', { name: emptyAddQuestionLabel, exact: true })
  await expect(emptyAddQuestionButton).toBeVisible()
  await expect(emptyAddQuestionButton).toBeDisabled()
  await expect(emptyAddQuestionButton).toHaveText(emptyAddQuestionLabel)
  await expect(emptyAddQuestionButton).not.toHaveAttribute('aria-label')
  await expect(organizer.getByRole('button', { name: 'Добавить вопрос: введите название', exact: true })).toHaveCount(0)
  await expect(
    organizer.getByRole('button', {
      name: 'Добавить вопрос: введите название в игре «эта игра»',
      exact: true,
    }),
  ).toHaveCount(0)
  await expect(organizer.getByRole('button', { name: 'Добавить вопрос', exact: true })).toHaveCount(0)
  await organizer.getByLabel('Название вопроса').fill('Любимый цвет')
  await expect(organizer.getByRole('button', { name: 'Добавить вопрос: Любимый цвет', exact: true })).toBeVisible()
  await organizer.getByLabel('Подсказка').fill('Например, синий')
  await expect(organizer.getByLabel('Тип вопроса').locator('option[value="single"]')).toHaveText('Один вариант', {
    exact: true,
  })
  await expect(organizer.getByLabel('Тип вопроса').locator('option[value="multi"]')).toHaveText('Несколько вариантов', {
    exact: true,
  })
  await expect(organizer.getByLabel('Тип вопроса').getByText('Один выбор', { exact: true })).toHaveCount(0)
  await expect(organizer.getByLabel('Тип вопроса').getByText('Несколько', { exact: true })).toHaveCount(0)
  await organizer.getByLabel('Тип вопроса').selectOption('single')
  await expect(organizer.getByText('Варианты через запятую', { exact: true })).toBeVisible()
  await expect(organizer.getByLabel('Варианты через запятую')).toHaveAttribute('placeholder', 'Синий, Зелёный, Красный')
  await expect(organizer.getByLabel('Варианты через запятую')).not.toHaveAttribute('aria-label')
  await organizer.getByLabel('Варианты через запятую').fill('Синий, Зелёный, Красный')
  await organizer.getByLabel('Обязательно').check()
  await organizer.getByRole('button', { name: 'Добавить вопрос: Любимый цвет', exact: true }).click()
  await expect(organizer.getByText('Любимый цвет · Один вариант', { exact: true })).toBeVisible()
  await expect(
    organizer.getByText('В игре «Игра с вариантами вопроса» пока нет вопросов.', { exact: true }),
  ).toHaveCount(0)
  await organizer.getByLabel('Название вопроса').fill('Любимые цвета')
  await organizer.getByLabel('Подсказка').fill('Например, синий и зелёный')
  await organizer.getByLabel('Тип вопроса').selectOption('multi')
  await organizer.getByLabel('Варианты через запятую').fill('Синий, Зелёный, Красный')
  await organizer.getByLabel('Обязательно').check()
  await organizer.getByRole('button', { name: 'Добавить вопрос: Любимые цвета', exact: true }).click()
  await expect(organizer.getByText('Любимые цвета · Несколько вариантов', { exact: true })).toBeVisible()
  await expect(organizer.getByRole('listitem').getByText('Один выбор', { exact: true })).toHaveCount(0)
  await expect(organizer.getByRole('listitem').getByText('Несколько', { exact: true })).toHaveCount(0)

  const questionsCard = organizer.getByRole('heading', { name: 'Вопросы анкеты', exact: true }).locator('xpath=..')
  const questionRows = questionsCard.locator('ul > li')
  const firstQuestionUp = questionsCard.getByRole('button', {
    name: 'Переместить вопрос выше: Любимый цвет',
    exact: true,
  })
  const firstQuestionDown = questionsCard.getByRole('button', {
    name: 'Переместить вопрос ниже: Любимый цвет',
    exact: true,
  })
  const secondQuestionUp = questionsCard.getByRole('button', {
    name: 'Переместить вопрос выше: Любимые цвета',
    exact: true,
  })
  const secondQuestionDown = questionsCard.getByRole('button', {
    name: 'Переместить вопрос ниже: Любимые цвета',
    exact: true,
  })
  await expect(questionRows).toHaveCount(2)
  await expect(questionRows.nth(0)).toContainText('Любимый цвет · Один вариант')
  await expect(questionRows.nth(1)).toContainText('Любимые цвета · Несколько вариантов')
  for (const button of [firstQuestionUp, firstQuestionDown, secondQuestionUp, secondQuestionDown]) {
    await expect(button).toBeVisible()
    await expect(button).not.toHaveAttribute('aria-label')
    await expect(button).toHaveClass(/text-xs underline opacity-70 transition hover:opacity-100 disabled:opacity-50/)
  }
  await expect(questionsCard.getByRole('button', { name: 'Переместить вопрос выше', exact: true })).toHaveCount(0)
  await expect(questionsCard.getByRole('button', { name: 'Переместить вопрос ниже', exact: true })).toHaveCount(0)
  await expect(firstQuestionUp).toBeDisabled()
  await expect(firstQuestionDown).toBeEnabled()
  await expect(secondQuestionUp).toBeEnabled()
  await expect(secondQuestionDown).toBeDisabled()

  await secondQuestionUp.click()
  await expect(questionRows.nth(0)).toContainText('Любимые цвета · Несколько вариантов')
  await expect(questionRows.nth(1)).toContainText('Любимый цвет · Один вариант')
  await organizer.reload()
  await expect(questionRows.nth(0)).toContainText('Любимые цвета · Несколько вариантов')
  await expect(questionRows.nth(1)).toContainText('Любимый цвет · Один вариант')
  const restoredQuestionDown = questionsCard.getByRole('button', {
    name: 'Переместить вопрос ниже: Любимые цвета',
    exact: true,
  })
  await expect(restoredQuestionDown).toBeEnabled()
  await restoredQuestionDown.click()
  await expect(questionRows.nth(0)).toContainText('Любимый цвет · Один вариант')
  await expect(questionRows.nth(1)).toContainText('Любимые цвета · Несколько вариантов')

  const commonButton = organizer.getByRole('button', {
    name: 'Скопировать общую ссылку на игру: в игре «Игра с вариантами вопроса»',
    exact: true,
  })
  await expect(commonButton).toBeVisible()
  await expect(commonButton).toHaveText('Скопировать общую ссылку на игру: в игре «Игра с вариантами вопроса»')
  await expect(organizer.getByRole('button', { name: 'Скопировать общую ссылку на игру', exact: true })).toHaveCount(0)
  await expect(commonButton).not.toHaveAttribute('aria-label')
  const commonUrl = String(await commonButton.locator('xpath=..').locator('span').textContent()).trim()
  const commonPath = commonUrl.startsWith('http') ? new URL(commonUrl).pathname : commonUrl

  const joinerContext = await browser.newContext()
  const joiner = await joinerContext.newPage()
  await joiner.goto(commonPath)
  await joiner.getByLabel('Ваше имя').fill('Маша')
  await joiner.getByRole('button', { name: 'Присоединиться к игре: Маша', exact: true }).click()
  await expect(joiner).toHaveURL(/\/join\//)
  const questionnaireBlocks = joiner.locator('form[data-testid="questionnaire-form"] > div')
  await expect(questionnaireBlocks).toHaveCount(2)
  await expect(questionnaireBlocks.nth(0)).toContainText('Любимый цвет (обязательно)')
  await expect(questionnaireBlocks.nth(1)).toContainText('Любимые цвета (обязательно)')
  await expect(joiner.getByText('Например, синий', { exact: true })).toHaveCount(1)
  await expect(joiner.getByText('Синий, Зелёный, Красный')).toHaveCount(0)
  await expect(joiner.getByText('Выберите вариант: Любимый цвет (обязательно).', { exact: true })).toBeVisible()
  await expect(joiner.getByText('Выберите вариант: Любимые цвета (обязательно).', { exact: true })).toBeVisible()
  await expect(joiner.getByText('Выберите подходящий вариант', { exact: true })).toHaveCount(0)
  const multiGroup = joiner.getByRole('group', { name: 'Любимые цвета (обязательно)' })
  await expect(multiGroup).toBeVisible()
  await expect(multiGroup).not.toHaveAttribute('aria-label')
  await expect(multiGroup.locator('legend')).toHaveText('Любимые цвета (обязательно)')
  await expect(multiGroup.locator('legend')).toBeVisible()
  for (const option of ['Синий', 'Зелёный', 'Красный']) {
    const checkbox = joiner.getByRole('checkbox', { name: option })
    await expect(checkbox).not.toHaveAttribute('aria-label')
    await expect(checkbox.locator('..')).toHaveText(option)
  }
  await expect(joiner.getByRole('combobox', { name: 'Любимый цвет (обязательно)' }).locator('option')).toHaveText([
    'Не выбрано',
    'Синий',
    'Зелёный',
    'Красный',
  ])

  const formLabelPairs = await joiner.locator('form label[for]').evaluateAll((labels) =>
    labels.map((label) => {
      const htmlFor = label.getAttribute('for')
      return { htmlFor, targetId: htmlFor ? (document.getElementById(htmlFor)?.id ?? null) : null }
    }),
  )
  expect(formLabelPairs.length).toBeGreaterThan(0)
  for (const pair of formLabelPairs) expect(pair.targetId).toBe(pair.htmlFor)

  await clickAddressedSaveAnswers(joiner, 'Сохранить ответы: Вопросы в игре «Игра с вариантами вопроса»')
  const questionnaireSelect = joiner.getByRole('combobox', { name: 'Любимый цвет (обязательно)' })
  await expect(questionnaireSelect).toBeVisible()
  await expect(questionnaireSelect).not.toHaveAttribute('aria-label')
  await expect(questionnaireSelect).toHaveAttribute('aria-invalid', 'true')
  const selectErrorId = await questionnaireSelect.getAttribute('aria-describedby')
  expect(selectErrorId).toBeTruthy()
  const selectError = joiner.locator(`[id="${selectErrorId}"]`)
  await expect(selectError).toHaveAttribute('role', 'alert')
  await expect(selectError).toBeVisible()
  await expect(selectError).toHaveText('Ответьте на обязательный вопрос: Любимый цвет (обязательно)')

  await expect(multiGroup).toHaveAttribute('aria-invalid', 'true')
  const multiErrorId = await multiGroup.getAttribute('aria-describedby')
  expect(multiErrorId).toBeTruthy()
  const multiError = joiner.locator(`[id="${multiErrorId}"]`)
  await expect(multiError).toHaveAttribute('role', 'alert')
  await expect(multiError).toBeVisible()
  await expect(multiError).toHaveText('Ответьте на обязательный вопрос: Любимые цвета (обязательно)')
  await expect(joiner.getByText('Ответьте на обязательный вопрос', { exact: true })).toHaveCount(0)

  await questionnaireSelect.selectOption('Зелёный')
  await joiner.getByRole('checkbox', { name: 'Синий' }).check()
  await joiner.getByRole('checkbox', { name: 'Красный' }).check()
  await clickAddressedSaveAnswers(joiner, 'Сохранить ответы: Вопросы в игре «Игра с вариантами вопроса»')
  await expect(questionnaireSelect).toHaveValue('Зелёный')
  await expect(joiner.getByRole('checkbox', { name: 'Синий' })).toBeChecked()
  await expect(joiner.getByRole('checkbox', { name: 'Красный' })).toBeChecked()
  await joiner.reload()
  await expect(questionnaireSelect).toHaveValue('Зелёный')
  await expect(questionnaireSelect).not.toHaveAttribute('aria-describedby')
  await expect(multiGroup).not.toHaveAttribute('aria-describedby')
  await expect(joiner.getByRole('checkbox', { name: 'Синий' })).toBeChecked()
  await expect(joiner.getByRole('checkbox', { name: 'Красный' })).toBeChecked()
  await expect(joiner.getByRole('checkbox', { name: 'Зелёный' })).not.toBeChecked()

  const secondJoinerContext = await browser.newContext()
  const secondJoiner = await secondJoinerContext.newPage()
  await secondJoiner.goto(commonPath)
  await secondJoiner.getByLabel('Ваше имя').fill('Саша')
  await secondJoiner.getByRole('button', { name: 'Присоединиться к игре: Саша', exact: true }).click()
  await expect(secondJoiner).toHaveURL(/\/join\//)
  await secondJoiner.getByLabel('Любимый цвет (обязательно)').selectOption('Синий')
  await secondJoiner.getByRole('checkbox', { name: 'Зелёный' }).check()
  await clickAddressedSaveAnswers(secondJoiner, 'Сохранить ответы: Вопросы в игре «Игра с вариантами вопроса»')

  await organizer.reload()
  await expect(organizer.getByText('Маша — 2 ответа')).toBeVisible()
  await expect(organizer.getByText('Саша — 2 ответа')).toBeVisible()
  const questionnaireForms = organizer.locator('form[data-testid="questionnaire-form"]')
  await expect(questionnaireForms).toHaveCount(2)
  const questionnaireIds = await questionnaireForms.evaluateAll((forms) =>
    forms.flatMap((form) => [...form.querySelectorAll('[id]')].map((element) => element.id)),
  )
  expect(questionnaireIds.length).toBeGreaterThan(0)
  expect(new Set(questionnaireIds).size).toBe(questionnaireIds.length)

  const multiQuestionRow = organizer.getByRole('listitem').filter({ hasText: 'Любимые цвета · Несколько вариантов' })
  const deleteMultiQuestion = multiQuestionRow.getByRole('button', {
    name: 'Удалить вопрос: Любимые цвета',
    exact: true,
  })
  await expect(deleteMultiQuestion).toBeVisible()
  await expect(multiQuestionRow.getByRole('button', { name: 'Удалить', exact: true })).toHaveCount(0)
  await deleteMultiQuestion.click()
  await expect(multiQuestionRow).toHaveCount(0)
  const thirdJoinerContext = await browser.newContext()
  const thirdJoiner = await thirdJoinerContext.newPage()
  await thirdJoiner.goto(commonPath)
  await thirdJoiner.getByLabel('Ваше имя').fill('Оля')
  await thirdJoiner.getByRole('button', { name: 'Присоединиться к игре: Оля', exact: true }).click()
  await expect(thirdJoiner).toHaveURL(/\/join\//)
  await thirdJoiner.getByLabel('Любимый цвет (обязательно)').selectOption('Красный')
  await clickAddressedSaveAnswers(thirdJoiner, 'Сохранить ответы: Вопросы в игре «Игра с вариантами вопроса»')

  await organizer.reload()
  await expect(organizer.getByText('Оля — 1 ответ')).toBeVisible()

  const blankTitleHelperContext = await browser.newContext()
  const blankTitleHelperPage = await blankTitleHelperContext.newPage()
  await blankTitleHelperPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, title: '   ' } })
  })
  await blankTitleHelperPage.route('**/api/games/*/questions', async (route) => {
    await route.fulfill({
      json: [
        {
          номер: 801,
          название: '   ',
          тип: 'single',
          варианты: ['Синий', 'Зелёный', 'Красный'],
          обязательно: true,
          подсказка: '',
          порядок: 0,
        },
        {
          номер: 802,
          название: '   ',
          тип: 'multi',
          варианты: ['Синий', 'Зелёный', 'Красный'],
          обязательно: true,
          подсказка: '',
          порядок: 1,
        },
      ],
    })
  })
  await blankTitleHelperPage.route('**/api/invites/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, игра: { ...payload.игра, название: '   ' } } })
  })
  await blankTitleHelperPage.goto(commonPath)
  await blankTitleHelperPage.getByLabel('Ваше имя').fill('Без заголовков')
  await blankTitleHelperPage.getByRole('button', { name: 'Присоединиться к игре: Без заголовков', exact: true }).click()
  await expect(blankTitleHelperPage).toHaveURL(/\/join\//)
  await expect(
    blankTitleHelperPage.getByText('Выберите вариант: Вопрос в этой игре без названия (обязательно).', {
      exact: true,
    }),
  ).toHaveCount(2)
  await expect(blankTitleHelperPage.getByText('Выберите подходящий вариант', { exact: true })).toHaveCount(0)
  await expect(
    blankTitleHelperPage.getByText('Выберите вариант: Любимый цвет (обязательно).', { exact: true }),
  ).toHaveCount(0)
  await expect(
    blankTitleHelperPage.getByText('Выберите вариант: Любимые цвета (обязательно).', { exact: true }),
  ).toHaveCount(0)
  await blankTitleHelperContext.close()

  const optionlessContext = await browser.newContext()
  const optionlessPage = await optionlessContext.newPage()
  await optionlessPage.route('**/api/games/*/questions', async (route) => {
    await route.fulfill({
      json: [
        {
          номер: 901,
          название: 'Любимые цвета',
          тип: 'multi',
          варианты: [],
          обязательно: true,
          подсказка: '',
          порядок: 0,
        },
      ],
    })
  })
  await optionlessPage.goto(commonPath)
  await optionlessPage.getByLabel('Ваше имя').fill('Без вариантов')
  await optionlessPage.getByRole('button', { name: 'Присоединиться к игре: Без вариантов', exact: true }).click()
  await expect(optionlessPage).toHaveURL(/\/join\//)
  const optionlessGroup = optionlessPage.getByRole('group', { name: 'Любимые цвета (обязательно)' })
  await expect(optionlessGroup).toBeVisible()
  await expect(optionlessGroup.locator('legend')).toHaveText('Любимые цвета (обязательно)')
  await expect(
    optionlessPage.getByText('Варианты не заданы: Любимые цвета (обязательно).', { exact: true }),
  ).toBeVisible()
  await expect(optionlessPage.getByText('Варианты не заданы', { exact: true })).toHaveCount(0)
  await optionlessContext.close()

  const blankOptionlessContext = await browser.newContext()
  const blankOptionlessPage = await blankOptionlessContext.newPage()
  await blankOptionlessPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, title: '   ' } })
  })
  await blankOptionlessPage.route('**/api/games/*/questions', async (route) => {
    await route.fulfill({
      json: [
        {
          номер: 901,
          название: '   ',
          тип: 'multi',
          варианты: [],
          обязательно: true,
          подсказка: '',
          порядок: 0,
        },
      ],
    })
  })
  await blankOptionlessPage.route('**/api/invites/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, игра: { ...payload.игра, название: '   ' } } })
  })
  await blankOptionlessPage.goto(commonPath)
  await blankOptionlessPage.getByLabel('Ваше имя').fill('Без названия')
  await blankOptionlessPage.getByRole('button', { name: 'Присоединиться к игре: Без названия', exact: true }).click()
  await expect(blankOptionlessPage).toHaveURL(/\/join\//)
  const blankOptionlessGroup = blankOptionlessPage.getByRole('group', {
    name: 'Вопрос в этой игре без названия (обязательно)',
  })
  await expect(blankOptionlessGroup).toBeVisible()
  await expect(blankOptionlessGroup.locator('legend')).toHaveText('Вопрос в этой игре без названия (обязательно)')
  await expect(
    blankOptionlessPage.getByText('Варианты не заданы: Вопрос в этой игре без названия (обязательно).', {
      exact: true,
    }),
  ).toBeVisible()
  await expect(blankOptionlessPage.getByText('Варианты не заданы', { exact: true })).toHaveCount(0)
  await expect(
    blankOptionlessPage.getByText('Варианты не заданы: Любимые цвета (обязательно).', { exact: true }),
  ).toHaveCount(0)
  await blankOptionlessContext.close()

  const emptyQuestionsContext = await browser.newContext()
  const emptyQuestionsPage = await emptyQuestionsContext.newPage()
  await emptyQuestionsPage.route('**/api/games/*/questions', async (route) => {
    await route.fulfill({ json: [] })
  })
  await emptyQuestionsPage.goto(commonPath)
  await emptyQuestionsPage.getByLabel('Ваше имя').fill('Пустая анкета')
  await emptyQuestionsPage.getByRole('button', { name: 'Присоединиться к игре: Пустая анкета', exact: true }).click()
  await expect(emptyQuestionsPage).toHaveURL(/\/join\//)
  await expect(
    emptyQuestionsPage.getByText('Организатор ещё не добавил вопросы в игре «Игра с вариантами вопроса».', {
      exact: true,
    }),
  ).toBeVisible()
  await expect(emptyQuestionsPage.getByText('Организатор ещё не добавил вопросы', { exact: true })).toHaveCount(0)
  await emptyQuestionsContext.close()

  const blankEmptyQuestionsContext = await browser.newContext()
  const blankEmptyQuestionsPage = await blankEmptyQuestionsContext.newPage()
  await blankEmptyQuestionsPage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, title: '   ' } })
  })
  await blankEmptyQuestionsPage.route('**/api/games/*/questions', async (route) => {
    await route.fulfill({ json: [] })
  })
  await blankEmptyQuestionsPage.route('**/api/invites/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, игра: { ...payload.игра, название: '   ' } } })
  })
  await blankEmptyQuestionsPage.goto(commonPath)
  await blankEmptyQuestionsPage.getByLabel('Ваше имя').fill('Пустая игра')
  await blankEmptyQuestionsPage.getByRole('button', { name: 'Присоединиться к игре: Пустая игра', exact: true }).click()
  await expect(blankEmptyQuestionsPage).toHaveURL(/\/join\//)
  await expect(
    blankEmptyQuestionsPage.getByText('Организатор ещё не добавил вопросы в этой игре.', { exact: true }),
  ).toBeVisible()
  await expect(blankEmptyQuestionsPage.getByText('Организатор ещё не добавил вопросы', { exact: true })).toHaveCount(0)
  await expect(
    blankEmptyQuestionsPage.getByText('Организатор ещё не добавил вопросы в игре «Игра с вариантами вопроса».', {
      exact: true,
    }),
  ).toHaveCount(0)
  await blankEmptyQuestionsContext.close()

  await organizerContext.close()
  await joinerContext.close()
  await secondJoinerContext.close()
  await thirdJoinerContext.close()
})

test('organizer edits questionnaire questions in place', async ({ browser }) => {
  const context = await browser.newContext()
  const organizer = await context.newPage()
  const gameTitle = 'Игра с редактированием вопросов'

  await organizer.goto('/new')
  await organizer.getByLabel('Название').fill(gameTitle)
  await clickAddressedCreateGame(organizer, gameTitle)
  await expect(organizer).toHaveURL(/\/game\//)

  await organizer.getByLabel('Название вопроса').fill('Цвет')
  await organizer.getByLabel('Подсказка').fill('Например, синий')
  await organizer.getByRole('button', { name: 'Добавить вопрос: Цвет', exact: true }).click()
  await organizer.getByLabel('Название вопроса').fill('Тема')
  await organizer.getByLabel('Подсказка').fill('Например, зима')
  await organizer.getByLabel('Тип вопроса').selectOption('single')
  await organizer.getByLabel('Варианты через запятую').fill('Зима, Лето')
  await organizer.getByLabel('Обязательно').check()
  await organizer.getByRole('button', { name: 'Добавить вопрос: Тема', exact: true }).click()

  const questionsCard = organizer.getByRole('heading', { name: 'Вопросы анкеты', exact: true }).locator('xpath=..')
  const questionRows = questionsCard.locator('ul > li')
  await expect(questionRows).toHaveCount(2)
  await expect(questionRows.nth(0)).toContainText('Цвет · Текст')
  await expect(questionRows.nth(1)).toContainText('Тема · Один вариант')

  const questionPatches = []
  organizer.on('request', (request) => {
    if (request.method() === 'PATCH' && request.url().includes('/questions/')) {
      questionPatches.push(JSON.parse(request.postData() ?? '{}'))
    }
  })

  const editColor = questionsCard.getByRole('button', { name: 'Редактировать вопрос: Цвет', exact: true })
  await expect(editColor).toBeVisible()
  await expect(editColor).not.toHaveAttribute('aria-label')
  await expect(questionsCard.getByRole('button', { name: 'Редактировать вопрос', exact: true })).toHaveCount(0)
  await editColor.click()
  await expect(organizer.getByLabel('Название вопроса')).toHaveValue('Цвет')
  await expect(organizer.getByLabel('Подсказка')).toHaveValue('Например, синий')
  await expect(organizer.getByLabel('Тип вопроса')).toHaveValue('text')
  await expect(organizer.getByLabel('Обязательно')).not.toBeChecked()
  const saveColor = questionsCard.getByRole('button', {
    name: 'Сохранить изменение вопроса: Цвет',
    exact: true,
  })
  await expect(saveColor).toBeVisible()
  await expect(saveColor).not.toHaveAttribute('aria-label')
  await expect(questionsCard.getByRole('button', { name: 'Добавить вопрос: Цвет', exact: true })).toHaveCount(0)
  await expect(questionsCard.getByRole('button', { name: 'Отмена', exact: true })).toBeVisible()

  await organizer.getByLabel('Название вопроса').fill('Не сохранять')
  await organizer.getByLabel('Тип вопроса').selectOption('multi')
  await questionsCard.getByRole('button', { name: 'Отмена', exact: true }).click()
  await expect(organizer.getByLabel('Название вопроса')).toHaveValue('')
  await expect(organizer.getByLabel('Тип вопроса')).toHaveValue('text')
  await expect(questionsCard.getByRole('button', { name: 'Отмена', exact: true })).toHaveCount(0)
  await expect(
    questionsCard.getByRole('button', {
      name: `Добавить вопрос: введите название в игре «${gameTitle}»`,
      exact: true,
    }),
  ).toBeVisible()
  await expect(questionRows.nth(0)).toContainText('Цвет · Текст')
  await expect(questionRows.nth(1)).toContainText('Тема · Один вариант')
  expect(questionPatches).toHaveLength(0)

  await editColor.click()
  await organizer.getByLabel('Название вопроса').fill('Любимый цвет')
  await organizer.getByLabel('Подсказка').fill('Например, синий и зелёный')
  await organizer.getByLabel('Тип вопроса').selectOption('single')
  await organizer.getByLabel('Варианты через запятую').fill('Синий, Зелёный')
  await organizer.getByLabel('Обязательно').check()
  await saveColor.click()
  await expect(questionRows.nth(0)).toContainText('Любимый цвет · Один вариант')
  await expect(questionRows.nth(1)).toContainText('Тема · Один вариант')
  await expect(questionsCard.getByRole('button', { name: 'Отмена', exact: true })).toHaveCount(0)
  await expect(organizer.getByLabel('Название вопроса')).toHaveValue('')
  expect(questionPatches).toHaveLength(1)
  expect(questionPatches[0]).toEqual({
    title: 'Любимый цвет',
    hint: 'Например, синий и зелёный',
    type: 'single',
    required: true,
    options: ['Синий', 'Зелёный'],
  })
  expect(questionPatches[0]).not.toHaveProperty('position')

  await questionsCard.getByRole('button', { name: 'Редактировать вопрос: Тема', exact: true }).click()
  await expect(organizer.getByLabel('Название вопроса')).toHaveValue('Тема')
  await expect(organizer.getByLabel('Подсказка')).toHaveValue('Например, зима')
  await expect(organizer.getByLabel('Тип вопроса')).toHaveValue('single')
  await expect(organizer.getByLabel('Варианты через запятую')).toHaveValue('Зима, Лето')
  await expect(organizer.getByLabel('Обязательно')).toBeChecked()
  await organizer.getByLabel('Название вопроса').fill('Любимое время года')
  await organizer.getByLabel('Подсказка').fill('Например, снег')
  await organizer.getByLabel('Тип вопроса').selectOption('multi')
  await organizer.getByLabel('Варианты через запятую').fill('Зима, Весна')
  await organizer.getByLabel('Обязательно').uncheck()
  await questionsCard.getByRole('button', { name: 'Сохранить изменение вопроса: Тема', exact: true }).click()
  await expect(questionRows.nth(0)).toContainText('Любимый цвет · Один вариант')
  await expect(questionRows.nth(1)).toContainText('Любимое время года · Несколько вариантов')
  expect(questionPatches).toHaveLength(2)
  expect(questionPatches[1]).toEqual({
    title: 'Любимое время года',
    hint: 'Например, снег',
    type: 'multi',
    required: false,
    options: ['Зима', 'Весна'],
  })
  expect(questionPatches[1]).not.toHaveProperty('position')

  await organizer.reload()
  await expect(questionRows.nth(0)).toContainText('Любимый цвет · Один вариант')
  await expect(questionRows.nth(1)).toContainText('Любимое время года · Несколько вариантов')
  await expect(
    questionsCard.getByRole('button', { name: 'Редактировать вопрос: Любимый цвет', exact: true }),
  ).toBeVisible()
  await expect(
    questionsCard.getByRole('button', { name: 'Редактировать вопрос: Любимое время года', exact: true }),
  ).toBeVisible()

  const blankTitlePage = await context.newPage()
  await blankTitlePage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({
      response,
      json: {
        ...payload,
        questions: payload.questions.map((question, index) =>
          index === 0 ? { ...question, название: '   ' } : question,
        ),
      },
    })
  })
  await blankTitlePage.goto(organizer.url())
  const blankQuestionsCard = blankTitlePage
    .getByRole('heading', { name: 'Вопросы анкеты', exact: true })
    .locator('xpath=..')
  const blankEdit = blankQuestionsCard.getByRole('button', {
    name: `Редактировать вопрос: Вопрос в игре «${gameTitle}» без названия`,
    exact: true,
  })
  await expect(blankEdit).toBeVisible()
  await blankEdit.click()
  await expect(
    blankQuestionsCard.getByRole('button', {
      name: `Сохранить изменение вопроса: Вопрос в игре «${gameTitle}» без названия`,
      exact: true,
    }),
  ).toBeVisible()
  await blankTitlePage.close()

  const commonButton = organizer.getByRole('button', {
    name: `Скопировать общую ссылку на игру: в игре «${gameTitle}»`,
    exact: true,
  })
  const commonUrl = String(await commonButton.locator('xpath=..').locator('span').textContent()).trim()
  const commonPath = commonUrl.startsWith('http') ? new URL(commonUrl).pathname : commonUrl

  const joinerContext = await browser.newContext()
  const joiner = await joinerContext.newPage()
  await joiner.goto(commonPath)
  await joiner.getByLabel('Ваше имя').fill('Маша')
  await joiner.getByRole('button', { name: 'Присоединиться к игре: Маша', exact: true }).click()
  await expect(joiner).toHaveURL(/\/join\//)
  const questionnaireBlocks = joiner.locator('form[data-testid="questionnaire-form"] > div')
  await expect(questionnaireBlocks).toHaveCount(2)
  await expect(questionnaireBlocks.nth(0)).toContainText('Любимый цвет (обязательно)')
  await expect(questionnaireBlocks.nth(1)).toContainText('Любимое время года')
  await expect(questionnaireBlocks.nth(1)).not.toContainText('Любимое время года (обязательно)')
  await expect(joiner.getByText('Например, синий и зелёный', { exact: true })).toBeVisible()
  await expect(joiner.getByText('Например, снег', { exact: true })).toBeVisible()
  await expect(joiner.getByRole('combobox', { name: 'Любимый цвет (обязательно)' }).locator('option')).toHaveText([
    'Не выбрано',
    'Синий',
    'Зелёный',
  ])
  const timeGroup = joiner.getByRole('group', { name: 'Любимое время года' })
  await expect(timeGroup).toBeVisible()
  await expect(timeGroup.getByRole('checkbox', { name: 'Зима' })).toBeVisible()
  await expect(timeGroup.getByRole('checkbox', { name: 'Весна' })).toBeVisible()
  await joiner.getByRole('combobox', { name: 'Любимый цвет (обязательно)' }).selectOption('Синий')
  await timeGroup.getByRole('checkbox', { name: 'Зима' }).check()
  await clickAddressedSaveAnswers(joiner, `Сохранить ответы: Вопросы в игре «${gameTitle}»`)
  await expect(joiner.getByRole('combobox', { name: 'Любимый цвет (обязательно)' })).toHaveValue('Синий')
  await expect(timeGroup.getByRole('checkbox', { name: 'Зима' })).toBeChecked()

  await joinerContext.close()
  await context.close()
})

test('reminder recipients show real email eligibility', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const gameTitle = 'Игра с почтовыми напоминаниями'

  await page.goto('/new')
  await page.getByLabel('Название').fill(gameTitle)
  await clickAddressedCreateGame(page, gameTitle)
  await expect(page).toHaveURL(/\/game\//)
  await page.getByLabel('Список имён через запятую').fill('Аня, Борис')
  await page.getByRole('button', { name: 'Добавить список: Аня, Борис', exact: true }).click()
  const origin = await page.evaluate(() => window.location.origin)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin })

  const remindersSection = page.getByRole('heading', { name: 'Массовые напоминания', exact: true }).locator('xpath=..')
  const recipientSelect = remindersSection.getByLabel('Получатели напоминания')
  const recipientOptions = recipientSelect.locator('option')
  await expect(recipientSelect).not.toHaveAttribute('aria-label')
  await expect(
    remindersSection.getByText(`Можно напомнить: 0. Без почты: 2 в игре «${gameTitle}».`, { exact: true }),
  ).toBeVisible()
  await expect(recipientOptions).toHaveText(['Аня — без почты', 'Борис — без почты'])
  const recipientValues = await recipientOptions.evaluateAll((options) => options.map((option) => option.value))
  expect(recipientValues.every((value) => /^\d+$/.test(value))).toBe(true)
  for (const option of await recipientOptions.all()) await expect(option).toBeEnabled()
  const copyEmailsLabel = `Скопировать почты выбранных получателей: в игре «${gameTitle}»`
  const copyEmails = await expectCopyReminderEmails(remindersSection, copyEmailsLabel, false)
  await recipientSelect.selectOption([{ label: 'Аня — без почты' }, { label: 'Борис — без почты' }])
  await expect(copyEmails).toBeDisabled()
  await recipientSelect.selectOption([])

  const participantsCard = page.getByRole('heading', { name: 'Участники', exact: true }).locator('xpath=..')
  const saveCardEmail = async (name, email) => {
    const cardButton = participantsCard.getByRole('button', { name: new RegExp(`${name} `) })
    const card = cardButton.locator('xpath=..')
    if (!(await card.locator('form').isVisible())) await cardButton.click()
    await card.getByLabel('Почта (необязательно)').fill(email)
    await card.getByRole('button', { name: `Сохранить карточку: ${name}`, exact: true }).click()
  }

  await saveCardEmail('Аня', 'ania@example.test')
  await expect(
    remindersSection.getByText(`Можно напомнить: 1. Без почты: 1 в игре «${gameTitle}».`, { exact: true }),
  ).toBeVisible()
  await expect(recipientOptions).toHaveText(['Аня — почта указана', 'Борис — без почты'])
  await recipientSelect.selectOption([{ label: 'Борис — без почты' }])
  await expect(copyEmails).toBeDisabled()
  await recipientSelect.selectOption([{ label: 'Аня — почта указана' }])
  await expect(copyEmails).toBeEnabled()
  await copyEmails.click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('ania@example.test')
  await expect(
    remindersSection
      .locator('p[role="status"][aria-live="polite"]')
      .filter({ hasText: `Почты получателей скопированы: в игре «${gameTitle}»` }),
  ).toBeVisible()
  await recipientSelect.selectOption([])

  await saveCardEmail('Борис', 'boris@example.test')
  await expect(
    remindersSection.getByText(`Можно напомнить: 2. Без почты: 0 в игре «${gameTitle}».`, { exact: true }),
  ).toBeVisible()
  await expect(recipientOptions).toHaveText(['Аня — почта указана', 'Борис — почта указана'])
  await recipientSelect.selectOption([{ label: 'Аня — почта указана' }, { label: 'Борис — почта указана' }])
  await expect(copyEmails).toBeEnabled()
  await copyEmails.click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('ania@example.test, boris@example.test')
  await recipientSelect.selectOption([{ label: 'Аня — почта указана' }])
  await copyEmails.click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('ania@example.test')
  await recipientSelect.selectOption([])

  const blankTitlePage = await context.newPage()
  await blankTitlePage.route('**/api/games/*', async (route) => {
    const response = await route.fetch()
    const payload = await response.json()
    await route.fulfill({ response, json: { ...payload, game: { ...payload.game, title: '   ' } } })
  })
  await blankTitlePage.goto(page.url())
  const blankRemindersSection = blankTitlePage
    .getByRole('heading', { name: 'Массовые напоминания', exact: true })
    .locator('xpath=..')
  await expect(
    blankRemindersSection.getByText('Можно напомнить: 2. Без почты: 0 в этой игре.', { exact: true }),
  ).toBeVisible()
  await expectCopyReminderEmails(blankRemindersSection, 'Скопировать почты выбранных получателей: в этой игре', false)
  await blankTitlePage.close()

  await context.close()
})

test('organizer filters real participants by participation status and name', async ({ browser }) => {
  const context = await browser.newContext()
  const organizer = await context.newPage()
  const gameTitle = 'Игра со статусами участников'
  const names = ['Аня', 'Борис']

  await organizer.goto('/new')
  await organizer.getByLabel('Название').fill(gameTitle)
  await clickAddressedCreateGame(organizer, gameTitle)
  await expect(organizer).toHaveURL(/\/game\//)
  await organizer.getByLabel('Список имён через запятую').fill(names.join(', '))
  await organizer.getByRole('button', { name: `Добавить список: ${names.join(', ')}`, exact: true }).click()

  const participantsCard = organizer.getByRole('heading', { name: 'Участники', exact: true }).locator('xpath=..')
  const participantSearch = participantsCard.getByLabel('Поиск участника')
  const participantStatus = participantsCard.getByLabel('Статус участника')
  const cardFor = (name) => participantsCard.getByRole('button', { name: new RegExp(`${name} `) })
  const aniaCard = cardFor('Аня')
  const borisCard = cardFor('Борис')
  const nameNoMatchHint = participantsCard.getByText(`В игре «${gameTitle}» нет участников с таким именем.`, {
    exact: true,
  })
  const statusNoMatchHint = participantsCard.getByText(`В игре «${gameTitle}» нет участников с таким статусом.`, {
    exact: true,
  })

  const aniaLink = organizer.getByRole('button', {
    name: `Скопировать ссылку-приглашение для Аня — в игре «${gameTitle}»`,
    exact: true,
  })
  const aniaUrl = (await aniaLink.locator('xpath=..').locator('span').nth(1).textContent()).trim()
  const aniaContext = await browser.newContext()
  const aniaPage = await aniaContext.newPage()
  await aniaPage.goto(aniaUrl)
  await clickAddressedCardSubmit(aniaPage, `Подтвердить участие: в игре «${gameTitle}»`)
  await expect(aniaPage.getByText('Вы в игре')).toBeVisible()
  await expect(aniaPage.getByRole('button', { name: 'Подарок отправлен: Аня', exact: true })).toHaveCount(0)
  await expect(aniaPage.getByRole('button', { name: 'Подарок получен: Аня', exact: true })).toHaveCount(0)
  await organizer.reload()

  await markGiftInCard(aniaCard, 'Аня', 'sent')

  await participantStatus.selectOption('filled')
  await expect(aniaCard).toHaveCount(1)
  await expect(borisCard).toHaveCount(0)
  await expect(aniaCard.getByText('Подарок отправлен', { exact: true })).toBeVisible()
  await expect(statusNoMatchHint).toHaveCount(0)

  await participantStatus.selectOption('waiting')
  await expect(aniaCard).toHaveCount(0)
  await expect(borisCard).toHaveCount(1)
  await expect(statusNoMatchHint).toHaveCount(0)

  await participantStatus.selectOption('all')
  await expect(aniaCard).toHaveCount(1)
  await expect(borisCard).toHaveCount(1)

  await participantSearch.fill('бор')
  await expect(aniaCard).toHaveCount(0)
  await expect(borisCard).toHaveCount(1)
  await participantStatus.selectOption('waiting')
  await expect(aniaCard).toHaveCount(0)
  await expect(borisCard).toHaveCount(1)

  await participantStatus.selectOption('filled')
  await expect(aniaCard).toHaveCount(0)
  await expect(borisCard).toHaveCount(0)
  await expect(nameNoMatchHint).toBeVisible()
  await expect(statusNoMatchHint).toHaveCount(0)

  await participantSearch.fill('')
  await participantStatus.selectOption('all')
  await expect(aniaCard).toHaveCount(1)
  await expect(borisCard).toHaveCount(1)
  await expect(nameNoMatchHint).toHaveCount(0)
  await expect(statusNoMatchHint).toHaveCount(0)

  await aniaContext.close()
  await context.close()
})

test('organizer participant cards show real gift status chips', async ({ browser }) => {
  const context = await browser.newContext()
  const organizer = await context.newPage()
  const gameTitle = 'Игра с отметками подарков'
  const names = ['Аня', 'Борис', 'Вика', 'Гриша']

  await organizer.goto('/new')
  await organizer.getByLabel('Название').fill(gameTitle)
  await clickAddressedCreateGame(organizer, gameTitle)
  await expect(organizer).toHaveURL(/\/game\//)
  await organizer.getByLabel('Список имён через запятую').fill(names.join(', '))
  await organizer.getByRole('button', { name: `Добавить список: ${names.join(', ')}`, exact: true }).click()

  const participantsCard = organizer.getByRole('heading', { name: 'Участники', exact: true }).locator('xpath=..')
  const cardFor = (name) => participantsCard.getByRole('button', { name: new RegExp(`${name} `) })
  const expectChips = async (name, sent, received) => {
    const card = cardFor(name)
    await expect(card).toHaveCount(1)
    const sentChip = card.getByText('Подарок отправлен', { exact: true })
    const receivedChip = card.getByText('Подарок получен', { exact: true })
    await expect(sentChip).toHaveCount(sent ? 1 : 0)
    await expect(receivedChip).toHaveCount(received ? 1 : 0)
    if (sent) {
      expect(await sentChip.evaluate((element) => element.tagName)).toBe('SPAN')
      await expect(sentChip).toHaveClass(/rounded-full/)
      await expect(card.getByRole('button', { name: 'Подарок отправлен', exact: true })).toHaveCount(0)
    }
    if (received) {
      expect(await receivedChip.evaluate((element) => element.tagName)).toBe('SPAN')
      await expect(receivedChip).toHaveClass(/rounded-full/)
      await expect(card.getByRole('button', { name: 'Подарок получен', exact: true })).toHaveCount(0)
    }
  }
  const markGift = async (name, kind) => {
    await markGiftInCard(cardFor(name), name, kind)
  }

  for (const name of names) await expectChips(name, false, false)

  await markGift('Борис', 'sent')
  await expectChips('Борис', true, false)
  await expectChips('Аня', false, false)
  await expectChips('Вика', false, false)
  await expectChips('Гриша', false, false)

  await markGift('Вика', 'received')
  await expectChips('Вика', false, true)
  await expectChips('Борис', true, false)
  await expectChips('Аня', false, false)
  await expectChips('Гриша', false, false)

  await markGift('Аня', 'sent')
  await markGift('Аня', 'received')
  await expectChips('Аня', true, true)
  await expectChips('Борис', true, false)
  await expectChips('Вика', false, true)
  await expectChips('Гриша', false, false)

  await organizer.reload()
  await expectChips('Аня', true, true)
  await expectChips('Борис', true, false)
  await expectChips('Вика', false, true)
  await expectChips('Гриша', false, false)

  await context.close()
})

test('organizer participant cards show compact questionnaire answer summaries', async ({ browser }) => {
  const context = await browser.newContext()
  const organizer = await context.newPage()
  const gameTitle = 'Игра с краткими анкетами'
  const names = ['Аня', 'Борис', 'Вика', 'Гриша']

  await organizer.goto('/new')
  await organizer.getByLabel('Название').fill(gameTitle)
  await clickAddressedCreateGame(organizer, gameTitle)
  await expect(organizer).toHaveURL(/\/game\//)
  await organizer.getByLabel('Список имён через запятую').fill(names.join(', '))
  await organizer.getByRole('button', { name: `Добавить список: ${names.join(', ')}`, exact: true }).click()

  const participantsCard = organizer.getByRole('heading', { name: 'Участники', exact: true }).locator('xpath=..')
  const cardFor = (name) => participantsCard.getByRole('button', { name: new RegExp(`${name} `) })
  const expectSummary = async (name, expected) => {
    const cardButton = cardFor(name)
    await expect(cardButton).toHaveCount(1)
    if (!expected) {
      await expect(cardButton.getByText(/^(Желания:|Адрес:)/)).toHaveCount(0)
      return
    }
    const summary = cardButton.getByText(expected, { exact: true })
    await expect(summary).toHaveCount(1)
    expect(await summary.evaluate((element) => element.tagName)).toBe('SPAN')
    expect(await summary.evaluate((element) => element.closest('button')?.type)).toBe('button')
    await expect(summary).toHaveClass(/truncate/)
    await expect(summary).not.toHaveAttribute('aria-label')
    await expect(summary.locator('button')).toHaveCount(0)
  }
  const setAnswers = async (name, wishlist, address) => {
    const cardButton = cardFor(name)
    const card = cardButton.locator('xpath=..')
    if (!(await card.locator('form').isVisible())) await cardButton.click()
    await card.getByLabel('Желания', { exact: true }).fill(wishlist)
    await card.getByLabel('Адрес', { exact: true }).fill(address)
    await card.getByRole('button', { name: `Сохранить карточку: ${name}`, exact: true }).click()
    if (await card.locator('form').isVisible()) await cardButton.click()
  }

  for (const name of names) await expectSummary(name, null)

  const longWishlist = 'Книжная полка ' + 'ы'.repeat(100)
  const longAddress = 'Улица ' + 'а'.repeat(100)
  await setAnswers('Аня', '  Книга  ', '')
  await setAnswers('Борис', '', '  Москва, ул. Лесная, 5  ')
  await setAnswers('Вика', 'Книга и чай', 'Москва, ул. Лесная, 5')
  await setAnswers('Гриша', longWishlist, longAddress)

  await expectSummary('Аня', 'Желания: Книга')
  await expectSummary('Борис', 'Адрес: Москва, ул. Лесная, 5')
  await expectSummary('Вика', 'Желания: Книга и чай · Адрес: Москва, ул. Лесная, 5')
  const clippedWishlist = `${longWishlist.slice(0, 80)}…`
  const clippedAddress = `${longAddress.slice(0, 80)}…`
  await expectSummary('Гриша', `Желания: ${clippedWishlist} · Адрес: ${clippedAddress}`)
  await expectParticipantGiftButtons(cardFor('Аня'), 'Аня')

  await organizer.reload()
  await expectSummary('Аня', 'Желания: Книга')
  await expectSummary('Борис', 'Адрес: Москва, ул. Лесная, 5')
  await expectSummary('Вика', 'Желания: Книга и чай · Адрес: Москва, ул. Лесная, 5')
  await expectSummary('Гриша', `Желания: ${clippedWishlist} · Адрес: ${clippedAddress}`)

  await context.close()
})

test('organizer sorts participants by readiness without losing filters or server order', async ({ browser }) => {
  const organizerContext = await browser.newContext()
  const organizer = await organizerContext.newPage()
  const gameTitle = 'Игра с сортировкой участников'
  const names = ['Аня', 'Борис', 'Вика', 'Гриша']

  await organizer.goto('/new')
  await organizer.getByLabel('Название').fill(gameTitle)
  await clickAddressedCreateGame(organizer, gameTitle)
  await expect(organizer).toHaveURL(/\/game\//)
  await organizer.getByLabel('Список имён через запятую').fill(names.join(', '))
  await organizer.getByRole('button', { name: `Добавить список: ${names.join(', ')}`, exact: true }).click()

  const participantsCard = organizer.getByRole('heading', { name: 'Участники', exact: true }).locator('xpath=..')
  const participantSort = participantsCard.getByLabel('Сортировка участников')
  const participantSearch = participantsCard.getByLabel('Поиск участника')
  const participantStatus = participantsCard.getByLabel('Статус участника')
  const cardOrder = () =>
    participantsCard
      .locator('button')
      .evaluateAll(
        (buttons, allowedNames) =>
          buttons
            .map((button) => button.querySelector('.font-semibold')?.textContent.trim())
            .filter((name) => allowedNames.includes(name)),
        names,
      )

  await expect(participantSort.locator('option')).toHaveText([
    'Как в списке',
    'Сначала ожидающие',
    'Сначала участвующие',
  ])
  await expect(participantSort).toHaveValue('list')
  expect(await cardOrder()).toEqual(names)

  for (const name of ['Борис', 'Гриша']) {
    const inviteLink = organizer.getByRole('button', {
      name: `Скопировать ссылку-приглашение для ${name} — в игре «${gameTitle}»`,
      exact: true,
    })
    const inviteUrl = (await inviteLink.locator('xpath=..').locator('span').nth(1).textContent()).trim()
    const joinerContext = await browser.newContext()
    const joiner = await joinerContext.newPage()
    await joiner.goto(inviteUrl)
    await clickAddressedCardSubmit(joiner, `Подтвердить участие: в игре «${gameTitle}»`)
    await expect(joiner.getByText('Вы в игре')).toBeVisible()
    await joinerContext.close()
  }

  await organizer.reload()
  await expect(participantsCard.getByRole('button', { name: /Аня.*ожидаем/ })).toBeVisible()
  await expect(participantsCard.getByRole('button', { name: /Борис.*участвует/ })).toBeVisible()
  await expect(participantsCard.getByRole('button', { name: /Вика.*ожидаем/ })).toBeVisible()
  await expect(participantsCard.getByRole('button', { name: /Гриша.*участвует/ })).toBeVisible()
  expect(await cardOrder()).toEqual(names)

  await participantSort.selectOption('waiting')
  expect(await cardOrder()).toEqual(['Аня', 'Вика', 'Борис', 'Гриша'])
  await participantSort.selectOption('filled')
  expect(await cardOrder()).toEqual(['Борис', 'Гриша', 'Аня', 'Вика'])

  await participantStatus.selectOption('waiting')
  expect(await cardOrder()).toEqual(['Аня', 'Вика'])
  await participantSearch.fill('вик')
  expect(await cardOrder()).toEqual(['Вика'])
  await participantSort.selectOption('list')
  expect(await cardOrder()).toEqual(['Вика'])
  await participantSearch.fill('')
  expect(await cardOrder()).toEqual(['Аня', 'Вика'])
  await participantStatus.selectOption('all')
  expect(await cardOrder()).toEqual(names)
  await expect(participantSort).toHaveValue('list')

  await organizerContext.close()
})

test('landing declines the theme count in Russian', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const apiThemeNames = ['Лунная библиотека', 'Медовый вечер', 'Янтарный лес']
  const apiThemes = themes.slice(0, apiThemeNames.length).map((theme, index) => ({
    ...theme,
    name: apiThemeNames[index],
  }))
  await page.route('**/api/themes', (route) => route.fulfill({ json: apiThemes }))
  await page.route('**/api/metrics', (route) =>
    route.fulfill({
      json: {
        stages: [
          { key: 'game_created', title: 'Создана игра', count: 3, conversion: 100 },
          { key: 'participant_invited', title: 'Приглашены участники', count: 1, conversion: 33 },
          { key: 'draw_completed', title: 'Проведена жеребьёвка', count: 1, conversion: 33 },
          { key: 'gift_sent', title: 'Отправлен подарок', count: 1, conversion: 33 },
          { key: 'organizer_return', title: 'Организатор вернулся', count: 2, conversion: 67 },
          { key: 'future_stage', title: 'Новый этап', count: 1, conversion: 20 },
          { key: 'titleless_stage', title: '', count: 1, conversion: 20 },
        ],
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    }),
  )
  await page.goto('/')
  await expect(page).toHaveTitle('Тайный Санта — бесплатная игра без регистрации')
  expect.poll(() => page.title()).not.toContain('Secret Santa')
  const metricsSection = page.locator('section').filter({ hasText: 'Как проходит игра' })
  for (const [title, count, caption] of [
    ['Игра создана', '3', '100 из 100 игр доходят до этого шага'],
    ['Участники добавлены', '1', '33 из 100 игр доходят до этого шага'],
    ['Пары распределены', '1', '33 из 100 игр доходят до этого шага'],
    ['Подарки отправлены', '1', '33 из 100 игр доходят до этого шага'],
    ['Организатор создал ещё одну игру', '2', '67 из 100 игр доходят до этого шага'],
  ]) {
    const stage = metricsSection.locator('div').filter({ hasText: title }).last()
    await expect(stage.locator('p').first()).toHaveText(count)
    await expect(stage.locator('p').nth(1)).toHaveText(title)
    await expect(stage.locator('p').last()).toHaveText(caption)
  }
  await expect(metricsSection.getByText('Новый этап', { exact: true })).toBeVisible()
  await expect(metricsSection.getByText('Новый этап игры пока не описан.', { exact: true })).toBeVisible()
  await expect(metricsSection.getByText('Ещё один шаг', { exact: true })).toHaveCount(0)
  await expect(metricsSection.getByText('future_stage', { exact: true })).toHaveCount(0)
  await expect(metricsSection.getByText('titleless_stage', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Воронка', { exact: false })).toHaveCount(0)
  await expect(page.getByText('% от созданных игр', { exact: false })).toHaveCount(0)
  for (const oldMetricTitle of ['Участники в сборе', 'Хочется ещё одну игру', 'Организатор вернулся']) {
    await expect(page.getByText(oldMetricTitle, { exact: false })).toHaveCount(0)
  }
  await expect(page.getByText(/позовите друзей или коллег/)).toBeVisible()
  await expect(page.getByText('Готовы удивить друзей или коллег?', { exact: true })).toBeVisible()
  await expect(page.getByText('Бесплатно · без регистрации и почты', { exact: true })).toBeVisible()
  await expect(page.getByText('Без регистрации и почты', { exact: true })).toBeVisible()
  await expect(page.getByText('Бесплатно · без регистрации и email', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Без регистрации и email', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Друзьям, коллегам и семье', { exact: true })).toBeVisible()
  await expect(
    page.getByText('Создайте игру, пригласите участников по ссылке и проведите жеребьёвку.', { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByText(
      `Настраивайте до ${MAX_QUESTIONS} вопросов, добавляйте до ${MAX_ORGANIZERS} организаторов и назначайте пары вручную.`,
      { exact: true },
    ),
  ).toBeVisible()
  await expect(page.getByText('Все возможности доступны сразу', { exact: false })).toHaveCount(0)
  for (const oldCtaText of ['за пару минут', 'пригласите близких', 'предвкушение подарков']) {
    await expect(page.getByText(oldCtaText, { exact: false })).toHaveCount(0)
  }
  await expect(page.getByText('Праздник начинается с маленькой тайны', { exact: false })).toHaveCount(0)
  await expect(page.getByText('свою команду', { exact: false })).toHaveCount(0)
  await expect(
    page.getByText('Придумайте название, бюджет и правила. Настройте анкету и выберите оформление.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByText('под настроение компании', { exact: false })).toHaveCount(0)
  await expect(
    page.getByText(
      'Пригласите участников по ссылке, задайте исключения и распределите пары. Каждый узнает, кому дарит подарок.',
      { exact: true },
    ),
  ).toBeVisible()
  for (const oldDrawWord of ['подопечный', 'подопечного']) {
    await expect(page.getByText(oldDrawWord, { exact: false })).toHaveCount(0)
  }
  await expect(
    page.getByText('Настраивайте анкету, управляйте парами, работайте в команде и храните историю', { exact: true }),
  ).toBeVisible()
  await expect(page.getByText(/Больше контроля|волшебство/)).toHaveCount(0)
  const desktopNavigation = page.getByRole('navigation', { name: 'Навигация' })
  await expect(desktopNavigation.getByRole('button', { name: 'Управление игрой' })).toBeVisible()
  await expect(page.getByText('Возможности', { exact: true })).toHaveCount(0)
  const featuresSection = page.locator('section#features')
  await expect(featuresSection.getByText('Управление игрой', { exact: true })).toBeVisible()
  await desktopNavigation.getByRole('button', { name: 'Управление игрой' }).click()
  await expect(page).toHaveURL(/#features$/)
  const ownSpaceCard = page.locator('article').filter({ hasText: 'Ссылка и оформление игры' })
  await expect(ownSpaceCard.getByRole('heading', { name: 'Ссылка и оформление игры', exact: true })).toBeVisible()
  await expect(page.getByText('Своё пространство', { exact: false })).toHaveCount(0)
  await expect(ownSpaceCard.getByText('Личная ссылка')).toBeVisible()
  await expect(ownSpaceCard.locator('p').last()).toHaveText('Ссылка на игру и выбор оформления.')
  await expect(page.getByText('которое чувствуется как ваше', { exact: false })).toHaveCount(0)
  expect(await ownSpaceCard.textContent()).not.toContain(new URL(page.url()).hostname)
  await expect(page.getByText('Участники по одному или списком')).toBeVisible()
  await expect(page.getByText('Безлимит участников', { exact: false })).toHaveCount(0)
  await expect(page.getByText(`До ${MAX_QUESTIONS} вопросов в анкете`)).toBeVisible()
  const questionnaireCard = page.locator('article').filter({ hasText: 'Свои вопросы в анкете' })
  await expect(questionnaireCard.getByRole('heading', { name: 'Свои вопросы в анкете', exact: true })).toBeVisible()
  await expect(questionnaireCard.getByText('Анкета получателя после открытия пары', { exact: true })).toBeVisible()
  await expect(page.getByText('после раскрытия', { exact: false })).toHaveCount(0)
  await expect(page.getByText('Ответы видны Санте', { exact: false })).toHaveCount(0)
  await expect(page.getByText('Анкета с характером', { exact: false })).toHaveCount(0)
  await expect(page.getByText(`До ${MAX_ORGANIZERS} организаторов`, { exact: true })).toBeVisible()
  await expect(
    page.getByText(`До ${MAX_QUESTIONS} своих вопросов: текст, число, да/нет и выбор вариантов.`),
  ).toBeVisible()
  await expect(
    page.getByText('До трёх человек управляют одной игрой и могут передать её другому организатору.'),
  ).toBeVisible()
  await expect(page.getByText('спокойно передают её дальше', { exact: false })).toHaveCount(0)
  await expect(page.getByText('До три человек', { exact: false })).toHaveCount(0)
  const organizersCard = page.locator('article').filter({ hasText: 'Команда организаторов' })
  await expect(organizersCard.getByText('До трёх организаторов и передача игры', { exact: true })).toBeVisible()
  await expect(page.getByText('Общая подготовка', { exact: false })).toHaveCount(0)
  const pairsCard = page.locator('article').filter({ hasText: 'Просмотр и назначение пар' })
  await expect(pairsCard.getByRole('heading', { name: 'Просмотр и назначение пар', exact: true })).toBeVisible()
  await expect(page.getByText('Полный контроль пар', { exact: false })).toHaveCount(0)
  await expect(
    pairsCard.getByText(
      'Смотрите пары до и после подтверждения, назначайте их вручную и проводите дополнительную жеребьёвку для новых участников.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(page.getByText('заполняйте оставшиеся', { exact: false })).toHaveCount(0)
  await expect(pairsCard.getByText('Просмотр и ручные пары', { exact: true })).toBeVisible()
  await expect(page.getByText('Изменения после сохранения', { exact: false })).toHaveCount(0)
  const historyCard = page.locator('article').filter({ hasText: 'История и напоминания' })
  await expect(historyCard.getByText('Фильтры и массовые напоминания', { exact: true })).toBeVisible()
  await expect(
    historyCard.getByText('Все события с фильтрами и массовые напоминания выбранным участникам.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByText('массовые сообщения', { exact: false })).toHaveCount(0)
  await expect(page.getByText('Ничего не упустить', { exact: false })).toHaveCount(0)
  const featureCard = page.locator('article').filter({ hasText: 'Все темы оформления' })
  await expect(featureCard.getByText('Режимы дня и ночи', { exact: true })).toBeVisible()
  await expect(page.getByText('Ночь и день', { exact: false })).toHaveCount(0)
  await expect(featureCard.locator('p').last()).toHaveText(`${apiThemeNames.join(', ')}`)
  await expect(page.getByText(/выбирайте под настроение/)).toHaveCount(0)
  const featureCardText = await featureCard.textContent()
  for (const name of apiThemeNames) expect(featureCardText).toContain(name)
  for (const name of themes.map((item) => item.name)) expect(featureCardText).not.toContain(name)
  for (const oldName of ['Альпы', 'Египет', 'пиксели', 'сакура']) expect(featureCardText).not.toContain(oldName)
  const themeSection = page
    .locator('section')
    .filter({ hasText: 'Оформление игры' })
    .filter({ hasText: 'Выберите оформление' })
  await expect(themeSection.getByText('Оформление игры', { exact: true })).toBeVisible()
  await expect(page.getByText('Выберите свой мир', { exact: false })).toHaveCount(0)
  await expect(themeSection.getByRole('heading', { name: 'Выберите оформление', exact: true })).toBeVisible()
  await expect(page.getByText('Атмосфера вашей игры', { exact: false })).toHaveCount(0)
  const themeButtons = themeSection
    .getByRole('button')
    .filter({ hasText: /Классика|Природа|История|Ретро|Весна|Космос|Неон|Лето/ })
  await expect(themeSection).toContainText(apiThemeNames[0])
  await page.unroute('**/api/themes')

  for (const [count, caption] of [
    [1, '1 оформление'],
    [2, '2 оформления'],
    [10, '10 оформлений'],
  ]) {
    await page.route('**/api/themes', (route) => route.fulfill({ json: themes.slice(0, count) }))
    await page.goto('/')
    await expect(themeSection.getByRole('heading', { name: 'Выберите оформление', exact: true })).toBeVisible()
    await expect(page.getByText('Атмосфера вашей игры', { exact: false })).toHaveCount(0)
    await expect(page.getByText(caption, { exact: true })).toBeVisible()
    await expect(themeSection.getByText(/бесплатно/)).toHaveCount(0)
    await expect(themeButtons).toHaveCount(count)
    await page.unroute('**/api/themes')
  }

  await page.route('**/api/themes', (route) => route.fulfill({ json: [] }))
  await page.goto('/')
  const emptyThemeSection = page
    .locator('section')
    .filter({ hasText: 'Оформление игры' })
    .filter({ hasText: 'Выберите оформление' })
  const emptyFeatureCard = page.locator('article').filter({ hasText: 'Все темы оформления' })
  await expect(emptyThemeSection.getByRole('heading', { name: 'Выберите оформление', exact: true })).toBeVisible()
  await expect(page.getByText('Атмосфера вашей игры', { exact: false })).toHaveCount(0)
  await expect(emptyThemeSection.getByText('Оформления пока не добавлены')).toBeVisible()
  await expect(emptyFeatureCard.getByText('Оформления пока не добавлены')).toBeVisible()
  await expect(emptyThemeSection.getByText(/бесплатно/)).toHaveCount(0)
  await expect(page.getByText(/выбирайте под настроение/)).toHaveCount(0)
  const emptyThemeSectionText = await emptyThemeSection.textContent()
  const emptyFeatureCardText = await emptyFeatureCard.textContent()
  for (const name of themes.map((item) => item.name)) {
    expect(emptyThemeSectionText).not.toContain(name)
    expect(emptyFeatureCardText).not.toContain(name)
  }
  expect(emptyFeatureCardText).not.toContain('выбирайте под настроение')
  await page.unroute('**/api/themes')

  const unavailableMessage = 'Оформления временно недоступны. Попробуйте зайти позже.'
  for (const failThemes of [
    { name: 'abort', route: (route) => route.abort() },
    {
      name: '500',
      route: (route) =>
        route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ ошибка: 'boom' }) }),
    },
  ]) {
    await page.route('**/api/themes', failThemes.route)
    await page.goto('/')
    const failedThemeSection = page
      .locator('section')
      .filter({ hasText: 'Оформление игры' })
      .filter({ hasText: 'Выберите оформление' })
    const failedFeatureCard = page.locator('article').filter({ hasText: 'Все темы оформления' })
    await expect(failedThemeSection.getByRole('heading', { name: 'Выберите оформление', exact: true })).toBeVisible()
    await expect(page.getByText('Атмосфера вашей игры', { exact: false })).toHaveCount(0)
    await expect(failedThemeSection.getByText(unavailableMessage)).toBeVisible()
    await expect(failedFeatureCard.getByText(unavailableMessage)).toBeVisible()
    await expect(failedThemeSection.getByText(/бесплатно/)).toHaveCount(0)
    await expect(page.getByText('Оформления пока не добавлены')).toHaveCount(0)
    await expect(page.getByText(/выбирайте под настроение/)).toHaveCount(0)
    const failedThemeSectionText = await failedThemeSection.textContent()
    const failedFeatureCardText = await failedFeatureCard.textContent()
    for (const name of themes.map((item) => item.name)) {
      expect(failedThemeSectionText).not.toContain(name)
      expect(failedFeatureCardText).not.toContain(name)
    }
    await page.unroute('**/api/themes', failThemes.route)
  }

  await context.close()
})

test('landing explains empty and failed game statistics', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const emptyMetrics = {
    stages: [
      { key: 'game_created', title: 'Создана игра', count: 0, conversion: 0 },
      { key: 'participant_invited', title: 'Приглашены участники', count: 0, conversion: 0 },
      { key: 'draw_completed', title: 'Проведена жеребьёвка', count: 0, conversion: 0 },
      { key: 'gift_sent', title: 'Отправлен подарок', count: 0, conversion: 0 },
      { key: 'organizer_return', title: 'Организатор вернулся', count: 0, conversion: 0 },
    ],
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
  const emptyMetricsRoute = (route) => route.fulfill({ json: emptyMetrics })
  await page.route('**/api/metrics', emptyMetricsRoute)
  await page.goto('/')
  const metricsSection = page.locator('section').filter({ hasText: 'Как проходит игра' })
  await expect(metricsSection.getByText('Статистика игр появится после первой игры.', { exact: true })).toBeVisible()
  await expect(page.getByText('Пока нет данных об играх', { exact: true })).toHaveCount(0)
  for (const stageTitle of [
    'Игра создана',
    'Участники добавлены',
    'Пары распределены',
    'Подарки отправлены',
    'Организатор создал ещё одну игру',
  ]) {
    await expect(page.getByText(stageTitle, { exact: true })).toHaveCount(0)
  }
  await expect(page.getByText('из 100 игр доходят до этого шага', { exact: false })).toHaveCount(0)

  await page.unroute('**/api/metrics', emptyMetricsRoute)
  const abortMetricsRoute = (route) => route.abort()
  await page.route('**/api/metrics', abortMetricsRoute)
  await page.reload()
  await expect(
    metricsSection.getByText('Статистика временно недоступна. Попробуйте зайти позже.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByText('Метрики пока недоступны', { exact: true })).toHaveCount(0)

  await page.unroute('**/api/metrics', abortMetricsRoute)
  await page.route('**/api/metrics', (route) => route.fulfill({ status: 500, json: {} }))
  await page.reload()
  await expect(
    metricsSection.getByText('Статистика временно недоступна. Попробуйте зайти позже.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByText('Метрики пока недоступны', { exact: true })).toHaveCount(0)
  await context.close()
})

test('mobile menu button has a visible name and toggles navigation', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await context.newPage()

  await page.goto('/')
  const menuButton = page.getByRole('button', { name: 'Меню', exact: true })
  await expect(menuButton).toBeVisible()
  await expect(menuButton).toHaveText('Меню')
  await expect(menuButton).not.toHaveAttribute('aria-label')
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
  await expect(menuButton).toHaveAttribute('aria-controls', 'mobile-menu')
  const mobileNavigation = page.getByRole('navigation', { name: 'Навигация' })
  await expect(mobileNavigation).toHaveCount(0)

  await menuButton.click()
  await expect(mobileNavigation).toBeVisible()
  await expect(mobileNavigation).not.toHaveAttribute('aria-label')
  await expect(mobileNavigation.getByText('Навигация', { exact: true })).toBeVisible()
  const closeButton = page.getByRole('button', { name: 'Закрыть', exact: true })
  await expect(closeButton).toBeVisible()
  await expect(closeButton).toHaveText('Закрыть')
  await expect(closeButton).not.toHaveAttribute('aria-label')
  await expect(closeButton).toHaveAttribute('aria-expanded', 'true')
  await expect(closeButton).toHaveAttribute('aria-controls', 'mobile-menu')

  await closeButton.click()
  await expect(mobileNavigation).toHaveCount(0)
  await context.close()
})

test('информационные страницы говорят о почте по-русски', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()

  await page.goto('/faq')
  await expect(page.getByText('Если вы добавили почту и пароль, войдите в кабинет.', { exact: false })).toBeVisible()
  await expect(
    page.getByText('Напоминания отправляются участникам, у которых указана почта.', { exact: false }),
  ).toBeVisible()
  await expect(page.getByText('Если вы добавили email и пароль, войдите в кабинет.', { exact: false })).toHaveCount(0)
  await expect(
    page.getByText('Напоминания отправляются участникам, у которых указан email.', { exact: false }),
  ).toHaveCount(0)

  await page.goto('/privacy')
  await expect(page.getByText('Почта используется для входа и напоминаний.', { exact: false })).toBeVisible()
  await expect(page.getByText('Email используется для входа и напоминаний.', { exact: false })).toHaveCount(0)
  await context.close()
})

test('приватность и плашка согласия говорят о технических данных по-русски', async ({ browser }) => {
  const context = await browser.newContext()
  const page = await context.newPage()

  await page.goto('/privacy')
  await expect(page.getByText('Сессия хранится в защищённом браузерном хранилище.', { exact: false })).toBeVisible()
  await expect(page.getByText('Согласие на технические данные', { exact: true })).toBeVisible()
  await expect(
    page.getByText('Сервис использует только технические данные для входа и сохранения сессии.', { exact: false }),
  ).toBeVisible()
  await expect(page.getByText('Сессия хранится в защищённой cookie.', { exact: false })).toHaveCount(0)
  await expect(page.getByText('Cookie-согласие', { exact: false })).toHaveCount(0)
  await expect(page.getByText('Сервис использует только технические cookie сессии.', { exact: false })).toHaveCount(0)

  await page.goto('/')
  await expect(
    page.getByText('Используем только технические данные для входа и сохранения сессии.', { exact: false }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Понятно', exact: true })).toBeVisible()
  await expect(
    page.getByText('Используем только технические cookie для входа и сохранения сессии.', { exact: false }),
  ).toHaveCount(0)
  await context.close()
})
