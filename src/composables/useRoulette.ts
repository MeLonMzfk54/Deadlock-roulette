import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  DEFAULT_ROULETTE_SETTINGS,
  type Hero,
  type ItemSlotType,
  type RouletteItem,
  type RouletteSettings,
  type SpinResult,
} from '../types/deadlock'

const STATE_KEY = 'deadlock-roulette-state'
const SYNC_CHANNEL = 'deadlock-roulette-sync'

export interface RouletteState {
  heroes: Hero[]
  activeHeroId: string
  wheels: Record<string, RouletteItem[]>
  history: SpinResult[]
  settings?: RouletteSettings
}

function createHero(index: number): Hero {
  return { id: crypto.randomUUID(), name: `Герой ${index}` }
}

function defaultState(): RouletteState {
  const hero1 = createHero(1)
  const hero2 = createHero(2)
  return {
    heroes: [hero1, hero2],
    activeHeroId: hero1.id,
    wheels: {
      [hero1.id]: [],
      [hero2.id]: [],
    },
    history: [],
    settings: { ...DEFAULT_ROULETTE_SETTINGS },
  }
}

function mergeSettings(raw?: Partial<RouletteSettings>): RouletteSettings {
  const s = { ...DEFAULT_ROULETTE_SETTINGS, ...raw }
  return {
    spinDurationMs: clamp(s.spinDurationMs, 1500, 8000),
    extraSpinsMin: clamp(s.extraSpinsMin, 3, 10),
    extraSpinsMax: clamp(s.extraSpinsMax, s.extraSpinsMin, 12),
    removeDelayMs: clamp(s.removeDelayMs, 0, 5000),
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function pickRandomUnique<T>(pool: T[], count: number): T[] {
  if (count <= 0 || pool.length === 0) return []
  const shuffled = shuffleArray(pool)
  return shuffled.slice(0, Math.min(count, shuffled.length))
}

const CATEGORY_SLOTS: ItemSlotType[] = ['spirit', 'vitality', 'weapon']

function loadState(): RouletteState {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as RouletteState
    if (!parsed.heroes?.length || !parsed.activeHeroId || !parsed.wheels) {
      return defaultState()
    }
    for (const hero of parsed.heroes) {
      if (!parsed.wheels[hero.id]) parsed.wheels[hero.id] = []
    }
    parsed.history ??= []
    parsed.settings = mergeSettings(parsed.settings)
    return parsed
  } catch {
    return defaultState()
  }
}

function saveState(state: RouletteState) {
  localStorage.setItem(STATE_KEY, JSON.stringify(state))
}

let syncChannel: BroadcastChannel | null = null

function getSyncChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null
  if (!syncChannel) syncChannel = new BroadcastChannel(SYNC_CHANNEL)
  return syncChannel
}

