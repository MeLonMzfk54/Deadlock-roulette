<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import HeroTabs from './components/HeroTabs.vue'
import ItemCatalog from './components/ItemCatalog.vue'
import RouletteSettings from './components/RouletteSettings.vue'
import RouletteWheel from './components/RouletteWheel.vue'
import SpinHistory from './components/SpinHistory.vue'
import WheelModal from './components/WheelModal.vue'
import WheelSelection from './components/WheelSelection.vue'
import { useRoulette } from './composables/useRoulette'
import { fetchAllShopItems } from './services/deadlockApi'
import type { ItemSlotType, RouletteItem } from './types/deadlock'

const {
  heroes,
  activeHeroId,
  activeHero,
  wheelItems,
  wheels,
  history,
  settings,
  isSpinning,
  lastWinner,
  activeTab,
  canSpin,
  isOnWheel,
  addToWheel,
  removeFromWheel,
  shuffleWheel,
  addRandomFromCategories,
  setActiveHero,
  addHero,
  removeHero,
  renameHero,
  completeSpin,
  clearHistory,
  updateSettings,
} = useRoulette()

const wheelRef = ref<InstanceType<typeof RouletteWheel> | null>(null)
const wheelModalOpen = ref(false)
const itemsBySlot = shallowRef<Record<ItemSlotType, RouletteItem[]>>({
  weapon: [],
  vitality: [],
  spirit: [],
})
const loading = ref(true)
const loadError = ref<string | null>(null)

const wheelCounts = computed(() =>
  Object.fromEntries(heroes.value.map((h) => [h.id, wheels.value[h.id]?.length ?? 0])),
)

onMounted(async () => {
  loading.value = true
  loadError.value = null
  try {
    itemsBySlot.value = await fetchAllShopItems()
    const total = Object.values(itemsBySlot.value).flat().length
    if (total === 0) {
      loadError.value = 'Не удалось загрузить предметы. Проверьте соединение с интернетом.'
    }
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : 'Ошибка загрузки API'
  } finally {
    loading.value = false
  }
})

function toggleItem(item: RouletteItem) {
  if (isOnWheel(item)) {
    removeFromWheel(item)
  } else {
    addToWheel(item)
  }
}

function openWheelModal() {
  if (wheelItems.value.length >= 2) {
    shuffleWheel()
  }
  wheelModalOpen.value = true
}

async function startSpin() {
  if (!canSpin.value || !wheelRef.value) return
  isSpinning.value = true
  lastWinner.value = null
  await wheelRef.value.spin()
}

async function startModalSpin() {
  if (!canSpin.value) return
  isSpinning.value = true
  lastWinner.value = null
}

function onSpinEnd(item: RouletteItem) {
  completeSpin(item)
}

function fillWheelRandom() {
  addRandomFromCategories(itemsBySlot.value, 1)
}

const canFillRandom = computed(
  () => !isSpinning.value && !loading.value && loadError.value === null,
)
</script>

