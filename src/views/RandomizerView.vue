<script setup>
import { computed, ref } from 'vue'
import { api } from '../lib/api'
import { plural } from '../lib/plural.js'
import { usePreferencesStore } from '../stores/preferences'

const preferences = usePreferencesStore()
const names = ref('')
const pairs = ref([])
const error = ref('')
const copyStatus = ref('')
const busy = ref(false)
const pairCountLabel = computed(() => plural(pairs.value.length, ['пара', 'пары', 'пар']))
const randomizerNames = computed(() => {
  const seen = new Set()
  return names.value
    .split(/[,\n]/)
    .map((name) => name.trim())
    .filter((name) => {
      const key = name.toLocaleLowerCase('ru')
      if (!name || seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, 100)
})
const randomizerDrawLabel = computed(() => {
  const label = randomizerNames.value.join(', ') || 'введите имена через запятую или с новой строки'
  return busy.value ? `Проводим жеребьёвку: ${label}` : `Провести жеребьёвку: ${label}`
})

async function draw() {
  busy.value = true
  error.value = ''
  copyStatus.value = ''
  pairs.value = []
  try {
    pairs.value = await api.randomizer.draw(names.value)
  } catch (requestError) {
    error.value = requestError.message
  } finally {
    busy.value = false
  }
}

async function copyResult() {
  const text = pairs.value.map((pair) => `Дарит: ${pair.from}; Получает: ${pair.to}`).join('\n')
  try {
    await navigator.clipboard.writeText(text)
    copyStatus.value = `Пары скопированы: ${pairCountLabel.value}`
  } catch {
    copyStatus.value = `Не удалось скопировать пары: ${pairCountLabel.value}`
  }
}
</script>

<template>
  <section class="mx-auto max-w-3xl px-5 py-12">
    <p class="text-xs font-semibold uppercase tracking-[0.3em] opacity-60">Без регистрации</p>
    <h1 class="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Быстрая жеребьёвка</h1>
    <p class="mt-2 text-sm opacity-60">До 100 имён через запятую или с новой строки</p>

    <div class="mt-8 rounded-2xl border border-white/10 bg-white/5 p-5">
      <form class="grid gap-3" @submit.prevent="draw">
        <label class="grid gap-1 text-sm">
          <span class="text-xs font-semibold uppercase tracking-widest opacity-60">Имена участников</span>
          <textarea
            v-model="names"
            rows="8"
            maxlength="5000"
            placeholder="Аня, Борис, Вика"
            class="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm outline-none placeholder:text-current/40 focus:border-white/40"
          ></textarea>
        </label>
        <button
          type="submit"
          class="rounded-full px-5 py-2.5 text-sm font-bold transition hover:opacity-80 disabled:opacity-50"
          :style="{ background: preferences.theme.accent, color: '#0b1120' }"
          :disabled="busy || !names.trim()"
        >
          {{ randomizerDrawLabel }}
        </button>
      </form>
      <p v-if="error" role="alert" class="mt-3 text-sm text-rose-300">{{ error }}</p>

      <div v-if="pairs.length" class="mt-5">
        <div class="flex items-center justify-between gap-3">
          <h2 class="font-bold">Пары</h2>
          <button
            type="button"
            class="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold transition hover:bg-white/10"
            @click="copyResult"
          >
            Скопировать пары: {{ pairCountLabel }}
          </button>
        </div>
        <p
          v-if="copyStatus"
          role="status"
          aria-live="polite"
          class="mt-2 text-xs"
          :class="copyStatus.startsWith('Не удалось') ? 'text-rose-300' : 'text-emerald-300'"
        >
          {{ copyStatus }}
        </p>
        <ol class="mt-3 grid gap-2 text-sm">
          <li
            v-for="(pair, index) in pairs"
            :key="index"
            class="rounded-xl border border-white/10 bg-white/5 px-4 py-2"
          >
            Дарит: {{ pair.from }}; Получает: {{ pair.to }}
          </li>
        </ol>
      </div>
    </div>
  </section>
</template>
