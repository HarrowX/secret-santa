<script setup>
import { ref, useId, watch } from 'vue'

const props = defineProps({
  questions: {
    type: Array,
    default: () => [],
  },
  answers: {
    type: Array,
    default: () => [],
  },
  editable: {
    type: Boolean,
    default: false,
  },
  busy: Boolean,
  accent: String,
  gameTitle: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['save'])

const formId = useId()

const values = ref({})
const errors = ref({})

function toArray(value) {
  if (Array.isArray(value)) return value.map(String)
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

watch(
  () => [props.questions, props.answers],
  () => {
    const next = {}
    for (const answer of props.answers) {
      const questionId = answer.номерВопроса ?? answer.question_id
      next[questionId] = answer.ответ ?? answer.value ?? ''
    }
    for (const question of props.questions) {
      if (next[question.номер] === undefined) next[question.номер] = question.тип === 'multi' ? [] : ''
      else if (question.тип === 'multi') next[question.номер] = toArray(next[question.номер])
      else if (Array.isArray(next[question.номер])) next[question.номер] = next[question.номер].join(', ')
    }
    values.value = next
    errors.value = {}
  },
  { immediate: true, deep: true },
)

function options(question) {
  return Array.isArray(question.варианты) ? question.варианты.map(String) : []
}

function addressedQuestionLabel(gameTitle = '') {
  const title = String(gameTitle || '').trim()
  return title ? `Вопрос в игре «${title}» без названия` : 'Вопрос в этой игре без названия'
}

function questionLabel(question, gameTitle = '') {
  const title = String(question.название || '').trim()
  return `${title || addressedQuestionLabel(gameTitle)}${question.обязательно ? ' (обязательно)' : ''}`
}

function addressedGameTitle(gameTitle = '') {
  const title = String(gameTitle || '').trim()
  return title ? `в игре «${title}»` : 'в этой игре'
}

function errorId(questionId) {
  return `${formId}-question-${questionId}-error`
}

function checked(questionId, option) {
  return toArray(values.value[questionId]).includes(option)
}

function toggle(questionId, option) {
  const current = toArray(values.value[questionId])
  values.value[questionId] = current.includes(option) ? current.filter((item) => item !== option) : [...current, option]
  delete errors.value[questionId]
}

function isEmpty(question) {
  if (question.тип === 'multi') return !toArray(values.value[question.номер]).length
  return !String(values.value[question.номер] ?? '').trim()
}

function validate() {
  const next = {}
  for (const question of props.questions) {
    if (question.обязательно && isEmpty(question)) {
      next[question.номер] = `Ответьте на обязательный вопрос: ${questionLabel(question, props.gameTitle)}`
    }
  }
  errors.value = next
  return !Object.keys(next).length
}

function save() {
  if (!props.editable || props.busy || !validate()) return
  emit(
    'save',
    props.questions.map((question) => ({
      questionId: question.номер,
      value:
        question.тип === 'multi'
          ? toArray(values.value[question.номер]).join(', ')
          : String(values.value[question.номер] ?? ''),
    })),
  )
}
</script>

<template>
  <form v-if="questions.length" data-testid="questionnaire-form" class="grid gap-3" @submit.prevent="save">
    <div v-for="question in questions" :key="question.номер" class="grid gap-1 text-sm">
      <label v-if="question.тип !== 'multi'" :for="`${formId}-question-${question.номер}`" class="font-semibold">{{
        questionLabel(question, gameTitle)
      }}</label>
      <span v-if="question.подсказка" class="text-xs opacity-50">{{ question.подсказка }}</span>
      <span v-if="['single', 'multi'].includes(question.тип)" class="text-xs opacity-50">
        Выберите вариант: {{ questionLabel(question, gameTitle) }}.
      </span>

      <input
        v-if="question.тип === 'number'"
        :id="`${formId}-question-${question.номер}`"
        v-model="values[question.номер]"
        type="number"
        :aria-invalid="Boolean(errors[question.номер])"
        :aria-describedby="errors[question.номер] ? errorId(question.номер) : undefined"
        class="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none focus:border-white/40 disabled:opacity-60"
        :class="errors[question.номер] ? 'border-rose-400' : ''"
        :disabled="!editable || busy"
      />
      <select
        v-else-if="question.тип === 'boolean'"
        :id="`${formId}-question-${question.номер}`"
        v-model="values[question.номер]"
        :aria-invalid="Boolean(errors[question.номер])"
        :aria-describedby="errors[question.номер] ? errorId(question.номер) : undefined"
        class="rounded-xl border border-white/15 px-4 py-2 text-sm outline-none focus:border-white/40 disabled:opacity-60"
        :class="errors[question.номер] ? 'border-rose-400' : ''"
        :disabled="!editable || busy"
      >
        <option value="">Не выбрано</option>
        <option value="да">Да</option>
        <option value="нет">Нет</option>
      </select>
      <select
        v-else-if="question.тип === 'single'"
        :id="`${formId}-question-${question.номер}`"
        v-model="values[question.номер]"
        :aria-invalid="Boolean(errors[question.номер])"
        :aria-describedby="errors[question.номер] ? errorId(question.номер) : undefined"
        class="rounded-xl border border-white/15 px-4 py-2 text-sm outline-none focus:border-white/40 disabled:opacity-60"
        :class="errors[question.номер] ? 'border-rose-400' : ''"
        :disabled="!editable || busy"
      >
        <option value="">Не выбрано</option>
        <option v-for="option in options(question)" :key="option" :value="option">{{ option }}</option>
      </select>
      <fieldset
        v-else-if="question.тип === 'multi'"
        role="group"
        :aria-invalid="Boolean(errors[question.номер])"
        :aria-describedby="errors[question.номер] ? errorId(question.номер) : undefined"
        class="flex flex-wrap gap-2 rounded-xl border border-white/10 p-2"
      >
        <legend class="font-semibold">{{ questionLabel(question, gameTitle) }}</legend>
        <label
          v-for="option in options(question)"
          :key="option"
          class="flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 text-xs transition"
          :class="checked(question.номер, option) ? 'border-transparent' : 'border-white/20 opacity-70'"
          :style="checked(question.номер, option) ? { background: accent, color: '#0b1120' } : {}"
        >
          <input
            type="checkbox"
            class="h-3.5 w-3.5"
            :checked="checked(question.номер, option)"
            :disabled="!editable || busy"
            @change="toggle(question.номер, option)"
          />
          {{ option }}
        </label>
        <span v-if="!options(question).length" class="text-xs opacity-50"
          >Варианты не заданы: {{ questionLabel(question, gameTitle) }}.</span
        >
      </fieldset>
      <input
        v-else
        :id="`${formId}-question-${question.номер}`"
        v-model="values[question.номер]"
        type="text"
        maxlength="2000"
        :aria-invalid="Boolean(errors[question.номер])"
        :aria-describedby="errors[question.номер] ? errorId(question.номер) : undefined"
        class="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none placeholder:text-current/40 focus:border-white/40 disabled:opacity-60"
        :class="errors[question.номер] ? 'border-rose-400' : ''"
        :disabled="!editable || busy"
      />
      <p v-if="errors[question.номер]" :id="errorId(question.номер)" role="alert" class="text-xs text-rose-300">
        {{ errors[question.номер] }}
      </p>
    </div>
    <button
      v-if="editable"
      type="submit"
      class="rounded-full px-5 py-2 text-sm font-bold transition hover:opacity-80 disabled:opacity-50"
      :style="{ background: accent, color: '#0b1120' }"
      :disabled="busy"
    >
      Сохранить ответы: Вопросы {{ addressedGameTitle(gameTitle) }}
    </button>
  </form>
  <p v-else class="text-sm opacity-50">Организатор ещё не добавил вопросы {{ addressedGameTitle(gameTitle) }}.</p>
</template>
