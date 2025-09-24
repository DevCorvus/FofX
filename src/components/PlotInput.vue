<script setup lang="ts">
import { useDebounceValue } from '@/composables/useDebounceValue'
import type { GraphPlotter } from '@/core/graph'
import type { StoragePlot } from '@/types/StoragePlot'
import { MathfieldElement } from 'mathlive'
import { onMounted, ref, useTemplateRef, watch } from 'vue'

const props = defineProps<{
  initialValue: StoragePlot
  canvas: GraphPlotter
  removable?: boolean
}>()

const emit = defineEmits<{
  (e: 'input', plot: StoragePlot): void
  (e: 'remove'): void
}>()

const computeEngine = MathfieldElement.computeEngine!

const expr = ref(props.initialValue.expr)
const color = ref(props.initialValue.color)
const isVisible = ref(props.initialValue.visible)
const isValid = ref(true)

const debouncedExpr = useDebounceValue(expr)
const debouncedColor = useDebounceValue(color)

let lastPlotId: number | null = null

function removeLastPlot() {
  if (lastPlotId !== null) props.canvas.unplot(lastPlotId)
  props.canvas.draw()
  emit('remove')
}

const mf = useTemplateRef<{
  menuItems: { id: string; submenu: { id: string }[] }[]
  mathVirtualKeyboard: { layouts: string[] }
}>('mathFieldRef')

onMounted(() => {
  if (mf.value) {
    const validMenuOptions = new Set(['insert', 'cut', 'copy', 'paste', 'select-all'])
    mf.value.menuItems = mf.value.menuItems.filter((item) => validMenuOptions.has(item.id))

    mf.value.menuItems = mf.value.menuItems.map(
      (item: { id: string; submenu: { id: string }[] }) => {
        if (item.id === 'insert') {
          const validSubmenuOptions = new Set([
            'insert-abs',
            'insert-nth-root',
            'insert-log-base',
            'insert-derivative',
            'insert-nth-derivative',
            'insert-integral',
            'insert-sum',
            'insert-product',
          ])
          return {
            ...item,
            submenu: item.submenu.filter((subItem) => validSubmenuOptions.has(subItem.id)),
          }
        }
        return item
      },
    )

    window.mathVirtualKeyboard.layouts = 'numeric'
  }
})

watch(
  [debouncedExpr, debouncedColor, isVisible],
  () => {
    try {
      emit('input', {
        expr: debouncedExpr.value,
        color: debouncedColor.value,
        visible: isVisible.value,
      })

      isValid.value = true
      if (lastPlotId !== null) props.canvas.unplot(lastPlotId)
      lastPlotId = null

      if (!isVisible.value) {
        props.canvas.draw()
        return
      }

      if (debouncedExpr.value && debouncedColor.value) {
        const parsedExpr = computeEngine.parse(debouncedExpr.value)

        const hasSecondVariable = parsedExpr.symbols.some((s) => s === 'n')

        if (!parsedExpr.isValid || parsedExpr.isInfinity || parsedExpr.isNaN || hasSecondVariable) {
          isValid.value = false
          props.canvas.draw()
          return
        }

        const compiledExpr = parsedExpr.compile()

        const plotId = props.canvas.addPlot(
          (x) => compiledExpr({ x }) as number,
          debouncedColor.value,
        )

        if (plotId) lastPlotId = plotId

        props.canvas.draw()
      }
    } catch (err) {
      console.error(err)
    }
  },
  { immediate: Boolean(props.initialValue) },
)
</script>

<template>
  <div class="flex items-center gap-2">
    <button @click="isVisible = !isVisible">
      <svg
        v-if="isVisible"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="1.5"
        stroke="currentColor"
        class="size-6 text-green-500"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
        />
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
        />
      </svg>
      <svg
        v-else
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="1.5"
        stroke="currentColor"
        class="size-6 text-red-400"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
        />
      </svg>
    </button>
    <math-field
      ref="mathFieldRef"
      @change="(e: any) => (expr = e.target.value)"
      class="w-full max-w-60 shadow-sm rounded-lg pl-1 py-0.5 border text-lg"
      :class="`${isValid ? 'border-transparent' : ' border-red-500'}`"
    >
      {{ initialValue.expr }}
    </math-field>
    <input type="color" v-model="color" />
    <button
      :disabled="!removable"
      @click="removeLastPlot"
      class="text-red-400"
      :class="{ 'text-slate-300': !removable }"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="1.5"
        stroke="currentColor"
        class="size-6"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
      </svg>
    </button>
  </div>
</template>

<style>
math-field::part(menu-toggle) {
  display: none;
}
</style>
