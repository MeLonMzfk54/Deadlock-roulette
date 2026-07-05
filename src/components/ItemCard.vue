<script setup lang="ts">
import type { RouletteItem } from '../types/deadlock'
import { SLOT_COLORS } from '../types/deadlock'

defineProps<{
  item: RouletteItem
  selected?: boolean
  disabled?: boolean
}>()

defineEmits<{
  click: []
}>()
</script>

<template>
  <button
    type="button"
    class="group relative flex flex-col items-center gap-2 rounded-lg border p-3 text-left transition-all duration-200"
    :class="[
      selected
        ? 'border-2 bg-dl-panel/80 shadow-lg'
        : 'border-dl-border bg-dl-panel/50 hover:border-dl-muted hover:bg-dl-panel',
      disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
    ]"
    :style="{
      borderColor: selected ? SLOT_COLORS[item.slotType] : undefined,
      boxShadow: selected ? `0 0 20px ${SLOT_COLORS[item.slotType]}33` : undefined,
    }"
    :disabled="disabled"
    @click="$emit('click')"
  >
    <span
      v-if="selected"
      class="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-dl-bg"
      :style="{ background: SLOT_COLORS[item.slotType] }"
    >
      ✓
    </span>
    <img
      :src="item.image"
      :alt="item.name"
      class="h-14 w-14 object-contain drop-shadow-md transition-transform group-hover:scale-110"
      loading="lazy"
      crossorigin="anonymous"
    />
    <span class="line-clamp-2 w-full text-center text-xs font-semibold leading-tight text-dl-accent">
      {{ item.name }}
    </span>
    <span
      class="rounded px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider"
      :style="{
        color: SLOT_COLORS[item.slotType],
        background: `${SLOT_COLORS[item.slotType]}22`,
      }"
    >
      T{{ item.tier }}
    </span>
  </button>
</template>
