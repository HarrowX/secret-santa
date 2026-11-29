<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '../lib/api'
import { plural } from '../lib/plural.js'
import { domain } from '../config'
import { themes } from '../data/themes'
import { presets } from '../content/presets'
import { usePreferencesStore } from '../stores/preferences'
import ParticipantCard from '../components/ParticipantCard.vue'
import QuestionnaireForm from '../components/QuestionnaireForm.vue'
import NotificationsPanel from '../components/NotificationsPanel.vue'
import { MAX_ORGANIZERS, MAX_ORGANIZERS_WORD, MAX_QUESTIONS } from '../../limits.js'
import ThemeDecor from '../components/ThemeDecor.vue'

const route = useRoute()
const router = useRouter()
const preferences = usePreferencesStore()
const data = ref(null)
const invite = ref(null)
const answers = ref([])
const organizers = ref([])
const reminders = ref([])
const pastGames = ref([])
const pastGameId = ref('')
const reminderBody = ref('')
const reminderRecipients = ref([])
const historyKind = ref('all')
const historyParticipant = ref('')
const historyPeriod = ref('all')
const historySearch = ref('')
const lastOrganizerInvite = ref('')
const error = ref('')
const errors = ref({})
const copyStatus = ref({})
const loading = ref(true)
const busy = ref(false)
const newParticipant = ref('')
const participantSearch = ref('')
const participantStatus = ref('all')
const participantSort = ref('list')
const bulkNames = ref('')
const settings = ref({
  title: '',
  rules: '',
  budget: '',
  exchangeDate: '',
  format: '',
  themeId: 'winter',
})
const tenantSlug = ref('')
const tenantUrl = ref('')
const pendingParticipants = computed(() => {
  if (!data.value) return []
  const paired = new Set((data.value.pairs ?? []).flatMap((pair) => [pair.from_id, pair.to_id]))
  return data.value.participants.filter((person) => !paired.has(person.id))
})
const exclusionFrom = ref('')
const exclusionTo = ref('')
const manualFrom = ref('')
const manualTo = ref('')
const questionTitle = ref('')
const questionHint = ref('')
const questionOptions = ref('')
const questionType = ref('text')
const questionRequired = ref(false)
const editingQuestionId = ref(null)
const editingQuestion = computed(() => {
  if (editingQuestionId.value === null) return null
  return data.value?.questions?.find((question) => Number(question.номер) === Number(editingQuestionId.value)) ?? null
})
const questionCount = computed(() => data.value?.questions?.length ?? 0)
const emptyParticipantsHint = computed(() => `${addressedGameSentence(data.value?.game?.title)} пока нет участников.`)
const filteredParticipants = computed(() => {
  const query = participantSearch.value.trim().toLocaleLowerCase('ru')
  const participants = data.value?.participants ?? []
  const filtered = participants.filter((person) => {
    const matchesName =
      !query ||
      String(person.name ?? '')
        .trim()
        .toLocaleLowerCase('ru')
        .includes(query)
    const matchesStatus =
      participantStatus.value === 'all' ||
      (participantStatus.value === 'filled' ? Boolean(person.filled) : !person.filled)
    return matchesName && matchesStatus
  })
  return [...filtered].sort((left, right) => {
    if (participantSort.value === 'waiting') return Number(Boolean(left.filled)) - Number(Boolean(right.filled))
    if (participantSort.value === 'filled') return Number(Boolean(right.filled)) - Number(Boolean(left.filled))
    return 0
  })
})
const noParticipantMatchesHint = computed(() => {
  const addressed = addressedGameSentence(data.value?.game?.title)
  return participantSearch.value.trim()
    ? `${addressed} нет участников с таким именем.`
    : `${addressed} нет участников с таким статусом.`
})
const emptyExclusionsHint = computed(() => `${addressedGameSentence(data.value?.game?.title)} пока нет исключений.`)
const emptyAnswersHint = computed(
  () => `${addressedGameSentence(data.value?.game?.title)} ответы появятся после того, как участники заполнят анкеты.`,
)
const emptyQuestionsHint = computed(() => `${addressedGameSentence(data.value?.game?.title)} пока нет вопросов.`)
const emptyPastGamesHint = computed(
  () =>
    `${addressedGameSentence(data.value?.game?.title)} пока нет прошлых игр. Они появятся после вашего участия в другой игре.`,
)
const emptyOrganizersHint = computed(() => `${addressedGameSentence(data.value?.game?.title)} пока нет организаторов.`)
const gameToken = computed(() => String(route.params.token ?? ''))
const gameHeadingTitle = computed(() => {
  if (!data.value?.game) return 'Загрузка игры'
  const title = data.value.game.title
  return String(title ?? '').trim() ? title : 'Игра без названия'
})
const drawButtonLabel = computed(() => {
  const title = addressedGameTitle(data.value?.game?.title)
  return data.value?.pairs?.length ? `Перемешать заново: ${title}` : `Провести жеребьёвку: ${title}`
})
const selectedPastGame = computed(() => {
  if (!pastGameId.value) return null
  const pastId = Number(pastGameId.value)
  return pastGames.value.find((game) => Number(game.номер) === pastId)
})
function hasParticipantEmail(person) {
  return Boolean(String(person?.email ?? '').trim())
}
const selectedReminderNames = computed(() => {
  const selected = new Set(reminderRecipients.value.map(Number))
  return (data.value?.participants ?? []).filter((person) => selected.has(person.id)).map((person) => person.name)
})
const selectedReminderEmails = computed(() => {
  const participants = data.value?.participants ?? []
  return reminderRecipients.value
    .map((id) => participants.find((person) => person.id === Number(id)))
    .filter((person) => hasParticipantEmail(person))
    .map((person) => String(person.email).trim())
})
const reminderEligibilityHint = computed(() => {
  const participants = data.value?.participants ?? []
  const withEmail = participants.filter(hasParticipantEmail).length
  return `Можно напомнить: ${withEmail}. Без почты: ${participants.length - withEmail} ${addressedGameTitle(data.value?.game?.title)}.`
})
const reminderRecipientSummary = computed(() => {
  if (!selectedReminderNames.value.length) {
    return `Получатели не выбраны ${addressedGameTitle(data.value?.game?.title)}`
  }
  return `Получатели: ${selectedReminderNames.value.join(', ')}`
})
const reminderSubmitLabel = computed(() =>
  selectedReminderNames.value.length
    ? `Отправить напоминание: ${selectedReminderNames.value.join(', ')}`
    : `Отправить напоминание: выберите получателей ${addressedGameTitle(data.value?.game?.title)}`,
)
const emptyRemindersHint = computed(
  () =>
    `${addressedGameSentence(data.value?.game?.title)} пока нет напоминаний. Отправленные напоминания появятся здесь.`,
)
const selfName = ref('')
const selfInviteToken = ref('')
const selfJoinError = ref('')
const filteredEvents = computed(() => {
  const events = data.value?.events ?? []
  const search = historySearch.value.trim().toLocaleLowerCase('ru')
  return events.filter((item) => {
    if (
      !String(item.text ?? '')
        .trim()
        .toLocaleLowerCase('ru')
        .includes(search)
    )
      return false
    if (historyKind.value !== 'all' && item.kind !== historyKind.value) return false
    if (historyParticipant.value) {
      const name = participantName(Number(historyParticipant.value))
      if (!item.text.includes(name)) return false
    }
    if (historyPeriod.value !== 'all') {
      const days = Number(historyPeriod.value)
      const created = new Date(String(item.created_at).replace(' ', 'T'))
      if (Date.now() - created.getTime() > days * 24 * 60 * 60 * 1000) return false
    }
    return true
  })
})

function resetHistoryFilters() {
  historyKind.value = 'all'
  historyParticipant.value = ''
  historyPeriod.value = 'all'
  historySearch.value = ''
}

function syncSettings(game) {
  settings.value = {
    title: game.title ?? '',
    rules: game.rules ?? '',
    budget: game.budget ?? '',
    exchangeDate: game.exchange_date ?? '',
    format: game.format ?? '',
    themeId: game.theme_id ?? 'winter',
  }
}

