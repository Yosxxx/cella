import weights from './model.json' with { type: 'json' }

const places = (text: string) => text.trim().replace(',', '.').split('.')[1]?.length ?? 0

/**
 * The arrow buttons change the last digit shown by one. An empty field starts at
 * the average of the training data.
 */
export function stepValue(text: string, index: number, direction: 1 | -1) {
  const value = Number(text.trim().replace(',', '.'))
  if (!text.trim() || !Number.isFinite(value)) return weights.mean[index].toFixed(weights.decimals[index])
  const digits = value === 0 ? weights.decimals[index] : Math.min(places(text), 10)
  return Math.max(0, value + direction * 10 ** -digits).toFixed(digits)
}
