import weights from './model.json' with { type: 'json' }

const MAX_DECIMALS = 10

/** Accepts a decimal comma as well as a point. */
const normalise = (text: string) => text.trim().replace(',', '.')

/** The number typed in a field, or null when it is empty, negative or not a number. */
export function parseValue(text: string) {
  const digits = normalise(text)
  const value = Number(digits)
  const isValid = digits !== '' && Number.isFinite(value) && value >= 0
  return isValid ? value : null
}

function countDecimals(text: string) {
  const [, decimals = ''] = normalise(text).split('.')
  return Math.min(decimals.length, MAX_DECIMALS)
}

/**
 * The arrow buttons change the last digit shown by one. An empty field starts at
 * the average of the training data.
 */
export function stepValue(text: string, index: number, direction: 1 | -1) {
  const usualDecimals = weights.decimals[index]
  const value = parseValue(text)
  if (value === null) return weights.mean[index].toFixed(usualDecimals)

  const decimals = value === 0 ? usualDecimals : countDecimals(text)
  const step = 10 ** -decimals
  return Math.max(0, value + direction * step).toFixed(decimals)
}
