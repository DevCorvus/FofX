export function generateRandomHexCode(): string {
  const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 'a', 'b', 'c', 'd', 'e', 'f']

  let hexCode = '#'

  while (hexCode.length < 7) {
    hexCode += digits[Math.floor(Math.random() * digits.length)]
  }

  return hexCode
}