export function useRoulette() {
  const heroes = ref<Hero[]>([])
  const activeHeroId = ref('')
  const wheels = ref<Record<string, RouletteItem[]>>({})
  const history = ref<SpinResult[]>([])
  const settings = ref<RouletteSettings>({ ...DEFAULT_ROULETTE_SETTINGS })
  const isSpinning = ref(false)
  const lastWinner = ref<RouletteItem | null>(null)
  const activeTab = ref<ItemSlotType>('weapon')

  let pendingRemoveTimer: ReturnType<typeof setTimeout> | null = null

  const activeHero = computed(() => heroes.value.find((h) => h.id === activeHeroId.value))

  const wheelItems = computed({
    get: () => wheels.value[activeHeroId.value] ?? [],
    set: (items: RouletteItem[]) => {
      wheels.value = { ...wheels.value, [activeHeroId.value]: items }
    },
  })

  const canSpin = computed(() => wheelItems.value.length >= 2 && !isSpinning.value)

  function clearPendingRemove() {
    if (pendingRemoveTimer !== null) {
      clearTimeout(pendingRemoveTimer)
      pendingRemoveTimer = null
    }
  }

  function persist() {
    saveState({
      heroes: heroes.value,
      activeHeroId: activeHeroId.value,
      wheels: wheels.value,
      history: history.value,
      settings: settings.value,
    })
    getSyncChannel()?.postMessage('update')
  }

  function applyState(state: RouletteState) {
    heroes.value = state.heroes
    activeHeroId.value = state.activeHeroId
    wheels.value = state.wheels
    history.value = state.history
    settings.value = mergeSettings(state.settings)
  }

  function reloadFromStorage() {
    applyState(loadState())
  }

  function onStorage(e: StorageEvent) {
    if (e.key === STATE_KEY) reloadFromStorage()
  }

  function onSyncMessage() {
    reloadFromStorage()
  }

  onMounted(() => {
    reloadFromStorage()
    window.addEventListener('storage', onStorage)
    getSyncChannel()?.addEventListener('message', onSyncMessage)
  })

  onUnmounted(() => {
    clearPendingRemove()
    window.removeEventListener('storage', onStorage)
    getSyncChannel()?.removeEventListener('message', onSyncMessage)
  })

  watch([heroes, activeHeroId, wheels, history, settings], persist, { deep: true })

  function isOnWheel(item: RouletteItem): boolean {
    return wheelItems.value.some((w) => w.id === item.id)
  }

  function addToWheel(item: RouletteItem) {
    if (isSpinning.value || isOnWheel(item)) return
    const list = [...wheelItems.value]
    const index = Math.floor(Math.random() * (list.length + 1))
    list.splice(index, 0, item)
    wheelItems.value = list
  }

  function shuffleWheel() {
    if (isSpinning.value || wheelItems.value.length < 2) return
    wheelItems.value = shuffleArray(wheelItems.value)
  }

  function addRandomFromCategories(
    catalog: Record<ItemSlotType, RouletteItem[]>,
    perCategory = 1,
  ) {
    if (isSpinning.value) return
    const onWheelIds = new Set(wheelItems.value.map((w) => w.id))
    const toAdd: RouletteItem[] = []

    for (const slot of CATEGORY_SLOTS) {
      const available = catalog[slot].filter((i) => !onWheelIds.has(i.id))
      for (const item of pickRandomUnique(available, perCategory)) {
        onWheelIds.add(item.id)
        toAdd.push(item)
      }
    }

    if (toAdd.length === 0) return

    const list = [...wheelItems.value]
    for (const item of toAdd) {
      const index = Math.floor(Math.random() * (list.length + 1))
      list.splice(index, 0, item)
    }
    wheelItems.value = list
  }

  function removeFromWheel(item: RouletteItem) {
    if (isSpinning.value) return
    wheelItems.value = wheelItems.value.filter((w) => w.id !== item.id)
  }

  function setActiveHero(id: string) {
    if (isSpinning.value || !heroes.value.some((h) => h.id === id)) return
    clearPendingRemove()
    activeHeroId.value = id
    lastWinner.value = null
  }

  function addHero() {
    if (heroes.value.length >= 6) return
    const hero = createHero(heroes.value.length + 1)
    heroes.value = [...heroes.value, hero]
    wheels.value = { ...wheels.value, [hero.id]: [] }
    activeHeroId.value = hero.id
  }

  function removeHero(id: string) {
    if (heroes.value.length <= 1 || isSpinning.value) return
    clearPendingRemove()
    heroes.value = heroes.value.filter((h) => h.id !== id)
    const { [id]: _, ...rest } = wheels.value
    wheels.value = rest
    if (activeHeroId.value === id) {
      activeHeroId.value = heroes.value[0]!.id
    }
    lastWinner.value = null
  }

  function renameHero(id: string, name: string) {
    const trimmed = name.trim()
    if (!trimmed) return
    heroes.value = heroes.value.map((h) =>
      h.id === id ? { ...h, name: trimmed } : h,
    )
  }

  function recordWin(item: RouletteItem) {
    const hero = activeHero.value
    if (!hero) return
    lastWinner.value = item
    const entry: SpinResult = {
      id: `${item.id}-${Date.now()}`,
      item,
      timestamp: Date.now(),
      heroId: hero.id,
      heroName: hero.name,
    }
    history.value = [entry, ...history.value].slice(0, 100)
  }

  function completeSpin(item: RouletteItem) {
    recordWin(item)
    isSpinning.value = false
    clearPendingRemove()
    const delay = settings.value.removeDelayMs
    if (delay <= 0) {
      removeFromWheel(item)
    } else {
      pendingRemoveTimer = setTimeout(() => {
        pendingRemoveTimer = null
        removeFromWheel(item)
      }, delay)
    }
  }

  function clearHistory() {
    history.value = []
  }

  function updateSettings(patch: Partial<RouletteSettings>) {
    settings.value = mergeSettings({ ...settings.value, ...patch })
  }

  return {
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
    reloadFromStorage,
  }
}
