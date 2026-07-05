export type ItemSlotType = 'weapon' | 'vitality' | 'spirit'

export const SLOT_LABELS: Record<ItemSlotType, string> = {
  weapon: 'Weapon',
  vitality: 'Vitality',
  spirit: 'Spirit',
}

export const SLOT_COLORS: Record<ItemSlotType, string> = {
  weapon: '#c9a227',
  vitality: '#3d9b5a',
  spirit: '#7b5cff',
}

export interface DeadlockItemRaw {
  id: number
  class_name: string
  name: string
  image?: string
  image_webp?: string
  shop_image?: string
  shop_image_webp?: string
  item_slot_type?: ItemSlotType
  item_tier?: number
  type?: string
  shopable?: boolean
}

export interface RouletteItem {
  id: number
  className: string
  name: string
  image: string
  slotType: ItemSlotType
  tier: number
}

export interface Hero {
  id: string
  name: string
}

export interface SpinResult {
  id: string
  item: RouletteItem
  timestamp: number
  heroId: string
  heroName: string
}

export interface RouletteSettings {
  spinDurationMs: number
  extraSpinsMin: number
  extraSpinsMax: number
  removeDelayMs: number
}

export const DEFAULT_ROULETTE_SETTINGS: RouletteSettings = {
  spinDurationMs: 3000,
  extraSpinsMin: 5,
  extraSpinsMax: 8,
  removeDelayMs: 800,
}
