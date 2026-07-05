<script setup lang="ts">
import { ref } from 'vue'
import type { Hero } from '../types/deadlock'

const props = defineProps<{
  heroes: Hero[]
  activeHeroId: string
  isSpinning: boolean
  wheelCounts: Record<string, number>
}>()

const emit = defineEmits<{
  select: [id: string]
  add: []
  remove: [id: string]
  rename: [id: string, name: string]
}>()

const editingId = ref<string | null>(null)
const editName = ref('')

function startRename(hero: Hero) {
  if (props.isSpinning) return
  editingId.value = hero.id
  editName.value = hero.name
}

function commitRename(id: string) {
  emit('rename', id, editName.value)
  editingId.value = null
}

function cancelRename() {
  editingId.value = null
}
</script>

<template>
  <section class="rounded-xl border border-dl-border bg-dl-panel/60 p-4">
    <div class="flex items-center justify-between gap-2">
      <h3 class="text-sm font-bold uppercase tracking-wider text-dl-muted">
        Герои
      </h3>
      <button
        type="button"
        class="rounded-md border border-dl-border px-2 py-1 text-xs font-semibold text-dl-accent transition hover:border-dl-spirit hover:text-dl-spirit disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="isSpinning || heroes.length >= 6"
        title="Добавить героя"
        @click="emit('add')"
      >
        + Герой
      </button>
    </div>

    <ul class="mt-3 flex flex-col gap-2">
      <li
        v-for="hero in heroes"
        :key="hero.id"
        class="flex items-center gap-2"
      >
        <button
          v-if="editingId !== hero.id"
          type="button"
          class="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm font-semibold transition"
          :class="
            activeHeroId === hero.id
              ? 'border-dl-weapon/60 bg-dl-weapon/15 text-dl-accent'
              : 'border-dl-border bg-dl-bg/60 text-dl-muted hover:border-dl-muted hover:text-dl-accent'
          "
          :disabled="isSpinning"
          @click="emit('select', hero.id)"
          @dblclick="startRename(hero)"
        >
          <span class="truncate">{{ hero.name }}</span>
          <span class="shrink-0 rounded bg-dl-panel px-1.5 py-0.5 text-[10px] font-mono text-dl-muted">
            {{ wheelCounts[hero.id] ?? 0 }}
          </span>
        </button>

        <input
          v-else
          v-model="editName"
          type="text"
          class="min-w-0 flex-1 rounded-lg border border-dl-spirit bg-dl-bg px-3 py-2 text-sm text-dl-accent focus:outline-none"
          @keydown.enter="commitRename(hero.id)"
          @keydown.escape="cancelRename"
          @blur="commitRename(hero.id)"
        />

        <button
          v-if="heroes.length > 1"
          type="button"
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-dl-border text-dl-muted transition hover:border-red-900/50 hover:bg-red-950/30 hover:text-red-400 disabled:opacity-40"
          :disabled="isSpinning"
          aria-label="Удалить героя"
          @click="emit('remove', hero.id)"
        >
          ×
        </button>
      </li>
    </ul>

    <p class="mt-2 text-[10px] text-dl-muted">
      Двойной клик по имени — переименовать. У каждого героя своё колесо.
    </p>
  </section>
</template>
