<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import RouletteSettings from './RouletteSettings.vue'
import RouletteWheel from './RouletteWheel.vue'
import type { Hero, RouletteItem, RouletteSettings as RouletteSettingsType } from '../types/deadlock'

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  heroes: Hero[]
  activeHeroId: string
  activeHero: Hero | undefined
  wheelItems: RouletteItem[]
  wheels: Record<string, RouletteItem[]>
  isSpinning: boolean
  lastWinner: RouletteItem | null
  canSpin: boolean
  canFillRandom: boolean
  settings: RouletteSettingsType
}>()

const emit = defineEmits<{
  spin: []
  'spin-end': [item: RouletteItem]
  'set-hero': [id: string]
  close: []
  'update-settings': [patch: Partial<RouletteSettingsType>]
  shuffle: []
  'fill-random': []
}>()

const wheelRef = ref<InstanceType<typeof RouletteWheel> | null>(null)
const settingsOpen = ref(false)
const dialogRef = ref<HTMLDivElement | null>(null)

const wheelCounts = computed(() =>
  Object.fromEntries(props.heroes.map((h) => [h.id, props.wheels[h.id]?.length ?? 0])),
)

const canvasSize = computed(() => {
  if (typeof window === 'undefined') return 520
  return Math.min(Math.floor(window.innerWidth * 0.82), Math.floor(window.innerHeight * 0.62), 640)
})

function onBackdropClick(e: MouseEvent) {
  if (e.target === e.currentTarget && !props.isSpinning) {
    open.value = false
    emit('close')
  }
}

function onKeydown(e: KeyboardEvent) {
  if (!open.value) return
  if (e.key === 'Escape' && !props.isSpinning) {
    open.value = false
    emit('close')
  }
}

async function startSpin() {
  if (!props.canSpin || !wheelRef.value) return
  emit('spin')
  await wheelRef.value.spin()
}

watch(open, (isOpen) => {
  if (isOpen) {
    document.body.style.overflow = 'hidden'
    requestAnimationFrame(() => dialogRef.value?.focus())
  } else {
    document.body.style.overflow = ''
  }
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="presentation"
      @click="onBackdropClick"
    >
      <div
        ref="dialogRef"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wheel-modal-title"
        tabindex="-1"
        class="flex max-h-[95vh] w-full max-w-3xl flex-col items-center gap-5 overflow-y-auto rounded-2xl border border-dl-border bg-dl-panel p-6 shadow-2xl"
        @click.stop
      >
        <header class="flex w-full flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              id="wheel-modal-title"
              class="text-2xl font-bold tracking-wider text-dl-accent md:text-3xl"
            >
              Колесо — {{ activeHero?.name ?? '…' }}
            </h2>
            <p class="mt-1 text-sm text-dl-muted">
              Полноэкранный режим · выпавший предмет убирается с колеса
            </p>
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              class="rounded-lg border border-dl-vitality/50 px-3 py-2 text-xs font-semibold text-dl-vitality transition hover:border-dl-vitality hover:bg-dl-vitality/10 disabled:cursor-not-allowed disabled:opacity-40"
              title="Добавить по 1 случайному предмета из каждой категории"
              :disabled="!canFillRandom"
              @click="emit('fill-random')"
            >
              3 случайных
            </button>
            <button
              type="button"
              class="rounded-lg border border-dl-border px-3 py-2 text-xs font-semibold text-dl-muted transition hover:border-dl-spirit hover:text-dl-spirit"
              @click="settingsOpen = !settingsOpen"
            >
              {{ settingsOpen ? 'Скрыть настройки' : 'Настройки' }}
            </button>
            <button
              type="button"
              class="rounded-lg border border-dl-border px-4 py-2 text-sm text-dl-muted transition hover:border-dl-muted hover:text-dl-accent"
              :disabled="isSpinning"
              @click="open = false; emit('close')"
            >
              Закрыть
            </button>
          </div>
        </header>

        <RouletteSettings
          v-if="settingsOpen"
          class="w-full"
          :settings="settings"
          :can-shuffle="wheelItems.length >= 2"
          :is-spinning="isSpinning"
          @update="emit('update-settings', $event)"
          @shuffle="emit('shuffle')"
        />

        <div
          v-if="heroes.length > 1"
          class="flex w-full flex-wrap justify-center gap-2"
        >
          <button
            v-for="hero in heroes"
            :key="hero.id"
            type="button"
            class="rounded-lg border px-4 py-2 text-sm font-semibold transition"
            :class="
              activeHeroId === hero.id
                ? 'border-dl-weapon/60 bg-dl-weapon/15 text-dl-accent'
                : 'border-dl-border text-dl-muted hover:text-dl-accent'
            "
            :disabled="isSpinning"
            @click="emit('set-hero', hero.id)"
          >
            {{ hero.name }}
            <span class="ml-1 text-[10px] text-dl-muted">({{ wheelCounts[hero.id] ?? 0 }})</span>
          </button>
        </div>

        <div
          v-if="lastWinner && !isSpinning"
          class="flex items-center gap-3 rounded-lg border border-dl-weapon/40 bg-dl-weapon/10 px-5 py-3"
        >
          <span class="text-xs uppercase text-dl-muted">Выпало:</span>
          <img
            :src="lastWinner.image"
            :alt="lastWinner.name"
            class="h-10 w-10 object-contain"
            crossorigin="anonymous"
          />
          <span class="text-lg font-bold text-dl-weapon">{{ lastWinner.name }}</span>
        </div>

        <RouletteWheel
          ref="wheelRef"
          :items="wheelItems"
          :spinning="isSpinning"
          :size="canvasSize"
          :duration="settings.spinDurationMs"
          :extra-spins-min="settings.extraSpinsMin"
          :extra-spins-max="settings.extraSpinsMax"
          @spin-end="emit('spin-end', $event)"
        />

        <button
          type="button"
          class="w-full max-w-md rounded-lg px-10 py-4 text-xl font-bold uppercase tracking-widest transition-all"
          :class="
            canSpin
              ? 'bg-gradient-to-r from-dl-weapon to-amber-600 text-dl-bg shadow-[0_0_40px_rgba(201,162,39,0.45)] hover:scale-[1.02] active:scale-[0.98]'
              : 'cursor-not-allowed bg-dl-border text-dl-muted'
          "
          :disabled="!canSpin"
          @click="startSpin"
        >
          {{ isSpinning ? 'Крутится…' : 'Запустить' }}
        </button>
      </div>
    </div>
  </Teleport>
</template>
