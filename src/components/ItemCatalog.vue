<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ItemSlotType, RouletteItem } from '../types/deadlock'
import { SLOT_COLORS, SLOT_LABELS } from '../types/deadlock'
import ItemCard from './ItemCard.vue'

const props = defineProps<{
  itemsBySlot: Record<ItemSlotType, RouletteItem[]>
  activeTab: ItemSlotType
  loading: boolean
  error: string | null
  isOnWheel: (item: RouletteItem) => boolean
  isSpinning: boolean
}>()

const emit = defineEmits<{
  'update:activeTab': [tab: ItemSlotType]
  toggle: [item: RouletteItem]
}>()

const tabs: ItemSlotType[] = ['weapon', 'vitality', 'spirit']

const currentItems = computed(() => props.itemsBySlot[props.activeTab] ?? [])

const search = ref('')

const filteredItems = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return currentItems.value
  return currentItems.value.filter((i) => i.name.toLowerCase().includes(q))
})

</script>

<template>
  <section class="flex h-full flex-col rounded-xl border border-dl-border bg-dl-panel/60 backdrop-blur-sm">
    <header class="border-b border-dl-border p-4">
      <h2 class="text-lg font-bold tracking-wide text-dl-accent">Предметы Deadlock</h2>
      <p class="mt-1 text-xs text-dl-muted">Клик — добавить / убрать с колеса</p>

      <div class="mt-4 flex gap-1 rounded-lg bg-dl-bg p-1">
        <button
          v-for="tab in tabs"
          :key="tab"
          type="button"
          class="flex-1 rounded-md px-3 py-2 text-sm font-semibold uppercase tracking-wide transition-all"
          :class="
            activeTab === tab
              ? 'text-dl-bg shadow-md'
              : 'text-dl-muted hover:text-dl-accent'
          "
          :style="
            activeTab === tab
              ? { background: SLOT_COLORS[tab], color: '#0a0c10' }
              : {}
          "
          @click="emit('update:activeTab', tab)"
        >
          {{ SLOT_LABELS[tab] }}
        </button>
      </div>

      <input
        v-model="search"
        type="search"
        placeholder="Поиск предмета…"
        class="mt-3 w-full rounded-lg border border-dl-border bg-dl-bg px-3 py-2 text-sm text-dl-accent placeholder:text-dl-muted focus:border-dl-spirit focus:outline-none"
      />
    </header>

    <div class="relative min-h-0 flex-1 overflow-y-auto p-4">
      <div
        v-if="loading"
        class="flex h-40 items-center justify-center text-dl-muted"
      >
        <span class="animate-pulse">Загрузка из API…</span>
      </div>

      <div
        v-else-if="error"
        class="rounded-lg border border-red-900/50 bg-red-950/30 p-4 text-sm text-red-300"
      >
        {{ error }}
      </div>

      <div
        v-else-if="filteredItems.length === 0"
        class="py-8 text-center text-sm text-dl-muted"
      >
        Ничего не найдено
      </div>

      <div
        v-else
        class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
      >
        <ItemCard
          v-for="item in filteredItems"
          :key="item.id"
          :item="item"
          :selected="isOnWheel(item)"
          :disabled="isSpinning"
          @click="emit('toggle', item)"
        />
      </div>
    </div>

    <footer class="border-t border-dl-border px-4 py-2 text-center text-[10px] text-dl-muted">
      Данные:
      <a
        href="https://assets.deadlock-api.com"
        target="_blank"
        rel="noopener noreferrer"
        class="text-dl-spirit hover:underline"
      >deadlock-api.com</a>
    </footer>
  </section>
</template>
