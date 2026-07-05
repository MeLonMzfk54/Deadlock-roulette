<script setup lang="ts">
import type { RouletteItem } from '../types/deadlock'
import { SLOT_COLORS } from '../types/deadlock'

defineProps<{
  items: RouletteItem[]
  heroName?: string
  isSpinning: boolean
}>()

defineEmits<{
  remove: [item: RouletteItem]
}>()
</script>

<template>
  <section class="rounded-xl border border-dl-border bg-dl-panel/60 p-4">
    <h3 class="text-sm font-bold uppercase tracking-wider text-dl-muted">
      В колесе
      <span v-if="heroName" class="text-dl-accent"> — {{ heroName }}</span>
      <span class="ml-1 text-dl-accent">({{ items.length }})</span>
    </h3>

    <div
      v-if="items.length === 0"
      class="mt-3 py-6 text-center text-sm text-dl-muted"
    >
      Выберите предметы из каталога
    </div>

    <ul
      v-else
      class="mt-3 flex max-h-40 flex-wrap gap-2 overflow-y-auto"
    >
      <li
        v-for="item in items"
        :key="item.id"
        class="group relative flex items-center gap-2 rounded-lg border border-dl-border bg-dl-bg/80 py-1.5 pl-1.5 pr-8"
      >
        <img
          :src="item.image"
          :alt="item.name"
          class="h-8 w-8 object-contain"
          crossorigin="anonymous"
        />
        <span class="max-w-[120px] truncate text-xs font-semibold">{{ item.name }}</span>
        <span
          class="h-1.5 w-1.5 shrink-0 rounded-full"
          :style="{ background: SLOT_COLORS[item.slotType] }"
        />
        <button
          type="button"
          class="absolute right-1 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-dl-muted transition hover:bg-red-950/50 hover:text-red-400 disabled:opacity-40"
          :disabled="isSpinning"
          aria-label="Убрать"
          @click="$emit('remove', item)"
        >
          ×
        </button>
      </li>
    </ul>
  </section>
</template>
