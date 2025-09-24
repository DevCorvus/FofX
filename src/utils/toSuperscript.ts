type DigitChar = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'

const SUPERSCRIPT_DIGITS: Record<DigitChar, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
}

export function toSuperScript(numStr: string) {
  if (numStr.includes('e')) {
    const [base, exponent] = numStr.split('e')

    let superscriptExponent = ''
    for (const char of exponent) {
      if (char === '+') {
        // Do Nothing
      } else if (char === '-') {
        superscriptExponent += '⁻'
      } else {
        superscriptExponent += SUPERSCRIPT_DIGITS[char as DigitChar]
      }
    }

    return base + superscriptExponent
  }

  return numStr
}
