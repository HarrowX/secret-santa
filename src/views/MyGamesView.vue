<script setup>
import { computed, ref, useId } from 'vue'
import { useRouter } from 'vue-router'
import { api, clearRecoveryCodes, ensureSession, saveRecoveryCodes } from '../lib/api'
import { usePreferencesStore } from '../stores/preferences'
import ChatPanel from '../components/ChatPanel.vue'
import QuestionnaireForm from '../components/QuestionnaireForm.vue'

const recoveryCodesTitleId = useId()

const router = useRouter()
const preferences = usePreferencesStore()
const games = ref([])
const exchanges = ref([])
const gameSearch = ref('')
const questionsByGame = ref({})
const recipientByGame = ref({})
const user = ref(null)
const email = ref('')
const password = ref('')
const error = ref('')
const copyStatus = ref({})
const authError = ref('')
const loading = ref(true)
const authBusy = ref(false)
const authAction = ref('')
const recoveryCodes = ref([])
const recoveryCode = ref('')
const recoveryBusy = ref(false)
const emptyGamesHint = computed(() =>
  user.value?.email ? `В аккаунте ${user.value.email} пока нет игр.` : 'В этом кабинете пока нет игр.',
)
const filteredGames = computed(() => {
  const query = gameSearch.value.trim().toLocaleLowerCase('ru')
  if (!query) return games.value
  return games.value.filter((game) => {
    const title = String(game.название ?? '').trim() || 'эта игра'
    return title.toLocaleLowerCase('ru').includes(query)
  })
})
const noGameMatchesHint = computed(() => `В этом кабинете нет игр с названием «${gameSearch.value.trim()}».`)
const emptyExchangesHint = computed(() =>
  games.value.length
    ? 'В ваших играх пока нет пар: они появятся после жеребьёвки.'
    : 'Вы пока не участвуете в играх: здесь появятся пары после жеребьёвки.',
)
const recoverySubmitLabel = computed(() => {
  const suffix = recoveryCode.value.trim().slice(-4) || 'введите код'
  return recoveryBusy.value ? `Восстанавливаем доступ: код ••••${suffix}` : `Восстановить доступ: код ••••${suffix}`
})

function addressedGameTitle(title = '') {
  const gameTitle = String(title || '').trim()
  return gameTitle ? `в игре «${gameTitle}»` : 'в этой игре'
}

function addressedGameSentence(title = '') {
  const addressed = addressedGameTitle(title)
  return `${addressed.charAt(0).toUpperCase()}${addressed.slice(1)}`
}

function gameBudgetText(game) {
  const addressed = addressedGameSentence(game.название)
  return (
    String(game?.бюджет || '').trim() ||
    `Бюджет ${addressed.charAt(0).toLowerCase()}${addressed.slice(1)} пока не задан.`
  )
}

function gameExchangeDateText(game) {
  const addressed = addressedGameSentence(game.название)
  return (
    String(game?.датаОбмена || '').trim() ||
    `Дата обмена ${addressed.charAt(0).toLowerCase()}${addressed.slice(1)} пока не задана.`
  )
}

function normalizeAnswers(data) {
  const rows = data?.ответы
  if (!Array.isArray(rows)) return []
  return rows.map((item) => ({
    question_id: item.номерВопроса,
    value: item.ответ ?? '',
  }))
}

function recipientCard(exchange) {
  const data = recipientByGame.value[exchange.номер]
  return data?.участник ?? null
}

function recipientAnswers(exchange) {
  return normalizeAnswers(recipientByGame.value[exchange.номер])
}

function recipientHiddenHint(exchange) {
  return `${addressedGameSentence(exchange.название)} получатель станет известен после раскрытия пары.`
}

function recipientRevealedLabel(exchange) {
  const name = String(exchange.имяПолучателя || '').trim()
  return name ? `Вы дарите: ${name}` : `Имя получателя ${addressedGameTitle(exchange.название)} пока не указано.`
}

