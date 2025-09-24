import { toSuperScript } from './toSuperscript'

export function formatCoord(num: number, stepInUnits: number): string {
  if (num === 0) {
    return '0'
  }

  const upperThreshold = 10000
  const lowerThreshold = 0.001

  const absNum = Math.abs(num)

  if (absNum >= upperThreshold || absNum < lowerThreshold) {
    return toSuperScript(num.toExponential(2))
  }

  const decimalPlaces = stepInUnits < 1 ? -Math.floor(Math.log10(stepInUnits)) : 0
  const precision = Math.max(0, Math.min(20, decimalPlaces))

  return num.toFixed(precision)
}
