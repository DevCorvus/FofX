export function hasMinDigits(num: number, minDigits: number) {
  if (minDigits <= 0) {
    throw new Error('Minimum digits must be a positive integer.')
  }

  const absNum = Math.abs(num)
  const threshold = Math.pow(10, minDigits - 1)

  return absNum >= threshold
}