async function loadRecipientData() {
  const revealed = exchanges.value.filter((item) => item.датаРаскрытия && item.кодПриглашения)
  await Promise.all(
    revealed.map(async (exchange) => {
      try {
        const [questions, recipient] = await Promise.all([
          api.games.questions(exchange.номер, exchange.кодПриглашения, exchange.кодИгры),
          api.games.recipientAnswers(exchange.номер, exchange.кодПриглашения, exchange.кодИгры),
        ])
        questionsByGame.value[exchange.номер] = questions
        recipientByGame.value[exchange.номер] = recipient
      } catch {
        questionsByGame.value[exchange.номер] = []
        recipientByGame.value[exchange.номер] = null
      }
    }),
  )
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const session = await ensureSession()
    user.value = session.user
    recoveryCodes.value = session.recoveryCodes
    email.value = session.user?.email ?? email.value
    ;[games.value, exchanges.value] = await Promise.all([api.me.games(), api.me.exchanges()])
    questionsByGame.value = {}
    recipientByGame.value = {}
    await loadRecipientData()
  } catch (requestError) {
    error.value = requestError.message
  } finally {
    loading.value = false
  }
}

async function register() {
  authBusy.value = true
  authAction.value = 'register'
  authError.value = ''
  try {
    await api.auth.register({ email: email.value, password: password.value })
    clearRecoveryCodes()
    password.value = ''
    await load()
  } catch (requestError) {
    authError.value = requestError.message
  } finally {
    authBusy.value = false
    authAction.value = ''
  }
}

async function login() {
  authBusy.value = true
  authAction.value = 'login'
  authError.value = ''
  try {
    await api.auth.login({ email: email.value, password: password.value })
    clearRecoveryCodes()
    password.value = ''
    await load()
  } catch (requestError) {
    authError.value = requestError.message
  } finally {
    authBusy.value = false
    authAction.value = ''
  }
}

async function recoverAccess() {
  recoveryBusy.value = true
  authError.value = ''
  try {
    const response = await api.auth.recover(recoveryCode.value.trim())
    saveRecoveryCodes(response.recoveryCodes)
    recoveryCode.value = ''
    await load()
  } catch (requestError) {
    authError.value = requestError.message
  } finally {
    recoveryBusy.value = false
  }
}

async function logout() {
  await api.auth.logout()
  clearRecoveryCodes()
  await load()
}

function statusClass(message) {
  return message.startsWith('Не удалось') ? 'text-rose-300' : 'text-emerald-300'
}

async function copyToClipboard(value, key, successMessage, failureMessage) {
  try {
    await navigator.clipboard.writeText(value)
    copyStatus.value[key] = successMessage
  } catch {
    copyStatus.value[key] = failureMessage
  }
}

function copyLink(value, key, title) {
  return copyToClipboard(
    value,
    `link:${key}`,
    `Ссылка на игру скопирована: ${title}`,
    `Не удалось скопировать ссылку на игру: ${title}`,
  )
}

function copyCode(value) {
  return copyToClipboard(
    value,
    `code:${value}`,
    'Код восстановления скопирован',
    'Не удалось скопировать код восстановления',
  )
}

function gameUrl(game) {
  return `${window.location.origin}/game/${game.кодИгры}`
}

function roleLabel(role, gameTitle) {
  if (role === 'owner') return 'создатель'
  if (role === 'organizer') return 'организатор'
  if (role === 'participant') return 'участник'
  const title = String(gameTitle || '').trim()
  return title ? `Роль в игре «${title}» пока не указана.` : 'Роль в этой игре пока не указана.'
}

function chatContacts(exchange) {
  if (!exchange.датаРаскрытия) return []
  const contacts = []
  if (exchange.номерПолучателя) {
    contacts.push({
      id: exchange.номерПолучателя,
      name: exchange.имяПолучателя ?? '',
      direction: 'receiver',
    })
  }
  const santaId = exchange.sender_id ?? exchange.giver_id ?? exchange.from_id
  if (santaId) contacts.push({ id: santaId, name: '', direction: 'santa' })
  return contacts
}

load()
</script>

