import weights from './model.json' with { type: 'json' }

/** The thirty column names of the dataset: 10 means, then 10 standard errors, then 10 worst values. */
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
]

export const STATS = ['Mean', 'SE', 'Worst']

/** The position in FEATURES of one measure and one statistic. */
export function featureIndex(measureIndex: number, statIndex: number) {
  return statIndex * MEASURES.length + measureIndex
}

/** A short name for a feature, such as "Texture, worst". */
function featureLabel(index: number) {
  const measure = MEASURES[index % MEASURES.length].replace('dimension', 'dim.')
  const stat = STATS[Math.floor(index / MEASURES.length)]
  return `${measure}, ${stat === 'SE' ? stat : stat.toLowerCase()}`
}

/** Each feature's push on the log-odds: weight × standardised value. */
function contributions(values: readonly number[]) {
  return values.map((value, i) => (weights.coef[i] * (value - weights.mean[i])) / weights.scale[i])
}

/** Probability of malignancy, the same maths as the scikit-learn pipeline. */
export function probability(values: readonly number[]) {
  const logOdds = contributions(values).reduce((sum, push) => sum + push, weights.intercept)
  return 1 / (1 + Math.exp(-logOdds))
}

/** The features that moved the score most, strongest first. */
export function topDrivers(values: readonly number[], count: number) {
  return contributions(values)
    .map((push, index) => ({ label: featureLabel(index), push }))
    .sort((a, b) => Math.abs(b.push) - Math.abs(a.push))
    .slice(0, count)
}

export function isOutsideTraining(index: number, value: number) {
  return value < weights.min[index] || value > weights.max[index]
}
