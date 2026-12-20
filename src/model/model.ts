import weights from './model.json' with { type: 'json' }

export const FEATURES: readonly string[] = weights.features
export const MEASURES = [
  'Radius',
  'Texture',
  'Perimeter',
  'Area',
  'Smoothness',
  'Compactness',
  'Concavity',
  'Concave points',
  'Symmetry',
  'Fractal dimension',
] as const
export const STATS = ['Mean', 'SE', 'Worst'] as const

/** Features are ordered as 10 means, then 10 standard errors, then 10 worst values. */
export const featureIndex = (measure: number, stat: number) => stat * MEASURES.length + measure

export function featureLabel(index: number) {
  const stat = STATS[Math.floor(index / MEASURES.length)]
  const measure = MEASURES[index % MEASURES.length]
  return `${measure === 'Fractal dimension' ? 'Fractal dim.' : measure}, ${stat === 'SE' ? 'SE' : stat.toLowerCase()}`
}

/** Each feature's push on the log-odds: weight × standardised value. */
export function contributions(values: readonly number[]) {
  return values.map((value, i) => (weights.coef[i] * (value - weights.mean[i])) / weights.scale[i])
}

/** Probability of malignancy, the same maths as the scikit-learn pipeline. */
export function probability(values: readonly number[]) {
  const z = contributions(values).reduce((sum, c) => sum + c, weights.intercept)
  return 1 / (1 + Math.exp(-z))
}

export function topDrivers(values: readonly number[], count: number) {
  return contributions(values)
    .map((push, index) => ({ index, push, label: featureLabel(index) }))
    .sort((a, b) => Math.abs(b.push) - Math.abs(a.push))
    .slice(0, count)
}

export const isOutsideTraining = (index: number, value: number) =>
  value < weights.min[index] || value > weights.max[index]