<template>
  <section class="mx-auto max-w-5xl px-5 py-12">
    <p class="text-xs font-semibold uppercase tracking-[0.3em] opacity-60">Личный кабинет</p>
    <h1 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Мои игры и обмены</h1>

    <div class="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-bold">Профиль</h2>
          <p class="mt-1 text-sm opacity-60">
            {{ user?.email ? `Вы вошли как ${user.email}` : 'Без регистрации: ваши игры доступны в этом браузере.' }}
          </p>
        </div>
        <button
          v-if="user?.email"
          type="button"
          class="rounded-full border border-white/20 px-4 py-2 text-sm transition hover:bg-white/10"
          @click="logout"
        >
          Выйти из аккаунта: {{ user?.email || 'этот аккаунт' }}
        </button>
      </div>
      <form v-if="!user?.email" class="mt-4 grid gap-2 sm:grid-cols-[2fr_1fr_auto_auto]" @submit.prevent="register">
        <label class="grid gap-1 text-sm">
          <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Почта</span>
          <input
            v-model="email"
            type="email"
            required
            maxlength="160"
            placeholder="name@example.com"
            class="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none focus:border-white/40"
          />
        </label>
        <label class="grid gap-1 text-sm">
          <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Пароль</span>
          <input
            v-model="password"
            type="password"
            required
            minlength="6"
            maxlength="200"
            placeholder="Например, СинийЗонт2026"
            class="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none focus:border-white/40"
          />
        </label>
        <button
          type="submit"
          class="rounded-xl px-4 py-2 text-sm font-bold transition hover:opacity-80 disabled:opacity-50"
          :style="{ background: preferences.theme.accent, color: '#0b1120' }"
          :disabled="authBusy"
        >
          {{
            authAction === 'register'
              ? `Создаём аккаунт: ${email.trim() || 'сначала введите почту'}`
              : `Зарегистрироваться: ${email.trim() || 'сначала введите почту'}`
          }}
        </button>
        <button
          type="button"
          class="rounded-xl border border-white/20 px-4 py-2 text-sm transition hover:bg-white/10 disabled:opacity-50"
          :disabled="authBusy || !email || !password"
          @click="login"
        >
          {{
            authAction === 'login'
              ? `Входим: ${email.trim() || 'сначала введите почту'}`
              : `Войти: ${email.trim() || 'сначала введите почту'}`
          }}
        </button>
      </form>
      <p v-if="authError" role="alert" class="mt-2 text-sm text-rose-300">{{ authError }}</p>
      <section
        v-if="!user?.email && !user?.has_password && recoveryCodes.length"
        :aria-labelledby="recoveryCodesTitleId"
        class="mt-4 rounded-xl border border-white/15 bg-white/5 p-4"
      >
        <h3 :id="recoveryCodesTitleId" class="font-bold">Код восстановления</h3>
        <p class="mt-1 text-sm opacity-60">
          Сохраните код: он вернёт доступ к играм в другом браузере. Код одноразовый — после восстановления появится
          новый.
        </p>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <div v-for="code in recoveryCodes" :key="code" class="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
            <div class="flex items-center justify-between gap-2">
              <code class="text-sm font-semibold tracking-widest">{{ code }}</code>
              <button
                type="button"
                class="text-xs underline opacity-70 transition hover:opacity-100"
                @click="copyCode(code)"
              >
                Скопировать код восстановления: ••••{{ code.trim().slice(-4) }}
              </button>
            </div>
            <p
              v-if="copyStatus[`code:${code}`]"
              role="status"
              aria-live="polite"
              class="mt-1 text-xs"
              :class="statusClass(copyStatus[`code:${code}`])"
            >
              {{ copyStatus[`code:${code}`] }}
            </p>
          </div>
        </div>
      </section>
    </div>

    <form class="mt-4 rounded-2xl border border-white/10 bg-white/5 p-5" @submit.prevent="recoverAccess">
      <h2 class="font-bold">Восстановить доступ</h2>
      <p class="mt-1 text-sm opacity-60">Введите сохранённый код, чтобы вернуться к своим играм.</p>
      <div class="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
        <label class="grid gap-1 text-sm">
          <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Код восстановления</span>
          <input
            v-model="recoveryCode"
            type="text"
            required
            maxlength="40"
            placeholder="Например, A1B2C3D4E5F60718293A4B5C6D7E8F90"
            class="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none focus:border-white/40"
          />
        </label>
        <button
          type="submit"
          class="rounded-xl px-4 py-2 text-sm font-bold transition hover:opacity-80 disabled:opacity-50"
          :style="{ background: preferences.theme.accent, color: '#0b1120' }"
          :disabled="recoveryBusy || !recoveryCode.trim()"
        >
          {{ recoverySubmitLabel }}
        </button>
      </div>
    </form>

    <p v-if="loading" class="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6 text-sm opacity-70">
      Загружаем кабинет…
    </p>
    <p
      v-else-if="error"
      role="alert"
      class="mt-8 rounded-2xl border border-rose-400/30 bg-rose-500/10 p-6 text-sm text-rose-200"
    >
      {{ error }}
    </p>

    <div v-else class="mt-8 grid gap-4">
      <div class="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 class="font-bold">Игры</h2>
        <label class="mt-3 grid gap-1 text-sm">
          <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Поиск по названию игры</span>
          <input
            v-model="gameSearch"
            type="text"
            maxlength="120"
            placeholder="Например, Браузерная игра"
            class="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none focus:border-white/40"
          />
        </label>
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <div
            v-for="game in filteredGames"
            :key="game.номер"
            class="rounded-xl border border-white/15 bg-white/5 p-4 transition hover:bg-white/10"
          >
            <button
              type="button"
              class="flex w-full items-center justify-between gap-2 text-left"
              @click="router.push(`/game/${game.кодИгры}`)"
            >
              Открыть игру {{ game.название }}
            </button>
            <span class="text-xs opacity-60">{{ roleLabel(game.роль, game.название) }}</span>
            <p class="mt-1 text-xs opacity-60">{{ gameBudgetText(game) }} · {{ gameExchangeDateText(game) }}</p>
            <button
              v-if="game.кодИгры"
              type="button"
              class="mt-2 text-xs underline opacity-70 transition hover:opacity-100"
              @click="copyLink(gameUrl(game), game.номер, game.название)"
            >
              Скопировать ссылку на игру {{ game.название }}
            </button>
            <p
              v-if="copyStatus[`link:${game.номер}`]"
              role="status"
              aria-live="polite"
              class="mt-1 text-xs"
              :class="statusClass(copyStatus[`link:${game.номер}`])"
            >
              {{ copyStatus[`link:${game.номер}`] }}
            </p>
          </div>
          <p v-if="!games.length" class="text-sm opacity-50">
            <span>{{ emptyGamesHint }}</span>
            <RouterLink to="/new" class="underline">Создайте первую игру</RouterLink>.
          </p>
          <p v-else-if="!filteredGames.length" class="text-sm opacity-50">{{ noGameMatchesHint }}</p>
        </div>
      </div>

      <div class="rounded-2xl border border-white/10 bg-white/5 p-5">
        <h2 class="font-bold">Мой обмен</h2>
        <div class="mt-3 grid gap-3 sm:grid-cols-2">
          <div
            v-for="exchange in exchanges"
            :key="exchange.номер"
            class="rounded-xl border border-white/10 bg-white/5 p-4 text-sm"
          >
            <p class="text-xs uppercase tracking-widest opacity-50">{{ exchange.название }}</p>
            <p v-if="!exchange.датаРаскрытия" class="mt-2 font-bold" :style="{ color: preferences.theme.accent }">
              {{ recipientHiddenHint(exchange) }}
            </p>
            <template v-else>
              <p class="mt-2 font-bold" :style="{ color: preferences.theme.accent }">
                {{ recipientRevealedLabel(exchange) }}
              </p>
              <p v-if="exchange.желания" class="mt-2 opacity-80">Желания: {{ exchange.желания }}</p>
              <p v-if="exchange.адрес" class="mt-1 opacity-80">Адрес: {{ exchange.адрес }}</p>
              <p v-if="exchange.заметки" class="mt-1 opacity-80">Заметки: {{ exchange.заметки }}</p>
              <div v-if="recipientCard(exchange)" class="mt-3 grid gap-1 opacity-75">
                <p v-if="recipientCard(exchange).желания">Желания в анкете: {{ recipientCard(exchange).желания }}</p>
                <p v-if="recipientCard(exchange).адрес">Адрес в анкете: {{ recipientCard(exchange).адрес }}</p>
              </div>
              <div v-if="recipientAnswers(exchange).length" class="mt-3">
                <p class="text-xs font-semibold uppercase tracking-widest opacity-60">Анкета получателя</p>
                <div class="mt-2">
                  <QuestionnaireForm
                    :questions="questionsByGame[exchange.номер] ?? []"
                    :answers="recipientAnswers(exchange)"
                    :accent="preferences.theme.accent"
                    :editable="false"
                    :game-title="exchange.название"
                  />
                </div>
              </div>
              <ChatPanel
                v-if="exchange.кодПриглашения"
                :game-token="exchange.кодИгры"
                :invite-token="exchange.кодПриглашения"
                :contacts="chatContacts(exchange)"
                :initial-to-id="exchange.номерПолучателя"
                :game-title="exchange.название"
                :accent="preferences.theme.accent"
              />
            </template>
          </div>
          <p v-if="!exchanges.length" class="text-sm opacity-50">{{ emptyExchangesHint }}</p>
        </div>
      </div>
    </div>
  </section>
</template>
