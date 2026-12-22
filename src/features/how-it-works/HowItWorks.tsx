import { useEffect, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Formula } from './Formula'
import { ModelDownload } from './ModelDownload'
import { NucleusDiagram } from './NucleusDiagram'
import { Disclaimer, ExternalLink, Facts, Page, Pill, Section } from '@/components/shared'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { BANDS } from '@/model/bands'
import { KAGGLE_URL } from '@/model/links'
import { MEASURES } from '@/model/model'
import stats from '@/model/stats.json'

/** In the order of MEASURES. */
const MEANINGS = [
  'Centre to edge, on average',
  'Variation in grey level',
  'Length of the outline',
  'Size inside the outline',
  'Local change in radius',
  'Perimeter² ÷ area − 1',
  'Depth of the dents',
  'Outline points in dents',
  'Difference between halves',
  'Roughness of the edge',
]

const SCORE = String.raw`p = \frac{1}{1 + e^{-s}}, \qquad s = b + \sum_{i=1}^{30} w_i \, \frac{x_i - \mu_i}{\sigma_i}`

const { tp, fp, fn, tn } = stats
const total = tp + fp + fn + tn
const percent = (value: number) => `${(value * 100).toFixed(1)}%`

const METRICS = [
  ['Correct', percent((tp + tn) / total)],
  ['Cancers caught', percent(tp / (tp + fn))],
  ['Benign cleared', percent(tn / (tn + fp))],
]

const DATA: [string, ReactNode][] = [
  ['Dataset', <ExternalLink href={KAGGLE_URL}>Breast Cancer Wisconsin (Diagnostic)</ExternalLink>],
  ['Cases', '569: 357 benign, 212 malignant'],
  ['Credit', 'Wolberg, Street and Mangasarian, 1995, via UCI. CC BY 4.0.'],
  ['Limits', 'One hospital, early 1990s, never tested in a clinic. A score ranks cases; it is not a personal risk.'],
]

export default function HowItWorks() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])

  return (
    <Page title="How it works" subtitle="From cell nuclei to a score.">
      <Section id="measure" title="Measure">
        <ol className="copy list-decimal space-y-1 pl-5 marker:text-muted-foreground">
          <li>Outline each clear nucleus on a stained slide.</li>
          <li>Measure every outline in the ten ways below.</li>
          <li>Take the mean, standard error and worst (mean of the three largest) of each.</li>
        </ol>
        <NucleusDiagram />
        <dl className="grid gap-x-10 border-b text-sm sm:grid-cols-2">
          {MEASURES.map((name, i) => (
            <div key={name} className="grid grid-cols-[8.5rem_1fr] gap-3 border-t py-2.5">
              <dt className="font-medium">{name}</dt>
              <dd className="text-muted-foreground">{MEANINGS[i]}</dd>
            </div>
          ))}
        </dl>
        <p className="copy text-muted-foreground">
          Other software or magnifications can give a different scale, which makes the score unreliable.
        </p>
      </Section>

      <Section title="Score" intro="A logistic regression weighs the thirty values and turns the total into a probability.">
        <Formula tex={SCORE} />
        <Table>
          <TableHeader>
            {/* Nothing here is clickable, so the rows have no hover highlight. */}
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-0">Result</TableHead>
              <TableHead>Score</TableHead>
              <TableHead className="pr-0 text-right">Malignant in testing</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {BANDS.map((band, i) => (
              <TableRow key={band.key} className="hover:bg-transparent">
                <TableCell className="py-3 pl-0">
                  <Pill band={band} />
                </TableCell>
                <TableCell className="tabular-nums">{band.range}</TableCell>
                <TableCell className="pr-0 text-right tabular-nums">
                  {stats.bands[i].malignant} of {stats.bands[i].total}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <ModelDownload />
      </Section>

      <Section
        title="Accuracy"
        intro={`On ${total} cases it never saw, calling 50% or more malignant: ${fp} false alarms and ${fn} missed cancer.`}
      >
        <dl className="grid grid-cols-3 gap-4">
          {METRICS.map(([name, value]) => (
            <div key={name} className="flex flex-col-reverse justify-end gap-1.5">
              <dt className="text-sm text-muted-foreground">{name}</dt>
              <dd className="figure max-sm:text-2xl">{value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Data">
        <Facts rows={DATA} />
      </Section>
      <Disclaimer />
    </Page>
  )
}
