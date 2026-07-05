import type { DeadlockItemRaw, ItemSlotType, RouletteItem } from '../types/deadlock'
import weaponData from '../mockData/response-weapon.json'
import spiritData from '../mockData/response-spirit.json'
import vitalityData from '../mockData/response-vitality.json'
// const API_BASE = 'https://assets.deadlock-api.com/v2/items'
const SLOT_TYPES: ItemSlotType[] = ['weapon', 'vitality', 'spirit']

function pickImage(raw: DeadlockItemRaw): string {
  return (
    raw.shop_image_webp ||
    raw.shop_image ||
    raw.image_webp ||
    raw.image ||
    ''
  )
}

function toRouletteItem(raw: DeadlockItemRaw, slotType: ItemSlotType): RouletteItem | null {
  if (raw.type !== 'upgrade' || raw.shopable === false) return null
  if (!raw.name || raw.name === raw.class_name) return null

  if (raw.item_tier! > 4) return null;
  const image = pickImage(raw)
  if (!image) return null

  return {
    id: raw.id,
    className: raw.class_name,
    name: raw.name,
    image,
    slotType: raw.item_slot_type ?? slotType,
    tier: raw.item_tier ?? 1,
  }
}

export function fetchItemsBySlot(slotType: ItemSlotType): RouletteItem[] {
  let data: DeadlockItemRaw[] = [] ;
  switch(slotType) {
    case "weapon":
      data = weaponData as DeadlockItemRaw[];
      break;
      case "spirit":
        data = spiritData as DeadlockItemRaw[];
        break;
        case "vitality":
          data = vitalityData as DeadlockItemRaw[];
          break;
  }

  const items: RouletteItem[] = []

  for (const raw of data) {
    const item = toRouletteItem(raw, slotType)
    if (item) items.push(item)
  }

  items.sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name))
  return items
}

export async function fetchAllShopItems(): Promise<Record<ItemSlotType, RouletteItem[]>> {
  const results =    SLOT_TYPES.map((slot) => {
        return [slot, fetchItemsBySlot(slot)] as const
      })

  console.log(results);

  return Object.fromEntries(results) as Record<ItemSlotType, RouletteItem[]>
}