async function load(id, keepTenantUrl = false) {
  loading.value = true
  error.value = ''
  errors.value = {}
  data.value = null
  if (!id || id === 'undefined') {
    error.value = 'Игра не найдена'
    loading.value = false
    return
  }
  invite.value = null
  answers.value = []
  organizers.value = []
  reminders.value = []
  pastGames.value = []
  if (!keepTenantUrl) tenantUrl.value = ''
  selfName.value = ''
  selfJoinError.value = ''
  selfInviteToken.value = localStorage.getItem(inviteStorageKey(id)) ?? ''
  try {
    data.value = await api.games.get(id, String(id))
    preferences.setTheme(data.value.game.theme_id)
    syncSettings(data.value.game)
    if (!data.value.canManage) return
    invite.value = await api.games.invite(id)
    answers.value = (await api.games.answers(id)).map((item) => ({
      id: item.номер,
      question_id: item.номерВопроса,
      participant_id: item.номерУчастника,
      value: item.ответ,
      question_title: item.названиеВопроса,
      participant_name: item.имяУчастника,
    }))
    organizers.value = await api.games.organizers(id)
    reminders.value = await api.games.reminders(id)
    try {
      pastGames.value = await api.me.pastGames()
    } catch {
      pastGames.value = []
    }
  } catch (requestError) {
    error.value = requestError.message
  } finally {
    loading.value = false
  }
}

watch(() => route.params.token, load, { immediate: true })

function unknownParticipantLabel() {
  return `Участник ${addressedGameTitle(data.value?.game?.title)} без имени`
}

function budgetText() {
  return (
    String(data.value?.game?.budget || '').trim() || `${addressedGameSentence(data.value?.game?.title)} пока не задан.`
  )
}

function exchangeDateText() {
  return (
    String(data.value?.game?.exchange_date || '').trim() ||
    `${addressedGameSentence(data.value?.game?.title)} пока не задана.`
  )
}

function participantName(id) {
  return data.value?.participants.find((person) => person.id === id)?.name ?? unknownParticipantLabel()
}

function actorLabel(actor) {
  if (!actor) return ''
  const raw = String(actor)
  const userId = Number(raw)
  const organizer = organizers.value.find((item) => Number(item.userId) === userId)
  if (organizer) {
    if (organizer.role === 'owner') return 'Создатель'
    if (organizer.role === 'organizer') return 'Организатор'
    return `Организатор ${addressedGameTitle(data.value?.game?.title)} с неизвестной ролью.`
  }
  const participant = data.value?.participants.find(
    (person) => (person.user_id && Number(person.user_id) === userId) || person.name === raw,
  )
  return participant?.name ?? unknownParticipantLabel()
}

const questionTypeLabels = {
  text: 'Текст',
  number: 'Число',
  boolean: 'Ответ да или нет',
  single: 'Один вариант',
  multi: 'Несколько вариантов',
}

function questionTypeLabel(type, questionTitle = '', gameTitle = '') {
  if (questionTypeLabels[type]) return questionTypeLabels[type]
  return `тип вопроса «${String(questionTitle || '').trim() || 'без названия'}» ${addressedGameTitle(gameTitle)} пока не указан.`
}

function questionTitleLabel(title = '', gameTitle = '') {
  const text = String(title || '').trim()
  return text || `Вопрос ${addressedGameTitle(gameTitle)} без названия`
}

const questionSubmitLabel = computed(() => {
  if (editingQuestion.value) {
    return `Сохранить изменение вопроса: ${questionTitleLabel(editingQuestion.value.название, data.value?.game?.title)}`
  }
  return questionTitle.value.trim()
    ? `Добавить вопрос: ${questionTitle.value.trim()}`
    : `Добавить вопрос: введите название ${addressedGameTitle(data.value?.game?.title)}`
})

function inviteStorageKey(id) {
  return `santa-invite:${String(id)}`
}

function openMyCard() {
  router.push(`/join/${selfInviteToken.value}`)
}

async function selfJoin() {
  const name = selfName.value.trim()
  if (!name) return
  busy.value = true
  selfJoinError.value = ''
  try {
    const joined = await api.games.join(route.params.token, { name })
    localStorage.setItem(inviteStorageKey(route.params.token), joined.inviteToken)
    selfInviteToken.value = joined.inviteToken
    router.push(`/join/${joined.inviteToken}`)
  } catch (requestError) {
    selfJoinError.value = requestError.message
  } finally {
    busy.value = false
  }
}

function receiverFor(id) {
  const pair = data.value?.pairs.find((item) => item.from_id === id)
  return pair ? participantName(pair.to_id) : ''
}

async function runAction(key, action) {
  busy.value = true
  errors.value = { ...errors.value, [key]: '' }
  try {
    await action()
    await load(route.params.token, key === 'tenant')
  } catch (requestError) {
    errors.value = { ...errors.value, [key]: requestError.message }
  } finally {
    busy.value = false
  }
}

function setError(key, message) {
  errors.value = { ...errors.value, [key]: message }
}

function copyStatusClass(message) {
  return message.startsWith('Не удалось') ? 'text-rose-300' : 'text-emerald-300'
}

function addressedGameTitle(title = '') {
  const gameTitle = String(title || '').trim()
  return gameTitle ? `в игре «${gameTitle}»` : 'в этой игре'
}

function addressedGameSentence(title = '') {
  const addressed = addressedGameTitle(title)
  return `${addressed.charAt(0).toUpperCase()}${addressed.slice(1)}`
}

function organizerInviteCopyStatus(failed = false) {
  const title = addressedGameTitle(data.value?.game?.title)
  return failed
    ? `Не удалось скопировать приглашение помощника: ${title}`
    : `Приглашение помощника скопировано: ${title}`
}

function commonInviteCopyStatus(failed = false) {
  const title = addressedGameTitle(data.value?.game?.title)
  return failed ? `Не удалось скопировать общую ссылку на игру: ${title}` : `Общая ссылка на игру скопирована: ${title}`
}

function personalInviteCopyStatus(person, failed = false) {
  const title = addressedGameTitle(data.value?.game?.title)
  return failed
    ? `Не удалось скопировать ссылку-приглашение: ${person.имя} — ${title}`
    : `Ссылка-приглашение скопирована: ${person.имя} — ${title}`
}

function allInvitesPayload() {
  return invite.value.участники.map((person) => `${person.имя}: ${person.ссылка}`).join('\n')
}

function allInvitesCopyStatus(failed = false) {
  const title = addressedGameTitle(data.value?.game?.title)
  return failed ? `Не удалось скопировать все приглашения: ${title}` : `Все приглашения скопированы: ${title}`
}

function allAnswersPayload() {
  const blocks = []
  for (const participant of data.value.participants) {
    const participantAnswers = answers.value.filter((answer) => answer.participant_id === participant.id)
    const rows = data.value.questions
      .map((question) => participantAnswers.find((answer) => answer.question_id === question.номер))
      .filter(Boolean)
      .map((answer) => {
        const value = String(answer.value ?? '')
        return `${questionTitleLabel(answer.question_title, data.value.game?.title)}: ${value.trim() ? value : '—'}`
      })
    if (rows.length) blocks.push(`${participant.name}:\n${rows.join('\n')}`)
  }
  return blocks.join('\n\n')
}

function allAnswersCopyStatus(failed = false) {
  const title = addressedGameTitle(data.value?.game?.title)
  return failed ? `Не удалось скопировать все ответы: ${title}` : `Ответы скопированы: ${title}`
}

function pairsPayload() {
  return data.value.pairs
    .map((pair) => `Дарит: ${participantName(pair.from_id)}; Получает: ${participantName(pair.to_id)}`)
    .join('\n')
}

function pairsCopyStatus(failed = false) {
  const title = addressedGameTitle(data.value?.game?.title)
  return failed ? `Не удалось скопировать пары: ${title}` : `Пары скопированы: ${title}`
}

function reminderEmailsPayload() {
  return selectedReminderEmails.value.join(', ')
}

function reminderEmailsCopyStatus(failed = false) {
  const title = addressedGameTitle(data.value?.game?.title)
  return failed ? `Не удалось скопировать почты получателей: ${title}` : `Почты получателей скопированы: ${title}`
}

