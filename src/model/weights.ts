import weights from './model.json' with { type: 'json' }

const { features, mean, scale, coef, intercept } = weights

/** Everything needed to reproduce a score outside the app. */
export const weightsJson = () =>
  JSON.stringify(
    {
      model: 'scikit-learn StandardScaler, then LogisticRegression',
      score: 'p = 1 / (1 + exp(-(intercept + sum(coef * (x - mean) / scale))))',
      positive_class: 'malignant',
      features,
      mean,
      scale,
      coef,
      intercept,
    },
    null,
    2,
  )

/** The same numbers as a table, one row per feature. */
export const weightsRows = (): (string | number)[][] => [
  ['feature', 'coefficient', 'training_mean', 'training_scale'],
  ...features.map((name, i) => [name, coef[i], mean[i], scale[i]]),
  ['intercept', intercept, '', ''],
]
