<script setup lang="ts">
import type { SpinResult } from '../types/deadlock'
import { SLOT_COLORS } from '../types/deadlock'

defineProps<{
  history: SpinResult[]
}>()

defineEmits<{
  clear: []
}>()

function formatTime(ts: number): string {
  return new Date(ts).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}
</script>

<template>
  <section class="rounded-xl border border-dl-border bg-dl-panel/60 p-4">
    <div class="flex items-center justify-between">
      <h3 class="text-sm font-bold uppercase tracking-wider text-dl-muted">
        История выпадений
      </h3>
      <button
        v-if="history.length"
        type="button"
        class="text-xs text-dl-muted transition hover:text-red-400"
        @click="$emit('clear')"
      >
        Очистить
      </button>
    </div>

    <div
      v-if="history.length === 0"
      class="mt-3 py-6 text-center text-sm text-dl-muted"
    >
      Пока пусто — запустите рулетку
    </div>

    <ul
      v-else
      class="mt-3 max-h-52 space-y-2 overflow-y-auto"
    >
      <li
        v-for="entry in history"
        :key="entry.id"
        class="flex items-center gap-3 rounded-lg border border-dl-border bg-dl-bg/60 px-3 py-2"
      >
        <img
          :src="entry.item.image"
          :alt="entry.item.name"
          class="h-10 w-10 object-contain"
          crossorigin="anonymous"
        />
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold">{{ entry.item.name }}</p>
          <p class="text-[10px] text-dl-muted">
            {{ entry.heroName }} · {{ formatTime(entry.timestamp) }}
          </p>
        </div>
        <span
          class="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-mono uppercase"
          :style="{
            color: SLOT_COLORS[entry.item.slotType],
            background: `${SLOT_COLORS[entry.item.slotType]}22`,
          }"
        >
          {{ entry.item.slotType }}
        </span>
      </li>
    </ul>
  </section>
</template>