<template>
  <div class="min-h-screen">
    <header class="border-b border-dl-border bg-dl-panel/40 px-6 py-5 backdrop-blur-md">
      <div class="mx-auto flex max-w-[1600px] flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="bg-gradient-to-r from-dl-weapon via-dl-accent to-dl-spirit bg-clip-text text-3xl font-bold tracking-wider text-transparent md:text-4xl">
            Deadlock Roulette
          </h1>
          <p class="mt-1 text-sm text-dl-muted">
            Колесо фортуны для предметов из Deadlock
          </p>
        </div>
        <div
          v-if="lastWinner && !isSpinning"
          class="selectedItem flex items-center gap-3 rounded-lg border border-dl-weapon/40 bg-dl-weapon/10 px-4 py-2"
        >
          <span class="text-xs uppercase text-dl-muted">Выпало ({{ activeHero?.name }}):</span>
          <img
            :src="lastWinner.image"
            :alt="lastWinner.name"
            class="h-8 w-8 object-contain"
            crossorigin="anonymous"
          />
          <span class="font-bold text-dl-weapon">{{ lastWinner.name }}</span>
        </div>
      </div>
    </header>

    <main class="mx-auto grid max-w-[1600px] gap-6 p-4 lg:grid-cols-[1fr_420px] lg:p-6">
      <ItemCatalog
        v-model:active-tab="activeTab"
        :items-by-slot="itemsBySlot"
        :loading="loading"
        :error="loadError"
        :is-on-wheel="isOnWheel"
        :is-spinning="isSpinning"
        @toggle="toggleItem"
      />

      <aside class="flex flex-col gap-4">
        <HeroTabs
          :heroes="heroes"
          :active-hero-id="activeHeroId"
          :is-spinning="isSpinning"
          :wheel-counts="wheelCounts"
          @select="setActiveHero"
          @add="addHero"
          @remove="removeHero"
          @rename="renameHero"
        />

        <div class="flex flex-col items-center rounded-xl border border-dl-border bg-dl-panel/40 p-6">
          <div class="mb-4 flex w-full flex-wrap items-center justify-between gap-2">
            <p class="text-sm font-semibold text-dl-muted">
              Колесо: <span class="text-dl-accent">{{ activeHero?.name }}</span>
            </p>
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                class="rounded-md border border-dl-vitality/50 px-3 py-1.5 text-xs font-semibold text-dl-vitality transition hover:border-dl-vitality hover:bg-dl-vitality/10 disabled:cursor-not-allowed disabled:opacity-40"
                title="Добавить по 1 случайному предмета из Spirit, Vitality и Weapon"
                :disabled="!canFillRandom"
                @click="fillWheelRandom"
              >
                3 случайных
              </button>
              <button
                type="button"
                class="rounded-md border border-dl-border px-3 py-1.5 text-xs font-semibold text-dl-spirit transition hover:border-dl-spirit hover:bg-dl-spirit/10"
                title="Открыть колесо на весь экран"
                @click="openWheelModal"
              >
                На весь экран ↗
              </button>
            </div>
          </div>

          <RouletteWheel
            ref="wheelRef"
            :items="wheelItems"
            :spinning="isSpinning"
            :duration="settings.spinDurationMs"
            :extra-spins-min="settings.extraSpinsMin"
            :extra-spins-max="settings.extraSpinsMax"
            @spin-end="onSpinEnd"
          />

          <button
            type="button"
            class="mt-6 w-full max-w-xs rounded-lg px-8 py-3 text-lg font-bold uppercase tracking-widest transition-all"
            :class="
              canSpin
                ? 'bg-gradient-to-r from-dl-weapon to-amber-600 text-dl-bg shadow-[0_0_30px_rgba(201,162,39,0.4)] hover:scale-[1.02] hover:shadow-[0_0_40px_rgba(201,162,39,0.5)] active:scale-[0.98]'
                : 'cursor-not-allowed bg-dl-border text-dl-muted'
            "
            :disabled="!canSpin"
            @click="startSpin"
          >
            {{ isSpinning ? 'Крутится…' : 'Запустить рулетку' }}
          </button>
        </div>

        <RouletteSettings
          :settings="settings"
          :can-shuffle="wheelItems.length >= 2"
          :is-spinning="isSpinning"
          @update="updateSettings"
          @shuffle="shuffleWheel"
        />

        <WheelSelection
          :items="wheelItems"
          :hero-name="activeHero?.name"
          :is-spinning="isSpinning"
          @remove="removeFromWheel"
        />

        <SpinHistory
          :history="history"
          @clear="clearHistory"
        />
      </aside>
    </main>

    <WheelModal
      v-model:open="wheelModalOpen"
      :heroes="heroes"
      :active-hero-id="activeHeroId"
      :active-hero="activeHero"
      :wheel-items="wheelItems"
      :wheels="wheels"
      :is-spinning="isSpinning"
      :last-winner="lastWinner"
      :can-spin="canSpin"
      :can-fill-random="canFillRandom"
      :settings="settings"
      @spin="startModalSpin"
      @fill-random="fillWheelRandom"
      @spin-end="onSpinEnd"
      @set-hero="setActiveHero"
      @update-settings="updateSettings"
      @shuffle="shuffleWheel"
    />
  </div>
</template>
