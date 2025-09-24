<script setup lang="ts">
import { ref, onMounted, onUnmounted, useTemplateRef, watch } from 'vue'
import { GraphPlotter } from '@/core/graph'
import InputPanel from './InputPanel.vue'
import { formatNumberKeepingPrecision } from '@/utils/formatNumberKeepingPrecision'
import { formatCoord } from '@/utils/formatCoord'
import { useLocalStorage } from '@/composables/useLocalStorage'

const canvas = ref<GraphPlotter>()
const canvasRef = useTemplateRef<HTMLCanvasElement>('canvasRef')

const zoomLevel = ref<number>(1)
const mousePos = ref({ x: '0', y: '0' })
const isOverPlotStroke = ref(false)
const drawPoints = useLocalStorage<boolean>('drawPoints', true)

const lastMousePos = ref({ x: 0, y: 0 })

onMounted(() => {
  if (!canvasRef.value) return

  canvas.value = new GraphPlotter(canvasRef.value)
  canvas.value.setSize(window.innerWidth, window.innerHeight)
  canvas.value.setDrawPoints(drawPoints.value)
  canvas.value.draw()
})

watch(drawPoints, (newValue) => {
  if (canvas.value) {
    canvas.value.setDrawPoints(newValue)
    canvas.value.draw()
  }
})

let isDragging = false
let startX = 0
let startY = 0

function setDragging(e: MouseEvent) {
  if (!canvasRef.value) return

  isDragging = true
  startX = e.clientX
  startY = e.clientY
}

function handleDragging(e: MouseEvent) {
  if (!canvas.value || !canvasRef.value || !isDragging) return

  const dx = e.clientX - startX
  const dy = e.clientY - startY

  canvas.value.addOffset(dx, dy)
  canvas.value.draw()

  startX = e.clientX
  startY = e.clientY
}

function resetDragging(_e: MouseEvent) {
  isDragging = false
}

function handleZoom(e: WheelEvent) {
  if (!canvas.value) return

  if (e.deltaY > 0) {
    zoomLevel.value = canvas.value.decrementZoom(e.clientX, e.clientY)
  } else if (e.deltaY < 0) {
    zoomLevel.value = canvas.value.incrementZoom(e.clientX, e.clientY)
  }
  canvas.value.draw()
}

function handleResetZoom() {
  if (!canvas.value) return
  zoomLevel.value = canvas.value.resetZoom()
  canvas.value.draw()
}

function handleResetOffset() {
  if (!canvas.value) return
  canvas.value.resetOffset()
  canvas.value.draw()
  updateMouseCoordinates(lastMousePos.value.x, lastMousePos.value.y)
}

onMounted(() => {
  canvasRef.value?.addEventListener('mousedown', setDragging)
  canvasRef.value?.addEventListener('mousemove', handleDragging)
  canvasRef.value?.addEventListener('mouseup', resetDragging)
  canvasRef.value?.addEventListener('mouseleave', resetDragging)
  canvasRef.value?.addEventListener('wheel', handleZoom)
})

onUnmounted(() => {
  canvasRef.value?.removeEventListener('mousedown', setDragging)
  canvasRef.value?.removeEventListener('mousemove', handleDragging)
  canvasRef.value?.removeEventListener('mouseup', resetDragging)
  canvasRef.value?.removeEventListener('mouseleave', resetDragging)
  canvasRef.value?.removeEventListener('wheel', handleZoom)
})

function updateMouseCoordinates(mouseX: number, mouseY: number) {
  if (!canvas.value) return

  const [x, y] = canvas.value.getCoordFromAbsolutePosition(mouseX, mouseY)
  const stepInUnits = canvas.value.grid.stepInUnits

  mousePos.value.x = formatCoord(x, stepInUnits)
  mousePos.value.y = formatCoord(y, stepInUnits)

  lastMousePos.value.x = mouseX
  lastMousePos.value.y = mouseY

  isOverPlotStroke.value = canvas.value.isTouchingPlotStroke(mouseX, mouseY)
}

function handleMouseMove(e: MouseEvent) {
  updateMouseCoordinates(e.clientX, e.clientY)
}

watch(zoomLevel, () => updateMouseCoordinates(lastMousePos.value.x, lastMousePos.value.y))

onMounted(() => {
  document.addEventListener('mousemove', handleMouseMove)
})

onUnmounted(() => {
  document.removeEventListener('mousemove', handleMouseMove)
})

function handleResize() {
  if (!canvas.value) return
  canvas.value.setSize(window.innerWidth, window.innerHeight)
  canvas.value.draw()
  updateMouseCoordinates(lastMousePos.value.x, lastMousePos.value.y)
}

onMounted(() => {
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <InputPanel :canvas />
  <main>
    <div class="relative w-screen h-screen text-white">
      <ul class="absolute top-2 right-2 flex items-center gap-2 text-slate-700">
        <li>
          <button
            title="Reset Position"
            class="bg-slate-100 rounded-md shadow-sm z-50 p-0.5 px-1.5"
            @click="handleResetOffset"
          >
            Reset Position
          </button>
        </li>
        <li>
          <button
            title="Reset Zoom"
            class="bg-slate-100 rounded-md shadow-sm z-50 p-0.5 px-1.5"
            @click="handleResetZoom"
          >
            Reset Zoom {{ formatNumberKeepingPrecision(zoomLevel * 100) }}%
          </button>
        </li>
      </ul>
      <ul class="absolute bottom-2 right-2 flex items-center gap-2 text-slate-700">
        <li>
          <div class="flex items-center gap-2">
            <input type="checkbox" v-model="drawPoints" />
            Draw Points
          </div>
        </li>
      </ul>
      <canvas ref="canvasRef" class="size-full" />
    </div>
  </main>
  <span
    class="absolute"
    :class="`${isOverPlotStroke ? 'text-slate-700' : 'text-slate-300'}`"
    :style="{ top: `${lastMousePos.y + 10}px `, left: `${lastMousePos.x + 15}px` }"
  >
    ({{ mousePos.x }}, {{ mousePos.y }})
  </span>
</template>
