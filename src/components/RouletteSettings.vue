<script setup lang="ts">
import { ref } from 'vue'
import type { RouletteSettings } from '../types/deadlock'

defineProps<{
  settings: RouletteSettings
  canShuffle: boolean
  isSpinning: boolean
}>()

const emit = defineEmits<{
  update: [patch: Partial<RouletteSettings>]
  shuffle: []
}>()

const expanded = ref(false)

function patch(field: keyof RouletteSettings, value: number) {
  emit('update', { [field]: value })
}
</script>

<template>
  <section class="rounded-xl border border-dl-border bg-dl-panel/60">
    <button
      type="button"
      class="flex w-full items-center justify-between px-4 py-3 text-sm font-bold uppercase tracking-wider text-dl-muted transition hover:text-dl-accent"
      @click="expanded = !expanded"
    >
      <span>Настройки рулетки</span>
      <span class="text-dl-muted">{{ expanded ? '▲' : '▼' }}</span>
    </button>

    <div
      v-show="expanded"
      class="space-y-4 border-t border-dl-border px-4 pb-4 pt-3"
    >
      <label class="block">
        <span class="text-xs text-dl-muted">Длительность вращения (мс)</span>
        <div class="mt-1 flex items-center gap-3">
          <input
            type="range"
            min="1500"
            max="8000"
            step="100"
            class="flex-1 accent-dl-weapon"
            :value="settings.spinDurationMs"
            @input="patch('spinDurationMs', Number(($event.target as HTMLInputElement).value))"
          />
          <input
            type="number"
            min="1500"
            max="8000"
            step="100"
            class="w-20 rounded border border-dl-border bg-dl-bg px-2 py-1 text-sm text-dl-accent"
            :value="settings.spinDurationMs"
            @change="patch('spinDurationMs', Number(($event.target as HTMLInputElement).value))"
          />
        </div>
      </label>

      <div class="grid grid-cols-2 gap-3">
        <label class="block">
          <span class="text-xs text-dl-muted">Мин. оборотов</span>
          <input
            type="number"
            min="3"
            max="10"
            class="mt-1 w-full rounded border border-dl-border bg-dl-bg px-2 py-1 text-sm text-dl-accent"
            :value="settings.extraSpinsMin"
            @change="patch('extraSpinsMin', Number(($event.target as HTMLInputElement).value))"
          />
        </label>
        <label class="block">
          <span class="text-xs text-dl-muted">Макс. оборотов</span>
          <input
            type="number"
            min="3"
            max="12"
            class="mt-1 w-full rounded border border-dl-border bg-dl-bg px-2 py-1 text-sm text-dl-accent"
            :value="settings.extraSpinsMax"
            @change="patch('extraSpinsMax', Number(($event.target as HTMLInputElement).value))"
          />
        </label>
      </div>

      <label class="block">
        <span class="text-xs text-dl-muted">Задержка удаления предмета (мс)</span>
        <div class="mt-1 flex items-center gap-3">
          <input
            type="range"
            min="0"
            max="5000"
            step="100"
            class="flex-1 accent-dl-spirit"
            :value="settings.removeDelayMs"
            @input="patch('removeDelayMs', Number(($event.target as HTMLInputElement).value))"
          />
          <input
            type="number"
            min="0"
            max="5000"
            step="100"
            class="w-20 rounded border border-dl-border bg-dl-bg px-2 py-1 text-sm text-dl-accent"
            :value="settings.removeDelayMs"
            @change="patch('removeDelayMs', Number(($event.target as HTMLInputElement).value))"
          />
        </div>
      </label>

      <button
        type="button"
        class="w-full rounded-lg border border-dl-border px-3 py-2 text-sm font-semibold text-dl-muted transition hover:border-dl-weapon hover:text-dl-weapon disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="!canShuffle || isSpinning"
        @click="emit('shuffle')"
      >
        Перемешать колесо
      </button>
    </div>
  </section>
</template>
