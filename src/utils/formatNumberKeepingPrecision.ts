export function formatNumberKeepingPrecision(num: number) {
  const threshold = 1
  let out = num.toString()

  let decimalDigits = 0
  while (true) {
    out = num.toFixed(decimalDigits)

    const [base, decimal] = out.split('.')

    if (!decimal && Number(base) > threshold) {
      break
    }

    if (decimal && Number(decimal) > threshold) {
      break
    }

    decimalDigits++
  }

  return out
}
