export type BandKey = 'normal' | 'uncertain' | 'likely' | 'high'

export type Band = {
  key: BandKey
  name: string
  from: number
  to: number
  range: string
  verdict: string
  advice: string
  text: string
  fill: string
}

export const BANDS: readonly Band[] = [
  {
    key: 'normal',
    name: 'Normal',
    from: 0,
    to: 0.35,
    range: '0–35%',
    verdict: 'Benign, low likelihood',
    advice: 'Below the 35% review line. Routine follow-up as usual.',
    text: 'text-normal',
    fill: 'bg-normal',
  },
  {
    key: 'uncertain',
    name: 'Uncertain',
    from: 0.35,
    to: 0.65,
    range: '35–65%',
    verdict: 'Too close to call',
    advice: 'Check the inputs and get a second opinion.',
    text: 'text-uncertain',
    fill: 'bg-uncertain',
  },
  {
    key: 'likely',
    name: 'Likely',
    from: 0.65,
    to: 0.9,
    range: '65–90%',
    verdict: 'Likely malignant',
    advice: 'Above the 65% line. A clinician should confirm with further tests.',
    text: 'text-malignant',
    fill: 'bg-malignant',
  },
  {
    key: 'high',
    name: 'Highly likely',
    from: 0.9,
    to: 1,
    range: '≥90%',
    verdict: 'Highly likely malignant',
    advice: 'Above the 90% line. Refer for clinical review.',
    text: 'text-malignant',
    fill: 'bg-malignant-deep',
  },
]

export const bandOf = (p: number): Band => BANDS.findLast((band) => p >= band.from) ?? BANDS[0]

/** One decimal, without ever claiming exactly 0% or 100%. */
export function formatPercent(p: number) {
  if (p < 0.001) return '<0.1%'
  if (p > 0.999) return '>99.9%'
  return `${(p * 100).toFixed(1)}%`
}
