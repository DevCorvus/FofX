<script setup lang="ts">
import type { GraphPlotter } from '@/core/graph'
import PlotInput from './PlotInput.vue'
import { useLocalStorage } from '@/composables/useLocalStorage'
import type { StoragePlot } from '@/types/StoragePlot'
import { generateRandomHexCode } from '@/utils/generateRandomHexCode'

defineProps<{ canvas?: GraphPlotter }>()

function newStoragePlot(expr = ''): StoragePlot {
  return {
    expr,
    color: generateRandomHexCode(),
    visible: true,
  }
}

const isHidden = useLocalStorage<boolean>('isHidden', false)
const plots = useLocalStorage<StoragePlot[]>('plots', [newStoragePlot('x')])
</script>

<template>
  <aside
    v-if="canvas"
    class="flex justify-between absolute top-0 max-w-96 w-full h-screen bg-slate-100 z-50 transition-all duration-300 border-r border-slate-300"
    :class="`${isHidden ? '-left-96' : 'left-0'}`"
  >
    <div class="flex-1 space-y-4 overflow-y-auto p-4">
      <header class="flex items-baseline gap-2">
        <span class="text-3xl font-bold">
          <span class="text-blue-500">F</span>of<span class="text-red-500">X</span>
        </span>
        <span> Graph <i>almost</i> any f(x) </span>
      </header>
      <ul class="space-y-2">
        <li v-for="(plot, i) in plots">
          <PlotInput
            :initial-value="plot"
            :canvas
            @input="(p) => (plots[i] = p)"
            :removable="i > 0"
            @remove="plots.splice(i, 1)"
          />
        </li>
      </ul>
      <button
        @click="() => plots.push(newStoragePlot())"
        class="flex justify-center items-center gap-1 p-1 px-2 text-sm bg-blue-500 shadow-sm rounded-lg text-slate-50"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="{1.5}"
          stroke="currentColor"
          class="size-6"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
        New Graph
      </button>
    </div>
    <button
      @click="isHidden = !isHidden"
      class="flex justify-center items-center absolute top-8 rounded-full p-1.5 bg-white border border-slate-300 transition-all duration-300 text-slate-800"
      :class="`${isHidden ? '-right-10 rotate-180' : '-right-5'}`"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="1.5"
        stroke="currentColor"
        class="size-6"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="m18.75 4.5-7.5 7.5 7.5 7.5m-6-15L5.25 12l7.5 7.5"
        />
      </svg>
    </button>
  </aside>
</template>