function addressedParticipantName(participantName) {
  const name = String(participantName || '').trim()
  if (name.endsWith('я')) return `${name.slice(0, -1)}и`
  if (name.endsWith('с')) return `${name}а`
  return name
}

function reminderStatus(status, participantName, gameTitle) {
  if (status === 'sent') return 'Отправлено'
  if (status === 'queued') return 'В очереди'
  return `Неизвестно для ${addressedParticipantName(participantName) || 'участника'} ${addressedGameTitle(gameTitle)}.`
}

function formatDateTime(raw, context = '') {
  if (!raw) return ''
  const date = new Date(String(raw).replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return `${context} пока не указано.`
  return date.toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })
}

function formatDate(raw) {
  if (!raw) return ''
  const date = new Date(String(raw).replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('ru-RU')
}

function inviteCreatedLabel(organizer) {
  if (!organizer.invited || !organizer.createdAt) return ''
  const date = formatDate(organizer.createdAt)
  return date ? `Приглашение создано: ${date}` : ''
}

function addParticipant() {
  const name = newParticipant.value.trim()
  if (!name) return
  newParticipant.value = ''
  return runAction('participant', () => api.games.addParticipant(route.params.token, { name }))
}

function addParticipants() {
  const names = bulkNames.value.trim()
  if (!names) return
  bulkNames.value = ''
  return runAction('bulk', () => api.games.addParticipants(route.params.token, { names }))
}

function updateParticipant(participantId, body) {
  return runAction('participant-card', () => api.games.updateParticipant(route.params.token, participantId, body))
}

function removeParticipant(participant) {
  if (!window.confirm(`Удалить ${participant.name} и перестроить пары?`)) return
  return runAction('participant-card', () => api.games.removeParticipant(route.params.token, participant.id))
}

function inviteOrganizer() {
  return runAction('organizer', async () => {
    const link = await api.games.inviteOrganizer(route.params.token)
    lastOrganizerInvite.value = link.url
    try {
      await navigator.clipboard.writeText(link.url)
    } catch {
      setError('organizer', 'Не удалось скопировать — используйте кнопку ниже')
    }
    return link
  })
}

function organizerStatus(organizer) {
  if (organizer.role === 'owner') return 'создатель'
  if (organizer.role === 'organizer' && organizer.status === 'accepted' && !organizer.invited) return 'организатор'
  if (organizer.role === 'organizer' && organizer.status === 'pending' && organizer.invited) return 'ожидает принятия'
  const name = String(organizer?.displayName || '').trim() || 'организатор'
  const title = addressedGameTitle(data.value?.game?.title)
  return `Статус организатора «${name}» ${title} пока не указан.`
}

function canRemoveOrganizer(organizer) {
  if (busy.value || organizers.value.length <= 1) return false
  return organizer.role !== 'owner' || organizer.status === 'accepted'
}

function removeOrganizer(organizer) {
  const action = organizer.invited ? 'Отменить приглашение' : 'Удалить организатора'
  const text = `${action}: ${organizer.displayName}?`
  if (!window.confirm(text)) return
  return runAction('organizer', () => api.games.removeOrganizer(route.params.token, organizer.id))
}

async function copyLink(value, key = 'copy', success = 'Скопировано', failure = 'Не удалось скопировать ссылку') {
  try {
    await navigator.clipboard.writeText(value)
    copyStatus.value[key] = success
  } catch {
    copyStatus.value[key] = failure
  }
}

function resetQuestionForm() {
  questionTitle.value = ''
  questionHint.value = ''
  questionOptions.value = ''
  questionType.value = 'text'
  questionRequired.value = false
}

function addQuestion() {
  const title = questionTitle.value.trim()
  if (!title || questionCount.value >= MAX_QUESTIONS) return
  const hint = questionHint.value.trim()
  const body = {
    title,
    hint,
    type: questionType.value,
    required: questionRequired.value,
    position: questionCount.value,
  }
  if (['single', 'multi'].includes(questionType.value)) {
    body.options = questionOptions.value
      .split(',')
      .map((option) => option.trim())
      .filter(Boolean)
  }
  resetQuestionForm()
  return runAction('question', () => api.games.addQuestion(route.params.token, body))
}

function editQuestion(question) {
  editingQuestionId.value = question.номер
  questionTitle.value = question.название ?? ''
  questionHint.value = question.подсказка ?? ''
  questionOptions.value = Array.isArray(question.варианты) ? question.варианты.join(', ') : ''
  questionType.value = question.тип ?? 'text'
  questionRequired.value = Boolean(question.обязательно)
  errors.value = { ...errors.value, question: '' }
}

function cancelQuestionEdit() {
  editingQuestionId.value = null
  resetQuestionForm()
  errors.value = { ...errors.value, question: '' }
}

function saveQuestionEdit() {
  const question = editingQuestion.value
  const title = questionTitle.value.trim()
  if (!question || !title) return
  const body = {
    title,
    hint: questionHint.value.trim(),
    type: questionType.value,
    required: questionRequired.value,
  }
  if (['single', 'multi'].includes(questionType.value)) {
    body.options = questionOptions.value
      .split(',')
      .map((option) => option.trim())
      .filter(Boolean)
  }
  return runAction('question', () => api.games.updateQuestion(route.params.token, question.номер, body)).then(() => {
    if (!errors.value.question) {
      editingQuestionId.value = null
      resetQuestionForm()
    }
  })
}

function submitQuestion() {
  return editingQuestion.value ? saveQuestionEdit() : addQuestion()
}

function deleteQuestion(questionId) {
  return runAction('question', () => api.games.deleteQuestion(route.params.token, questionId))
}

function moveQuestion(questionId, direction) {
  const questions = data.value?.questions ?? []
  const index = questions.findIndex((question) => Number(question.номер) === Number(questionId))
  const neighborIndex = index + (direction === 'up' ? -1 : 1)
  if (index < 0 || neighborIndex < 0 || neighborIndex >= questions.length) return
  const question = questions[index]
  const neighbor = questions[neighborIndex]
  return runAction('question', async () => {
    await api.games.updateQuestion(route.params.token, question.номер, { position: neighbor.порядок })
    await api.games.updateQuestion(route.params.token, neighbor.номер, { position: question.порядок })
  })
}

function addExclusion() {
  const fromId = Number(exclusionFrom.value)
  const toId = Number(exclusionTo.value)
  if (!fromId || !toId || fromId === toId) {
    setError('exclusion', 'Выберите двух разных участников для исключения.')
    return
  }
  exclusionFrom.value = ''
  exclusionTo.value = ''
  return runAction('exclusion', () => api.games.addExclusion(route.params.token, { fromId, toId }))
}

function removeExclusion(fromId, toId) {
  return runAction('exclusion', () => api.games.removeExclusion(route.params.token, fromId, toId))
}

function setPair() {
  const fromId = Number(manualFrom.value)
  const toId = Number(manualTo.value)
  if (!fromId || !toId || fromId === toId) {
    setError('pair', 'Выберите двух разных участников для ручной пары.')
    return
  }
  manualFrom.value = ''
  manualTo.value = ''
  return runAction('pair', () => api.games.setPair(route.params.token, { fromId, toId }))
}

function resetPairs() {
  return runAction('pairs', () => api.games.resetPairs(route.params.token))
}

function draw() {
  return runAction('pairs', () => api.games.draw(route.params.token))
}

function drawNew() {
  return runAction('pairs', () => api.games.drawNew(route.params.token))
}

function reveal(pair) {
  if (!window.confirm('Да, раскрыть эту пару?')) return
  return runAction('pairs', () => api.games.reveal(route.params.token, pair.from_id))
}

function importPastPairs() {
  if (!pastGameId.value) return
  return runAction('past', async () => {
    await api.games.importPastPairs(route.params.token, Number(pastGameId.value))
    pastGameId.value = ''
  })
}

function markGift(participantId, kind) {
  const id = Number(participantId)
  if (!id) return
  return runAction('gift', () => api.games.markGift(route.params.token, id, kind))
}

function sendReminder() {
  const body = reminderBody.value.trim()
  const recipientIds = reminderRecipients.value.map(Number)
  if (!body || !recipientIds.length) return
  return runAction('reminder', async () => {
    await api.games.addReminder(route.params.token, { body, recipientIds })
    reminderBody.value = ''
    reminderRecipients.value = []
  })
}

function saveSettings() {
  const title = settings.value.title.trim()
  if (!title) {
    setError('settings', 'Укажите название игры')
    return
  }
  return runAction('settings', () =>
    api.games.update(
      route.params.token,
      {
        title,
        rules: settings.value.rules,
        budget: settings.value.budget,
        exchangeDate: settings.value.exchangeDate,
        format: settings.value.format,
        themeId: settings.value.themeId,
      },
      String(route.params.token),
    ),
  )
}

function saveTenant() {
  const slug = tenantSlug.value.trim()
  if (!slug) {
    setError('tenant', 'Укажите адрес игры')
    return
  }
  return runAction('tenant', async () => {
    const tenant = await api.tenants.create({ slug, gameId: data.value.game.id }, String(route.params.token))
    tenantUrl.value = tenant.url ?? `${window.location.protocol}//${slug}.${domain}`
  })
}
</script>

<template>
  <section class="relative isolate mx-auto max-w-5xl overflow-hidden px-5 py-12">
    <ThemeDecor :theme-id="data?.game.theme_id ?? preferences.themeId" :accent="preferences.theme.accent" />
    <button
      type="button"
      class="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10"
      @click="router.push('/my')"
    >
      ← К моим играм
    </button>

    <div class="mt-8">
      <p class="text-xs font-semibold uppercase tracking-[0.3em] opacity-60">
        Игра<span v-if="data?.game.format"> · {{ data.game.format }}</span>
      </p>
      <h1 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{{ gameHeadingTitle }}</h1>
    </div>

    <div v-if="data?.game.rules" class="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5">
      <h2 class="font-bold">Правила игры</h2>
      <p class="mt-2 whitespace-pre-wrap text-sm opacity-75">{{ data.game.rules }}</p>
    </div>

    <div v-if="data && !data.canManage" class="mt-4 rounded-2xl border border-white/15 bg-white/5 p-5 text-sm">
      <p class="font-semibold">{{ selfInviteToken ? 'Вы уже в игре' : 'Присоединиться к игре' }}</p>
      <p v-if="selfInviteToken" class="mt-1 opacity-60">
        Откройте карточку, чтобы подтвердить участие и ответить на вопросы анкеты. Организатор сможет удалить участника
        с неверным или обидным именем.
      </p>
      <p v-else class="mt-1 opacity-60">
        Укажите имя, под которым вас увидят участники, затем подтвердите участие и ответьте на вопросы анкеты.
        Организатор сможет удалить участника с неверным или обидным именем.
      </p>
      <div v-if="selfInviteToken" class="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          class="rounded-xl px-4 py-2 text-sm font-bold"
          :style="{ background: preferences.theme.accent, color: '#0b1120' }"
          @click="openMyCard"
        >
          {{ `Открыть мою карточку: ${addressedGameTitle(data?.game?.title)}` }}
        </button>
      </div>
      <form v-else class="mt-4 flex flex-wrap gap-2" @submit.prevent="selfJoin">
        <label class="grid min-w-48 flex-1 gap-1 text-sm">
          <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Ваше имя</span>
          <input
            v-model="selfName"
            type="text"
            maxlength="80"
            required
            placeholder="Аня"
            class="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none placeholder:text-current/40 focus:border-white/40"
          />
        </label>
        <button
          type="submit"
          class="rounded-xl px-4 py-2 text-sm font-bold transition hover:opacity-80 disabled:opacity-50"
          :style="{ background: preferences.theme.accent, color: '#0b1120' }"
          :disabled="busy || !selfName.trim()"
        >
          {{
            selfName.trim()
              ? `Присоединиться к игре: ${selfName.trim()}`
              : `Присоединиться к игре: введите имя ${addressedGameTitle(data?.game?.title)}`
          }}
        </button>
      </form>
      <p v-if="selfJoinError" role="alert" class="mt-2 text-rose-300">{{ selfJoinError }}</p>
    </div>

    <p v-if="loading" class="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6 text-sm opacity-70">
      Загружаем данные игры…
    </p>
    <p
      v-else-if="error"
      role="alert"
      class="mt-8 rounded-2xl border border-rose-400/30 bg-rose-500/10 p-6 text-sm text-rose-200"
    >
      {{ error }}
    </p>

    <div v-else-if="data" class="mt-8 grid gap-4">
      <div class="grid gap-3 sm:grid-cols-3">
        <div class="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p class="text-xs uppercase tracking-widest opacity-50">Участников</p>
          <p class="mt-1 text-2xl font-black" :style="{ color: preferences.theme.accent }">
            {{ data.participants.length }}
          </p>
        </div>
        <div class="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p class="text-xs uppercase tracking-widest opacity-50">Бюджет</p>
          <p class="mt-1 text-lg font-bold">{{ budgetText() }}</p>
        </div>
        <div class="rounded-2xl border border-white/10 bg-white/5 p-5">
          <p class="text-xs uppercase tracking-widest opacity-50">Дата обмена</p>
          <p class="mt-1 text-lg font-bold">{{ exchangeDateText() }}</p>
        </div>
      </div>

      <div v-if="data.canManage" class="rounded-2xl border border-white/10 bg-white/5 p-5">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 class="font-bold">Организатор</h2>
            <p class="mt-1 text-sm opacity-60">
              Добавляйте участников, выполняйте жеребьёвку и настраивайте пары вручную
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              v-if="pendingParticipants.length > 1"
              type="button"
              class="rounded-full border border-white/20 px-5 py-2 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
              :disabled="busy"
              @click="drawNew"
            >
              Жеребьёвка для новых участников: {{ pendingParticipants.length }}
              {{ addressedGameTitle(data.game?.title) }}
            </button>
            <button
              type="button"
              class="rounded-full px-5 py-2 text-sm font-bold transition hover:opacity-80 disabled:opacity-50"
              :style="{ background: preferences.theme.accent, color: '#0b1120' }"
              :disabled="busy || data.participants.length < 2"
              @click="draw"
            >
              {{ drawButtonLabel }}
            </button>
          </div>
        </div>
        <form class="mt-4 flex flex-wrap gap-2" @submit.prevent="addParticipant">
          <label class="grid min-w-48 flex-1 gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Имя участника</span>
            <input
              v-model="newParticipant"
              type="text"
              maxlength="80"
              placeholder="Аня"
              class="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none placeholder:text-current/40 focus:border-white/40"
            />
          </label>
          <button
            type="submit"
            class="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
            :disabled="busy || !newParticipant.trim()"
          >
            {{
              newParticipant.trim()
                ? `Добавить участника: ${newParticipant.trim()}`
                : `Добавить участника: введите имя ${addressedGameTitle(data?.game?.title)}`
            }}
          </button>
        </form>
        <form class="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]" @submit.prevent="addParticipants">
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Список имён через запятую</span>
            <input
              v-model="bulkNames"
              type="text"
              maxlength="1000"
              placeholder="Аня, Борис, Вика"
              class="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none placeholder:text-current/40 focus:border-white/40"
            />
          </label>
          <button
            type="submit"
            class="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
            :disabled="busy || !bulkNames.trim()"
          >
            {{
              bulkNames.trim()
                ? `Добавить список: ${bulkNames.trim()}`
                : `Добавить список: введите имена ${addressedGameTitle(data?.game?.title)}`
            }}
          </button>
        </form>
        <p v-if="errors.pairs" role="alert" class="mt-3 text-sm text-rose-300">{{ errors.pairs }}</p>
        <p v-if="errors.participant" role="alert" class="mt-2 text-sm text-rose-300">{{ errors.participant }}</p>
        <p v-if="errors.bulk" role="alert" class="mt-2 text-sm text-rose-300">{{ errors.bulk }}</p>
      </div>

      <div v-if="invite" class="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 class="font-bold">Приглашения</h2>
        <div class="mt-3 grid gap-3 text-sm">
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="min-w-0 flex-1 truncate rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-left transition hover:bg-white/10"
              @click="copyLink(invite.общаяСсылка, 'common', commonInviteCopyStatus(), commonInviteCopyStatus(true))"
            >
              {{ `Скопировать общую ссылку на игру: ${addressedGameTitle(data?.game?.title)}` }}
            </button>
            <span class="min-w-0 flex-1 truncate">{{ invite.общаяСсылка }}</span>
            <p
              v-if="copyStatus.common"
              role="status"
              aria-live="polite"
              class="w-full text-xs"
              :class="copyStatusClass(copyStatus.common)"
            >
              {{ copyStatus.common }}
            </p>
          </div>
          <p v-if="invite.участники.length" class="opacity-50">Персональные ссылки-приглашения:</p>
          <div v-if="invite.участники.length" class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="min-w-0 flex-1 truncate rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-left transition hover:bg-white/10"
              @click="copyLink(allInvitesPayload(), 'all', allInvitesCopyStatus(), allInvitesCopyStatus(true))"
            >
              {{ `Скопировать все приглашения: ${addressedGameTitle(data?.game?.title)}` }}
            </button>
            <p
              v-if="copyStatus.all"
              role="status"
              aria-live="polite"
              class="w-full text-xs"
              :class="copyStatusClass(copyStatus.all)"
            >
              {{ copyStatus.all }}
            </p>
          </div>
          <div v-for="person in invite.участники" :key="person.номер" class="flex flex-wrap items-center gap-2">
            <span class="min-w-24 font-semibold">{{ person.имя }}</span>
            <button
              type="button"
              class="min-w-0 flex-1 truncate rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-left transition hover:bg-white/10"
              @click="
                copyLink(
                  person.ссылка,
                  `person:${person.номер}`,
                  personalInviteCopyStatus(person),
                  personalInviteCopyStatus(person, true),
                )
              "
            >
              {{ `Скопировать ссылку-приглашение для ${person.имя} — ${addressedGameTitle(data?.game?.title)}` }}
            </button>
            <span class="min-w-0 flex-1 truncate">{{ person.ссылка }}</span>
            <p
              v-if="copyStatus[`person:${person.номер}`]"
              role="status"
              aria-live="polite"
              class="w-full text-xs"
              :class="copyStatusClass(copyStatus[`person:${person.номер}`])"
            >
              {{ copyStatus[`person:${person.номер}`] }}
            </p>
            <span class="text-xs opacity-50">{{ person.заполнено ? 'подтвердил' : 'ожидаем' }}</span>
          </div>
          <p class="opacity-50">Общую ссылку можно отправить всем: каждый участник сам укажет имя и заполнит анкету.</p>
        </div>
      </div>

      <div v-if="data.canManage" class="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 class="font-bold">Настройки игры</h2>
        <p class="mt-1 text-sm opacity-60">Изменения сохраняются сразу и видны участникам</p>
        <form class="mt-4 grid gap-3 sm:grid-cols-2" @submit.prevent="saveSettings">
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Название</span>
            <input
              v-model="settings.title"
              type="text"
              required
              maxlength="120"
              class="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/40"
            />
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Бюджет</span>
            <input
              v-model="settings.budget"
              type="text"
              maxlength="80"
              class="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/40"
            />
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Дата обмена</span>
            <input
              v-model="settings.exchangeDate"
              type="date"
              class="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/40"
            />
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Формат</span>
            <select
              v-model="settings.format"
              class="rounded-xl border border-white/15 px-3 py-2 text-sm outline-none focus:border-white/40"
            >
              <option value="">Не использовать готовый вариант</option>
              <option v-for="preset in presets" :key="preset.id" :value="preset.id">{{ preset.label }}</option>
            </select>
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Тема</span>
            <select
              v-model="settings.themeId"
              class="rounded-xl border border-white/15 px-3 py-2 text-sm outline-none focus:border-white/40"
            >
              <option v-for="theme in themes" :key="theme.id" :value="theme.id">{{ theme.name }}</option>
            </select>
          </label>
          <label class="grid gap-1 text-sm sm:col-span-2">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Правила</span>
            <textarea
              v-model="settings.rules"
              rows="3"
              maxlength="2000"
              class="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/40"
            ></textarea>
          </label>
          <p v-if="errors.settings" role="alert" class="text-sm text-rose-300 sm:col-span-2">{{ errors.settings }}</p>
          <button
            type="submit"
            class="justify-self-start rounded-full px-5 py-2 text-sm font-bold transition hover:opacity-80 disabled:opacity-50 sm:col-span-2"
            :style="{ background: preferences.theme.accent, color: '#0b1120' }"
            :disabled="busy"
          >
            {{
              `Сохранить настройки: ${settings.title.trim() || `укажите название ${addressedGameTitle(data?.game?.title)}`}`
            }}
          </button>
        </form>

        <form class="mt-5 grid gap-2 sm:grid-cols-[1fr_auto]" @submit.prevent="saveTenant">
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Адрес игры</span>
            <input
              v-model="tenantSlug"
              type="text"
              minlength="3"
              maxlength="32"
              pattern="[a-z0-9-]+"
              placeholder="korporativ-2026"
              class="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/40"
            />
          </label>
          <button
            type="submit"
            class="self-end rounded-full border border-white/20 px-5 py-2 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
            :disabled="busy || !tenantSlug.trim()"
          >
            {{
              tenantSlug.trim()
                ? `Сохранить адрес игры: ${tenantSlug.trim()}`
                : `Сохранить адрес игры: введите адрес ${addressedGameTitle(data?.game?.title)}`
            }}
          </button>
          <p v-if="errors.tenant" role="alert" class="text-sm text-rose-300">{{ errors.tenant }}</p>
        </form>
        <div v-if="tenantUrl" class="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <a :href="tenantUrl" target="_blank" rel="noopener noreferrer" class="truncate underline">
            Открыть адрес игры: {{ addressedGameTitle(data?.game?.title) }}
          </a>
          <span class="min-w-0 truncate">{{ tenantUrl }}</span>
        </div>
      </div>

      <div class="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 class="font-bold">Прогресс игры</h2>
        <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div
            v-for="item in [
              { label: 'Присоединились', value: data.progress.joined },
              { label: 'Заполнили карточку', value: data.progress.filled },
              { label: 'Узнали подопечного', value: data.progress.learned },
              { label: 'Отправили подарок', value: data.progress.sent },
              { label: 'Получили подарок', value: data.progress.received },
            ]"
            :key="item.label"
            class="rounded-xl border border-white/10 bg-white/5 p-3"
          >
            <div class="flex items-center justify-between gap-2 text-xs opacity-70">
              <span>{{ item.label }}</span>
              <span class="font-bold">{{ item.value }}%</span>
            </div>
            <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                class="h-full rounded-full"
                :style="{ width: `${item.value}%`, background: preferences.theme.accent }"
              ></div>
            </div>
          </div>
        </div>
        <p v-if="data.canManage" class="mt-4 text-sm opacity-60">
          Отмечайте подарки прямо в карточке участника — прогресс обновится сразу.
        </p>
      </div>

      <div v-if="data.canManage" data-testid="organizer-team" class="rounded-2xl border border-white/10 bg-white/5 p-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-bold">Команда организаторов</h2>
            <p class="mt-1 text-sm opacity-60">Максимум {{ MAX_ORGANIZERS_WORD }} организатора, включая создателя</p>
          </div>
          <button
            type="button"
            class="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
            :disabled="busy || organizers.length >= MAX_ORGANIZERS"
            @click="inviteOrganizer"
          >
            {{ `Пригласить помощника в игру: ${addressedGameTitle(data?.game?.title)}` }}
          </button>
        </div>
        <button
          v-if="lastOrganizerInvite"
          type="button"
          class="mt-3 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10"
          @click="
            copyLink(lastOrganizerInvite, 'organizer', organizerInviteCopyStatus(), organizerInviteCopyStatus(true))
          "
        >
          {{ `Скопировать приглашение помощника: ${addressedGameTitle(data?.game?.title)}` }}
        </button>
        <p
          v-if="copyStatus.organizer"
          role="status"
          aria-live="polite"
          class="mt-1 text-xs"
          :class="copyStatusClass(copyStatus.organizer)"
        >
          {{ copyStatus.organizer }}
        </p>
        <ul class="mt-3 grid gap-2 text-sm">
          <li
            v-for="organizer in organizers"
            :key="organizer.id"
            class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2"
          >
            <span>{{ organizer.displayName }}</span>
            <span class="text-xs opacity-60">{{ organizerStatus(organizer) }}</span>
            <span v-if="inviteCreatedLabel(organizer)" class="text-xs opacity-60">{{
              inviteCreatedLabel(organizer)
            }}</span>
            <button
              type="button"
              class="text-xs underline transition hover:opacity-100 disabled:opacity-50"
              :disabled="!canRemoveOrganizer(organizer)"
              @click="removeOrganizer(organizer)"
            >
              {{
                organizer.invited
                  ? `Отменить приглашение: ${organizer.displayName}`
                  : `Удалить организатора: ${organizer.displayName}`
              }}
            </button>
          </li>
          <li v-if="!organizers.length" class="opacity-50">{{ emptyOrganizersHint }}</li>
        </ul>
        <p v-if="errors.organizer" role="alert" class="mt-2 text-sm text-rose-300">{{ errors.organizer }}</p>
      </div>

      <div class="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 class="font-bold">Вопросы анкеты</h2>
        <p class="mt-1 text-sm opacity-60">Ответы видны Санте после раскрытия пары</p>
        <form
          v-if="data.canManage"
          class="mt-4 grid gap-2 sm:grid-cols-[2fr_2fr_2fr_1fr_auto_auto_auto]"
          @submit.prevent="submitQuestion"
        >
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Название вопроса</span>
            <input
              v-model="questionTitle"
              type="text"
              maxlength="120"
              placeholder="Любимый цвет"
              class="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/40"
            />
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Подсказка</span>
            <input
              v-model="questionHint"
              type="text"
              maxlength="200"
              placeholder="Например, синий"
              class="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/40"
            />
          </label>
          <label v-if="['single', 'multi'].includes(questionType)" class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Варианты через запятую</span>
            <input
              v-model="questionOptions"
              type="text"
              maxlength="200"
              placeholder="Синий, Зелёный, Красный"
              class="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/40"
            />
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Тип вопроса</span>
            <select
              v-model="questionType"
              class="rounded-xl border border-white/15 px-3 py-2 text-sm outline-none focus:border-white/40"
            >
              <option value="text">Текст</option>
              <option value="number">Число</option>
              <option value="boolean">Ответ да или нет</option>
              <option value="single">Один вариант</option>
              <option value="multi">Несколько вариантов</option>
            </select>
          </label>
          <label class="flex items-center gap-2 text-xs opacity-70">
            <input v-model="questionRequired" type="checkbox" class="h-4 w-4" />
            Обязательно
          </label>
          <button
            type="submit"
            class="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
            :disabled="busy || !questionTitle.trim() || (!editingQuestion && questionCount >= MAX_QUESTIONS)"
          >
            {{ questionSubmitLabel }}
          </button>
          <button
            v-if="editingQuestion"
            type="button"
            class="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
            :disabled="busy"
            @click="cancelQuestionEdit"
          >
            Отмена
          </button>
          <p v-if="errors.question" role="alert" class="text-sm text-rose-300 sm:col-span-7">{{ errors.question }}</p>
        </form>
        <ul class="mt-3 grid gap-1 text-sm opacity-70">
          <li
            v-for="(question, index) in data.questions"
            :key="question.номер"
            class="flex items-center justify-between gap-3"
          >
            <span
              >{{ questionTitleLabel(question.название, data.game?.title) }} ·
              {{ questionTypeLabel(question.тип, question.название, data.game?.title) }}</span
            >
            <div v-if="data.canManage" class="flex items-center gap-2">
              <button
                type="button"
                class="text-xs underline opacity-70 transition hover:opacity-100 disabled:opacity-50"
                :disabled="busy"
                @click="editQuestion(question)"
              >
                {{ `Редактировать вопрос: ${questionTitleLabel(question.название, data.game?.title)}` }}
              </button>
              <button
                type="button"
                class="text-xs underline opacity-70 transition hover:opacity-100 disabled:opacity-50"
                :disabled="busy || index === 0"
                @click="moveQuestion(question.номер, 'up')"
              >
                {{ `Переместить вопрос выше: ${questionTitleLabel(question.название, data.game?.title)}` }}
              </button>
              <button
                type="button"
                class="text-xs underline opacity-70 transition hover:opacity-100 disabled:opacity-50"
                :disabled="busy || index === data.questions.length - 1"
                @click="moveQuestion(question.номер, 'down')"
              >
                {{ `Переместить вопрос ниже: ${questionTitleLabel(question.название, data.game?.title)}` }}
              </button>
              <button
                type="button"
                class="text-xs underline opacity-70 transition hover:opacity-100 disabled:opacity-50"
                :disabled="busy"
                @click="deleteQuestion(question.номер)"
              >
                Удалить вопрос: {{ questionTitleLabel(question.название, data.game?.title) }}
              </button>
            </div>
          </li>
          <li v-if="!data.questions.length" class="opacity-50">{{ emptyQuestionsHint }}</li>
        </ul>
        <div v-if="data.canManage" class="mt-4 grid gap-2 text-sm">
          <p class="font-semibold">Ответы</p>
          <div v-if="answers.length" class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="min-w-0 flex-1 truncate rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-left transition hover:bg-white/10"
              @click="copyLink(allAnswersPayload(), 'allAnswers', allAnswersCopyStatus(), allAnswersCopyStatus(true))"
            >
              {{ `Скопировать все ответы: ${addressedGameTitle(data?.game?.title)}` }}
            </button>
            <p
              v-if="copyStatus.allAnswers"
              role="status"
              aria-live="polite"
              class="w-full text-xs"
              :class="copyStatusClass(copyStatus.allAnswers)"
            >
              {{ copyStatus.allAnswers }}
            </p>
          </div>
          <details
            v-for="person in data.participants"
            :key="person.id"
            class="rounded-xl border border-white/10 bg-white/5 p-3"
          >
            <summary class="cursor-pointer font-semibold">
              {{ person.name }} —
              {{
                plural(answers.filter((item) => item.participant_id === person.id).length, [
                  'ответ',
                  'ответа',
                  'ответов',
                ])
              }}
            </summary>
            <div class="mt-3">
              <QuestionnaireForm
                :questions="data.questions"
                :answers="
                  answers
                    .filter((item) => item.participant_id === person.id)
                    .map(({ question_id, value }) => ({ question_id, value }))
                "
                :accent="preferences.theme.accent"
                :editable="false"
                :game-title="data.game?.title"
              />
            </div>
          </details>
          <p v-if="!data.participants.length" class="opacity-50">{{ emptyAnswersHint }}</p>
        </div>
      </div>

      <div v-if="data.canManage" class="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 class="font-bold">Прошлые игры</h2>
        <p class="mt-1 text-sm opacity-60">
          Импортированные пары исключаются автоматически; имена прошлых получателей не раскрываются
        </p>
        <p class="mt-2 text-sm">Импортировано пар: {{ data.pastPairsCount }}</p>
        <form class="mt-3 flex flex-wrap gap-2" @submit.prevent="importPastPairs">
          <label class="grid min-w-48 flex-1 gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Прошлая игра для импорта пар</span>
            <select v-model="pastGameId" class="rounded-xl border border-white/15 px-3 py-2 text-sm outline-none">
              <option value="" disabled>Выберите прошлую игру {{ addressedGameTitle(data.game?.title) }}</option>
              <option v-for="game in pastGames" :key="game.номер" :value="game.номер">
                {{ game.название }} · {{ game.датаОбмена || 'без даты' }}
              </option>
            </select>
          </label>
          <button
            type="submit"
            class="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
            :disabled="busy || !pastGameId"
          >
            {{
              `Импортировать пары из игры: ${
                selectedPastGame?.название?.trim() || `выберите прошлую игру ${addressedGameTitle(data.game?.title)}`
              }`
            }}
          </button>
        </form>
        <p v-if="errors.past" role="alert" class="mt-2 text-sm text-rose-300">{{ errors.past }}</p>
        <p v-if="!pastGames.length" class="mt-2 text-sm opacity-50">{{ emptyPastGamesHint }}</p>
      </div>

      <div v-if="data.canManage" class="rounded-2xl border border-white/10 bg-white/5 p-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-bold">Исключения и ручные пары</h2>
            <p class="mt-1 text-sm opacity-60">
              Исключения сохраняются при повторной жеребьёвке и очистке пар; ручные пары сохраняются только при
              повторной жеребьёвке
            </p>
          </div>
          <button
            type="button"
            class="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
            :disabled="busy || !data.pairs.length"
            @click="resetPairs"
          >
            {{ `Очистить пары: ${addressedGameTitle(data.game?.title)} (исключения останутся)` }}
          </button>
        </div>

        <form class="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]" @submit.prevent="addExclusion">
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Кто не дарит</span>
            <select
              v-model="exclusionFrom"
              class="rounded-xl border border-white/15 px-3 py-2 text-sm outline-none focus:border-white/40"
            >
              <option value="" disabled>Кто не дарит {{ addressedGameTitle(data.game?.title) }}</option>
              <option v-for="person in data.participants" :key="person.id" :value="person.id">{{ person.name }}</option>
            </select>
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Кому не дарит</span>
            <select
              v-model="exclusionTo"
              class="rounded-xl border border-white/15 px-3 py-2 text-sm outline-none focus:border-white/40"
            >
              <option value="" disabled>Кому не дарит {{ addressedGameTitle(data.game?.title) }}</option>
              <option v-for="person in data.participants" :key="person.id" :value="person.id">{{ person.name }}</option>
            </select>
          </label>
          <button
            type="submit"
            class="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
            :disabled="busy || !exclusionFrom || !exclusionTo"
          >
            Исключить:
            {{
              !exclusionFrom || !exclusionTo
                ? `выберите двух участников ${addressedGameTitle(data.game?.title)}`
                : `${participantName(exclusionFrom)} не дарит ${participantName(exclusionTo)}`
            }}
          </button>
        </form>
        <ul class="mt-3 grid gap-1 text-sm opacity-70">
          <li
            v-for="item in data.exclusions"
            :key="`${item.from_id}-${item.to_id}`"
            class="flex items-center justify-between gap-3"
          >
            <span>{{ participantName(item.from_id) }} не дарит {{ participantName(item.to_id) }}</span>
            <button
              type="button"
              class="text-xs underline opacity-70 transition hover:opacity-100 disabled:opacity-50"
              :disabled="busy"
              @click="removeExclusion(item.from_id, item.to_id)"
            >
              Убрать исключение: {{ participantName(item.from_id) }} не дарит
              {{ participantName(item.to_id) }}
            </button>
          </li>
          <li v-if="!data.exclusions.length" class="opacity-50">{{ emptyExclusionsHint }}</li>
        </ul>

        <form class="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]" @submit.prevent="setPair">
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Кто дарит в ручной паре</span>
            <select
              v-model="manualFrom"
              class="rounded-xl border border-white/15 px-3 py-2 text-sm outline-none focus:border-white/40"
            >
              <option value="" disabled>Кто дарит {{ addressedGameTitle(data.game?.title) }}</option>
              <option v-for="person in data.participants" :key="person.id" :value="person.id">{{ person.name }}</option>
            </select>
          </label>
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Кому дарит в ручной паре</span>
            <select
              v-model="manualTo"
              class="rounded-xl border border-white/15 px-3 py-2 text-sm outline-none focus:border-white/40"
            >
              <option value="" disabled>Кому дарит {{ addressedGameTitle(data.game?.title) }}</option>
              <option v-for="person in data.participants" :key="person.id" :value="person.id">{{ person.name }}</option>
            </select>
          </label>
          <button
            type="submit"
            class="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
            :disabled="busy || !manualFrom || !manualTo"
          >
            Зафиксировать пару:
            {{
              !manualFrom || !manualTo
                ? `выберите двух участников ${addressedGameTitle(data.game?.title)}`
                : `${participantName(manualFrom)} дарит ${participantName(manualTo)}`
            }}
          </button>
        </form>
        <p v-if="errors.exclusion" role="alert" class="mt-2 text-sm text-rose-300">{{ errors.exclusion }}</p>
        <p v-if="errors.pair" role="alert" class="mt-2 text-sm text-rose-300">{{ errors.pair }}</p>
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <div class="rounded-2xl border border-white/10 bg-white/5 p-5">
          <h2 class="font-bold">Участники</h2>
          <div v-if="data.canManage" class="mt-3 grid gap-2 sm:grid-cols-[2fr_1fr_1fr]">
            <label class="grid gap-1 text-sm">
              <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Поиск участника</span>
              <input
                v-model="participantSearch"
                type="text"
                maxlength="80"
                placeholder="Например, Аня"
                class="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none placeholder:text-current/40 focus:border-white/40"
              />
            </label>
            <label class="grid gap-1 text-sm">
              <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Статус участника</span>
              <select
                v-model="participantStatus"
                class="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none focus:border-white/40"
              >
                <option value="all">Все</option>
                <option value="filled">Участвует</option>
                <option value="waiting">Ожидаем</option>
              </select>
            </label>
            <label class="grid gap-1 text-sm">
              <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Сортировка участников</span>
              <select
                v-model="participantSort"
                class="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none focus:border-white/40"
              >
                <option value="list">Как в списке</option>
                <option value="waiting">Сначала ожидающие</option>
                <option value="filled">Сначала участвующие</option>
              </select>
            </label>
          </div>
          <div class="mt-3 grid gap-2">
            <template v-if="data.canManage">
              <ParticipantCard
                v-for="person in filteredParticipants"
                :key="person.id"
                :person="person"
                :accent="preferences.theme.accent"
                :busy="busy"
                :receiver-name="receiverFor(person.id)"
                :can-manage="data.canManage"
                @save="updateParticipant(person.id, $event)"
                @remove="removeParticipant(person)"
                @gift="markGift"
              />
            </template>
            <ul v-else class="grid gap-1 text-sm">
              <li v-for="person in data.participants" :key="person.id">{{ person.name }}</li>
            </ul>
            <p
              v-if="data.canManage && data.participants.length && !filteredParticipants.length"
              class="text-sm opacity-50"
            >
              {{ noParticipantMatchesHint }}
            </p>
            <p v-if="!data.participants.length" class="text-sm opacity-50">{{ emptyParticipantsHint }}</p>
            <p v-if="errors['participant-card']" role="alert" class="text-sm text-rose-300">
              {{ errors['participant-card'] }}
            </p>
            <p v-if="errors.gift" role="alert" class="text-sm text-rose-300">{{ errors.gift }}</p>
          </div>
        </div>
        <div v-if="data.canManage" class="rounded-2xl border border-white/10 bg-white/5 p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="font-bold">Пары</h2>
            <div class="flex gap-2">
              <button
                type="button"
                class="rounded-full border border-white/20 px-3 py-1 text-xs transition hover:bg-white/10 disabled:opacity-50"
                :disabled="busy || data.participants.length < 2"
                @click="draw"
              >
                {{ drawButtonLabel }}
              </button>
              <button
                type="button"
                class="rounded-full border border-white/20 px-3 py-1 text-xs transition hover:bg-white/10 disabled:opacity-50"
                :disabled="busy || !data.pairs.length"
                @click="resetPairs"
              >
                {{ `Очистить пары: ${addressedGameTitle(data.game?.title)} (исключения останутся)` }}
              </button>
              <button
                v-if="data.pairs.length"
                type="button"
                class="rounded-full border border-white/20 px-3 py-1 text-xs transition hover:bg-white/10 disabled:opacity-50"
                :disabled="busy"
                @click="copyLink(pairsPayload(), 'pairs', pairsCopyStatus(), pairsCopyStatus(true))"
              >
                {{ `Скопировать пары: ${addressedGameTitle(data.game?.title)}` }}
              </button>
            </div>
          </div>
          <p
            v-if="copyStatus.pairs"
            role="status"
            aria-live="polite"
            class="mt-2 text-xs"
            :class="copyStatusClass(copyStatus.pairs)"
          >
            {{ copyStatus.pairs }}
          </p>
          <ol class="mt-3 grid gap-2 text-sm opacity-80">
            <li v-for="pair in data.pairs" :key="pair.id" class="flex flex-wrap items-center gap-2">
              <span>Дарит: {{ participantName(pair.from_id) }}</span>
              <span>Получает: {{ participantName(pair.to_id) }}</span>
              <span v-if="pair.manual" class="opacity-50">(вручную)</span>
              <button
                v-if="!pair.revealed_at"
                type="button"
                class="rounded-full border border-white/20 px-2 py-0.5 text-xs transition hover:bg-white/10 disabled:opacity-50"
                :disabled="busy"
                @click="reveal(pair)"
              >
                Показать пару: {{ participantName(pair.from_id) }} дарит {{ participantName(pair.to_id) }}
              </button>
            </li>
            <li v-if="!data.pairs.length" class="opacity-50">
              Пары появятся после жеребьёвки. Нажмите «{{ drawButtonLabel }}», когда все участники будут готовы.
            </li>
          </ol>
          <p v-if="errors.pairs" role="alert" class="mt-2 text-sm text-rose-300">{{ errors.pairs }}</p>
        </div>
        <div v-else class="rounded-2xl border border-white/10 bg-white/5 p-5 text-sm opacity-70">
          <h2 class="font-bold">Пары</h2>
          <p class="mt-2">Пары станут известны в персональной ссылке-приглашении после раскрытия.</p>
        </div>
      </div>

      <div v-if="data.canManage" class="grid gap-4 lg:grid-cols-2">
        <div class="rounded-2xl border border-white/10 bg-white/5 p-5">
          <h2 class="font-bold">История</h2>
          <div class="mt-3 grid gap-2 sm:grid-cols-4">
            <label for="history-kind" class="grid gap-1 text-sm">
              <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Тип события</span>
              <select
                id="history-kind"
                v-model="historyKind"
                class="rounded-xl border border-white/15 px-3 py-2 text-sm outline-none"
              >
                <option value="all">Все</option>
                <option value="join">Участники</option>
                <option value="settings">Настройки</option>
                <option value="draw">Жеребьёвка</option>
                <option value="message">Сообщения</option>
              </select>
            </label>
            <label for="history-participant" class="grid gap-1 text-sm">
              <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Участник</span>
              <select
                id="history-participant"
                v-model="historyParticipant"
                class="rounded-xl border border-white/15 px-3 py-2 text-sm outline-none"
              >
                <option value="">Все участники</option>
                <option v-for="person in data.participants" :key="person.id" :value="person.id">
                  {{ person.name }}
                </option>
              </select>
            </label>
            <label for="history-period" class="grid gap-1 text-sm">
              <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Период</span>
              <select
                id="history-period"
                v-model="historyPeriod"
                class="rounded-xl border border-white/15 px-3 py-2 text-sm outline-none"
              >
                <option value="all">Всё время</option>
                <option value="1">За сутки</option>
                <option value="7">За 7 дней</option>
              </select>
            </label>
            <label for="history-search" class="grid gap-1 text-sm">
              <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Поиск по событиям</span>
              <input
                id="history-search"
                v-model="historySearch"
                type="text"
                maxlength="120"
                placeholder="Например, жеребьёвка"
                class="rounded-xl border border-white/15 px-3 py-2 text-sm outline-none placeholder:text-current/40 focus:border-white/40"
              />
            </label>
            <button
              type="button"
              class="self-end justify-self-start rounded-full border border-white/15 px-4 py-2 text-sm transition hover:border-white/40 hover:bg-white/10"
              @click="resetHistoryFilters"
            >
              Сбросить фильтры истории
            </button>
          </div>
          <ol class="mt-3 grid gap-2 text-sm opacity-70">
            <li v-for="item in filteredEvents" :key="item.id" class="flex flex-wrap gap-x-3">
              <span
                ><span class="font-semibold">Когда:</span>
                {{
                  formatDateTime(
                    item.created_at,
                    `Время события «${String(item.text || '').trim() || 'без названия'}» ${addressedGameTitle(data.game?.title)}`,
                  )
                }}</span
              >
              <span><span class="font-semibold">Событие:</span> {{ item.text }}</span>
              <span v-if="item.actor" class="opacity-60"
                ><span class="font-semibold">Инициатор:</span> {{ actorLabel(item.actor) }}</span
              >
            </li>
            <li v-if="!filteredEvents.length" class="opacity-50">
              Под выбранные условия событий пока нет. Попробуйте другой фильтр или период.
            </li>
          </ol>
        </div>
        <NotificationsPanel
          :game-id="gameToken"
          :game-token="gameToken"
          :game-title="data?.game?.title"
          title="Уведомления об изменениях"
          :show-names="true"
        />
      </div>

      <div v-if="data.canManage" class="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 class="font-bold">Массовые напоминания</h2>
        <p class="mt-1 text-sm opacity-60">
          До 1000 символов, выбранные получатели и один текст можно отправить тем же получателям только один раз
        </p>
        <form class="mt-4 grid gap-2" @submit.prevent="sendReminder">
          <label class="grid gap-1 text-sm">
            <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Текст напоминания</span>
            <textarea
              v-model="reminderBody"
              maxlength="1000"
              rows="3"
              placeholder="Напоминаю: обмен подарками 25 декабря"
              class="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none placeholder:text-current/40 focus:border-white/40"
            ></textarea>
          </label>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="grid min-w-48 flex-1 gap-1">
              <label class="grid gap-1 text-sm">
                <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Получатели напоминания</span>
                <select
                  v-model="reminderRecipients"
                  multiple
                  class="rounded-xl border border-white/15 px-3 py-2 text-sm outline-none"
                >
                  <option v-for="person in data.participants" :key="person.id" :value="person.id">
                    {{ person.name }} — {{ hasParticipantEmail(person) ? 'почта указана' : 'без почты' }}
                  </option>
                </select>
              </label>
              <p class="text-xs opacity-60">{{ reminderEligibilityHint }}</p>
            </div>
            <button
              type="button"
              class="rounded-full border border-white/20 px-4 py-2 text-xs opacity-70 transition hover:bg-white/10 disabled:opacity-50"
              :disabled="!selectedReminderEmails.length"
              @click="
                copyLink(
                  reminderEmailsPayload(),
                  'reminderEmails',
                  reminderEmailsCopyStatus(),
                  reminderEmailsCopyStatus(true),
                )
              "
            >
              {{ `Скопировать почты выбранных получателей: ${addressedGameTitle(data.game?.title)}` }}
            </button>
            <span class="text-xs opacity-60">{{ reminderRecipientSummary }}</span>
            <span class="text-xs opacity-60">{{ reminderBody.length }}/1000</span>
            <button
              type="submit"
              class="rounded-full px-5 py-2 text-sm font-bold transition hover:opacity-80 disabled:opacity-50"
              :style="{ background: preferences.theme.accent, color: '#0b1120' }"
              :disabled="busy || !reminderBody.trim() || !reminderRecipients.length"
            >
              {{ reminderSubmitLabel }}
            </button>
          </div>
          <p
            v-if="copyStatus.reminderEmails"
            role="status"
            aria-live="polite"
            class="text-xs"
            :class="copyStatusClass(copyStatus.reminderEmails)"
          >
            {{ copyStatus.reminderEmails }}
          </p>
        </form>
        <ul class="mt-3 grid gap-1 text-sm opacity-70">
          <li v-for="item in reminders" :key="item.id" class="flex flex-wrap gap-x-3">
            <span
              ><span class="font-semibold">Когда:</span>
              {{
                formatDateTime(
                  item.created_at,
                  `Время напоминания для ${addressedParticipantName(item.participant_name) || 'участника'} ${addressedGameTitle(data.game?.title)}`,
                )
              }}</span
            >
            <span><span class="font-semibold">Кому:</span> {{ item.participant_name }}</span>
            <span
              ><span class="font-semibold">Статус:</span>
              <span>{{ reminderStatus(item.status, item.participant_name, data.game?.title) }}</span></span
            >
            <span v-if="item.error" class="text-amber-300"
              ><span class="font-semibold">Причина:</span> {{ item.error }}</span
            >
          </li>
          <li v-if="!reminders.length" class="opacity-50">{{ emptyRemindersHint }}</li>
        </ul>
        <p v-if="errors.reminder" role="alert" class="mt-2 text-sm text-rose-300">{{ errors.reminder }}</p>
      </div>
    </div>
  </section>
</template>
