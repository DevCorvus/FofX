import { formatCoord } from '@/utils/formatCoord'
import { isNegative } from '@/utils/isNegative'

export type MathFunc = (x: number) => number

interface Plot {
  id: number
  func: MathFunc
  color: string
  path?: Path2D
}

export class GraphPlotter {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private plots: Plot[]
  private currentPlotIdForGeneration: number

  private zoom: number
  private basePadding: number
  private targetGridPixelSpacing: number

  private offsetX: number
  private offsetY: number

  private drawPoints: boolean

  private readonly pixelThreshold: number
  private readonly halfPixel: number

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas

    const ctx = this.canvas.getContext('2d')
    if (!ctx) throw new Error('Could not initialize 2D canvas context')

    this.ctx = ctx
    this.ctx.imageSmoothingEnabled = true
    this.ctx.strokeStyle = 'black'

    this.plots = []

    this.zoom = 1
    this.basePadding = 50
    this.targetGridPixelSpacing = 70

    this.offsetX = 0
    this.offsetY = 0

    this.drawPoints = true

    this.currentPlotIdForGeneration = 1

    const ptr = window.devicePixelRatio || 1

    this.pixelThreshold = ptr * 2
    this.halfPixel = ptr / 2
  }

  private get center() {
    return {
      x: this.canvas.width / 2 + this.offsetX,
      y: this.canvas.height / 2 + this.offsetY,
    }
  }

  private get scale() {
    return this.basePadding * this.zoom
  }

  get grid() {
    const currentScale = this.scale
    const roughStepInUnits = this.targetGridPixelSpacing / currentScale
    const magnitude = Math.pow(10, Math.floor(Math.log10(roughStepInUnits)))
    const normalizedStep = roughStepInUnits / magnitude

    let niceNormalizedStep
    if (normalizedStep < 2) {
      niceNormalizedStep = 1
    } else if (normalizedStep < 5) {
      niceNormalizedStep = 2
    } else {
      niceNormalizedStep = 5
    }

    const stepInUnits = niceNormalizedStep * magnitude
    const pixelSpacing = stepInUnits * currentScale

    return { stepInUnits, pixelSpacing }
  }

  private get fontSize() {
    return this.grid.pixelSpacing * 0.25
  }

  private get averageCharWidth() {
    return this.ctx.measureText('0').width
  }

  getCoordFromAbsolutePosition(x: number, y: number): [number, number] {
    return [
      ((x - this.center.x) * this.grid.stepInUnits) / this.grid.pixelSpacing,
      ((this.center.y - y) * this.grid.stepInUnits) / this.grid.pixelSpacing,
    ]
  }

  isTouchingPlotStroke(x: number, y: number): boolean {
    for (const plot of this.plots) {
      if (plot.path && this.ctx.isPointInStroke(plot.path, x, y)) {
        return true
      }
    }
    return false
  }

  incrementZoom(x?: number, y?: number) {
    const zoomFactor = 1.1

    if (x && y) {
      const vecToPosX = x - this.center.x
      const vecToPosY = y - this.center.y

      this.offsetX += vecToPosX * (1 - zoomFactor)
      this.offsetY += vecToPosY * (1 - zoomFactor)
    }

    this.zoom *= zoomFactor
    return this.zoom
  }

  decrementZoom(x?: number, y?: number) {
    const zoomFactor = 0.9

    if (x && y) {
      const vecToPosX = x - this.center.x
      const vecToPosY = y - this.center.y

      this.offsetX += vecToPosX * (1 - zoomFactor)
      this.offsetY += vecToPosY * (1 - zoomFactor)
    }

    this.zoom *= zoomFactor
    return this.zoom
  }

  resetZoom() {
    this.zoom = 1
    return this.zoom
  }

  resetOffset() {
    this.offsetX = 0
    this.offsetY = 0
  }

  setDrawPoints(value: boolean) {
    this.drawPoints = value
  }

  setSize(width: number, height: number) {
    this.canvas.width = width
    this.canvas.height = height
  }

  private clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
  }

  draw() {
    this.clear()
    this.drawGrid()
    this.drawCrosspieces()
    this.drawCoordinates()
    for (const plot of this.plots) {
      this.plot(plot.id)
    }
  }

  private drawCrosspieces() {
    this.ctx.lineWidth = 2
    this.ctx.strokeStyle = 'black'

    this.ctx.beginPath()
    this.ctx.moveTo(this.center.x, 0)
    this.ctx.lineTo(this.center.x, this.canvas.height)
    this.ctx.stroke()

    this.ctx.beginPath()
    this.ctx.moveTo(0, this.center.y)
    this.ctx.lineTo(this.canvas.width, this.center.y)
    this.ctx.stroke()
  }

  private drawGrid() {
    this.ctx.lineWidth = 1
    this.ctx.strokeStyle = '#c2c2c2'
    this.ctx.beginPath()

    const firstVerticalLine = this.center.x % this.grid.pixelSpacing
    for (let x = firstVerticalLine; x <= this.canvas.width; x += this.grid.pixelSpacing) {
      this.ctx.moveTo(x, 0)
      this.ctx.lineTo(x, this.canvas.height)
    }
    for (let x = firstVerticalLine - this.grid.pixelSpacing; x >= 0; x -= this.grid.pixelSpacing) {
      this.ctx.moveTo(x, 0)
      this.ctx.lineTo(x, this.canvas.height)
    }

    const firstHorizontalLine = this.center.y % this.grid.pixelSpacing
    for (let y = firstHorizontalLine; y <= this.canvas.height; y += this.grid.pixelSpacing) {
      this.ctx.moveTo(0, y)
      this.ctx.lineTo(this.canvas.width, y)
    }
    for (
      let y = firstHorizontalLine - this.grid.pixelSpacing;
      y >= 0;
      y -= this.grid.pixelSpacing
    ) {
      this.ctx.moveTo(0, y)
      this.ctx.lineTo(this.canvas.width, y)
    }

    this.ctx.stroke()
  }

  private drawCoordinates() {
    const { pixelSpacing, stepInUnits } = this.grid
    this.ctx.font = `${this.fontSize}px sans`
    this.ctx.fillStyle = 'black'

    this.ctx.textAlign = 'center'
    this.ctx.textBaseline = 'top'

    const padding = 5

    const startCInPosX = Math.max(1, Math.ceil(-this.center.x / pixelSpacing))
    for (let c = startCInPosX; ; ++c) {
      const xPos = this.center.x + c * pixelSpacing

      if (xPos > this.canvas.width) break

      let yPos: number

      if (this.center.y < 0) {
        yPos = padding
      } else if (this.center.y > this.canvas.height) {
        yPos = this.canvas.height - padding * 3
      } else {
        yPos = this.center.y + padding
      }

      const coordValue = c * stepInUnits
      this.ctx.fillText(formatCoord(coordValue, stepInUnits), xPos, yPos)
    }

    const startCInNegX = Math.max(1, Math.ceil((this.center.x - this.canvas.width) / pixelSpacing))
    for (let c = startCInNegX; ; ++c) {
      const xPos = this.center.x - c * pixelSpacing

      if (xPos < 0) break

      let yPos: number

      if (this.center.y < 0) {
        yPos = padding
      } else if (this.center.y > this.canvas.height) {
        yPos = this.canvas.height - padding * 3
      } else {
        yPos = this.center.y + padding
      }

      const coordValue = -c * stepInUnits
      this.ctx.fillText(formatCoord(coordValue, stepInUnits), xPos, yPos)
    }

    this.ctx.textAlign = 'right'
    this.ctx.textBaseline = 'middle'

    const startCInNegY = Math.max(1, Math.ceil((this.center.y - this.canvas.height) / pixelSpacing))
    for (let c = startCInNegY; ; ++c) {
      const yPos = this.center.y - c * pixelSpacing

      if (yPos < 0) break

      const coordValue = c * stepInUnits
      const formattedCoordValue = formatCoord(coordValue, stepInUnits)

      let xPos: number

      if (this.center.x < 0) {
        const isNegative = formattedCoordValue.startsWith('-')
        const extraPaddingForDigits =
          this.averageCharWidth * formattedCoordValue.length - (isNegative ? 2 : 1)

        xPos = padding + extraPaddingForDigits
      } else if (this.center.x > this.canvas.width) {
        xPos = this.canvas.width - padding
      } else {
        xPos = this.center.x - padding
      }

      this.ctx.fillText(formattedCoordValue, xPos, yPos)
    }

    const startCInPosY = Math.max(1, Math.ceil(-this.center.y / pixelSpacing))
    for (let c = startCInPosY; ; ++c) {
      const yPos = this.center.y + c * pixelSpacing

      if (yPos > this.canvas.height) break

      const coordValue = -c * stepInUnits
      const formattedCoordValue = formatCoord(coordValue, stepInUnits)

      let xPos: number

      if (this.center.x < 0) {
        const isNegative = formattedCoordValue.startsWith('-')
        const extraPaddingForDigits =
          this.averageCharWidth * formattedCoordValue.length - (isNegative ? 2 : 1)

        xPos = padding + extraPaddingForDigits
      } else if (this.center.x > this.canvas.width) {
        xPos = this.canvas.width - padding
      } else {
        xPos = this.center.x - padding
      }

      this.ctx.fillText(formattedCoordValue, xPos, yPos)
    }

    this.ctx.fillText('0', this.center.x - padding, this.center.y + padding + this.fontSize / 2)
  }

  addPlot(f: MathFunc, color: string): number | null {
    if (!this.plots.some((p) => p.func === f)) {
      this.plots.push({ id: this.currentPlotIdForGeneration, func: f, color })

      const lastPlotId = this.currentPlotIdForGeneration
      this.currentPlotIdForGeneration += 1

      return lastPlotId
    }

    return null
  }

  private getPlot(id: number): Plot | null {
    return this.plots.find((p) => p.id === id) || null
  }

  private plot(id: number) {
    const p = this.getPlot(id)

    if (!p) throw new Error('Plot not found')

    p.path = new Path2D()
    this.ctx.strokeStyle = p.color
    this.ctx.lineWidth = 3

    let lastPointWasValid = false
    let prev: { x: number; y: number; canvasX: number; canvasY: number } | null = null
    let wasUpperTendency: boolean | null = null

    const pointRadius = this.ctx.lineWidth + 1
    const points: [number, number][] = []

    let yAccumulator = 0

    for (let canvasX = 0; canvasX <= this.canvas.width; canvasX++) {
      const x = (canvasX - this.center.x) / this.scale
      const y = p.func(x)

      if (!Number.isFinite(y)) {
        lastPointWasValid = false
        prev = null
        continue
      }

      const canvasY = this.center.y - y * this.scale

      if (lastPointWasValid) {
        p.path.lineTo(canvasX, canvasY)
      } else {
        p.path.moveTo(canvasX, canvasY)
      }

      if (prev !== null) {
        const yDiff = Math.abs(prev.canvasY - canvasY)
        const isCrossingZero = yDiff > this.halfPixel && isNegative(prev.y) !== isNegative(y)
        let isDifferentTendency = false

        const isUpperTendency = prev.y <= y
        yAccumulator += y - prev.y

        if (wasUpperTendency !== null && wasUpperTendency !== isUpperTendency) {
          const accumulatedPixelChange = Math.abs(yAccumulator * this.scale)

          if (accumulatedPixelChange > this.pixelThreshold) {
            isDifferentTendency = true
          }

          yAccumulator = 0
        }

        wasUpperTendency = isUpperTendency

        if (this.drawPoints && (isCrossingZero || isDifferentTendency)) {
          let shouldAddPoint = false

          if (points.length === 0) {
            shouldAddPoint = true
          } else {
            const lastPoint = points[points.length - 1]
            const lastPointXDist = Math.abs(lastPoint[0] - canvasX)
            const lastPointYDist = Math.abs(lastPoint[1] + canvasY)
            const pointLimit = pointRadius * 2

            if (lastPointXDist > pointLimit && lastPointYDist > pointLimit) {
              shouldAddPoint = true
            }
          }

          if (shouldAddPoint) {
            if (isCrossingZero) {
              points.push([canvasX, this.center.y])
            } else if (isDifferentTendency) {
              points.push([prev.canvasX, prev.canvasY])
            } else {
              points.push([canvasX, canvasY])
            }
          }
        }
      }

      lastPointWasValid = true
      if (prev !== null) {
        prev.x = x
        prev.y = y
        prev.canvasX = canvasX
        prev.canvasY = canvasY
      } else {
        prev = { x, y, canvasX, canvasY }
      }
    }

    this.ctx.stroke(p.path)

    for (const [canvasX, canvasY] of points) {
      this.ctx.beginPath()
      this.ctx.arc(canvasX, canvasY, pointRadius, 0, Math.PI * 2)
      this.ctx.fillStyle = 'black'
      this.ctx.fill()
      this.ctx.strokeStyle = p.color
      this.ctx.stroke()
    }
  }

  unplot(id: number) {
    this.plots = this.plots.filter((p) => p.id !== id)
  }

  setOffset(x: number, y: number) {
    this.offsetX = x
    this.offsetY = y
  }

  addOffset(dx: number, dy: number) {
    this.offsetX += dx
    this.offsetY += dy
  }
}
