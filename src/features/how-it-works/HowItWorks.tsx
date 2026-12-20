import { cn } from 'cn'
import { useEffect, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { RocCurve, ScoreHistogram } from './Charts'
import { Formula } from './Formula'
import { ModelDownload } from './ModelDownload'
import { NucleusDiagram } from './NucleusDiagram'
import { Disclaimer, ExternalLink, Page, Pill } from '@/components/shared'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { BANDS } from '@/model/bands'
import { KAGGLE_URL } from '@/model/links'
import { MEASURES } from '@/model/model'
import stats from '@/model/stats.json'

const SECTIONS = [
  ['source', 'Source'],
  ['measure', 'How to measure'],
  ['measurements', 'Measurements'],
  ['model', 'Model'],
  ['accuracy', 'Accuracy'],
  ['dataset', 'Dataset'],
  ['limits', 'Limits'],
]

const STEPS: [string, string][] = [
  ['Fine-needle aspirate', 'A thin needle draws a small sample of cells from the breast lump.'],
  ['Digitised slide', 'The cells are stained on a slide and photographed through a microscope.'],
  ['Nuclei outlined', 'Image-analysis software traces the boundary of each cell nucleus in the picture.'],
  ['Ten measurements', 'Each nucleus is measured ten ways, from its radius to how jagged its edge is.'],
  ['Thirty numbers', 'Each measurement is summarised across the nuclei as the mean, the standard error and the worst (the mean of the three largest). 10 × 3 = 30.'],
]

/** What each measurement is, how to take it from one outlined nucleus, and its formula where one is documented. */
const MEANINGS: [string, string | null][] = [
  ['Average distance from the centre of the nucleus to the points on its outline.', String.raw`r = \frac{1}{n}\sum_{j=1}^{n} \lVert \mathbf{p}_j - \mathbf{c} \rVert`],
  ['Standard deviation of the grey levels of the pixels inside the outline.', String.raw`t = \operatorname{sd}\{\, g(x) : x \text{ inside} \,\}`],
  ['Length of the outline: the distances between neighbouring outline points, added up.', String.raw`P = \sum_{j=1}^{n} \lVert \mathbf{p}_{j+1} - \mathbf{p}_j \rVert`],
  ['Pixels inside the outline, plus half of the pixels on it. Cancer cells tend to be larger.', String.raw`A = N_{\text{inside}} + \tfrac{1}{2} N_{\text{outline}}`],
  ['Compare each radius with the average of the two next to it. Small differences mean a smooth edge.', null],
  ['How far the shape is from a perfect circle.', String.raw`\frac{P^2}{A} - 1`],
  ['Draw chords between points on the outline and measure how deep the edge dips inside them.', null],
  ['Count the outline points that sit in those inward dents.', null],
  ['Take the longest line through the centre, then compare the outline’s distance from it on each side.', null],
  ['Measure the perimeter with longer and longer rulers. How fast it shrinks (the “coastline” method), minus 1.', null],
]

/** Turning one value per nucleus into the three numbers the model reads. */
const SUMMARIES = [
  ['Mean', 'The average over every nucleus you outlined.', String.raw`\bar{x} = \frac{1}{n}\sum_{k=1}^{n} x_k`],
  ['SE', 'Standard error: the standard deviation divided by the square root of the count.', String.raw`\mathrm{SE} = \frac{s}{\sqrt{n}}`],
  ['Worst', 'The mean of the three largest values.', String.raw`\tfrac{1}{3}\big(x_{(1)} + x_{(2)} + x_{(3)}\big)`],
]

const MEASURE_STEPS: [string, string][] = [
  ['Photograph the slide', 'Image the stained aspirate through the microscope at one fixed magnification, and keep it the same for every case.'],
  ['Outline the nuclei', 'Trace the edge of each clear, separate nucleus. Skip ones that overlap or are cut off. The original study used a program called Xcyt; Fiji (ImageJ) and QuPath can trace outlines too.'],
  ['Measure each nucleus', 'Take the ten measurements below from every outline, so each nucleus gets ten values.'],
  ['Summarise into thirty', 'For each measurement, work out the mean, SE and worst across the nuclei, as shown below.'],
  ['Enter or import', 'Type the thirty values into New check, or fill in the CSV or Excel template and use Import file.'],
]

const EQUATIONS = [
  [
    'Standardise each measurement',
    String.raw`z_i = \frac{x_i - \mu_i}{\sigma_i}`,
    'x is the value you enter. μ and σ are that measurement’s average and standard deviation in the training data.',
  ],
  [
    'Weigh each one and add them up',
    String.raw`s = b + \sum_{i=1}^{30} w_i z_i`,
    'w is the learned weight and b the intercept. Each w × z is what “What moved it” shows.',
  ],
  [
    'Turn the total into a probability',
    String.raw`p = \frac{1}{1 + e^{-s}}`,
    'p is always between 0 and 1. A total of 0 means 50%.',
  ],
]

const { tp, fp, fn, tn } = stats
const total = tp + fp + fn + tn
const percent = (value: number) => `${(value * 100).toFixed(1)}%`

const METRICS = [
  ['Accuracy', percent((tp + tn) / total), 'How often it is right.', String.raw`\frac{TP + TN}{\text{all}} = \frac{${tp + tn}}{${total}}`],
  ['Sensitivity', percent(tp / (tp + fn)), 'Share of cancers it catches.', String.raw`\frac{TP}{TP + FN} = \frac{${tp}}{${tp + fn}}`],
  ['Specificity', percent(tn / (tn + fp)), 'Share of benign lumps it clears.', String.raw`\frac{TN}{TN + FP} = \frac{${tn}}{${tn + fp}}`],
  ['Precision', percent(tp / (tp + fp)), 'How often “malignant” is right.', String.raw`\frac{TP}{TP + FP} = \frac{${tp}}{${tp + fp}}`],
  ['F1 score', percent((2 * tp) / (2 * tp + fp + fn)), 'Balance of precision and sensitivity.', String.raw`\frac{2\,TP}{2\,TP + FP + FN} = \frac{${2 * tp}}{${2 * tp + fp + fn}}`],
  ['ROC AUC', stats.auc.toFixed(3), 'Chance a cancer outscores a benign lump.', String.raw`P\big(s_{\text{malignant}} > s_{\text{benign}}\big)`],
]

const MATRIX = [
  ['Benign', [[tn, 'True negative', 'text-normal'], [fp, 'False alarm', 'text-uncertain']]],
  ['Malignant', [[fn, 'Missed cancer', 'text-malignant'], [tp, 'Cancer caught', 'text-normal']]],
] as const

const MODELS: [string, number][] = [
  ['Logistic regression', 0.98],
  ['Random forest', 0.98],
  ['SVM', 0.98],
  ['XGBoost', 0.97],
  ['Decision tree', 0.94],
  ['Naive Bayes', 0.94],
]

const DATASET: [string, ReactNode][] = [
  ['Name', 'Breast Cancer Wisconsin (Diagnostic)'],
  ['Created by', 'Dr. William H. Wolberg, W. Nick Street and Olvi L. Mangasarian, University of Wisconsin–Madison'],
  ['Published', '1995, UCI Machine Learning Repository'],
  ['Cases', '569: 357 benign (63%), 212 malignant (37%)'],
  ['Inputs', '30 features from digitised fine-needle-aspirate images'],
  ['Training split', '70% train / 30% test, random_state 42'],
  ['Licence', 'CC BY 4.0'],
  ['Download', <ExternalLink href={KAGGLE_URL}>Dataset on Kaggle</ExternalLink>],
]

const LIMITS = [
  ['One source', 'One hospital in the early 1990s. Performance elsewhere is unknown.'],
  ['One test', 'Checked once on 171 held-out cases, never in a real clinic.'],
  ['Needs software', 'It reads measurements from image analysis, not raw slides.'],
  ['Not calibrated', 'Treat a score as a ranking, not as your actual risk.'],
]

function Steps({ steps }: { steps: [string, string][] }) {
  return (
    <ol className="ml-4 flex flex-col gap-7">
      {steps.map(([title, text], i) => (
        <li key={title} className="relative pl-9">
          {/* Joins this step to the next, so the last one has no tail. */}
          {i < steps.length - 1 && <span className="absolute top-8 -bottom-7 left-0 w-px -translate-x-1/2 bg-border" />}
          <span className="absolute top-0 -left-4 flex size-8 items-center justify-center rounded-lg border bg-card text-sm font-semibold">
            {i + 1}
          </span>
          <h3 className="pt-1 text-[15px] font-semibold">{title}</h3>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">{text}</p>
        </li>
      ))}
    </ol>
  )
}

function Section(props: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={props.id} className="flex scroll-mt-6 flex-col gap-5 border-t pt-8">
      <div>
        <h2 className="title">{props.title}</h2>
        {props.intro && <p className="mt-2 max-w-2xl text-[15px] leading-6 text-muted-foreground">{props.intro}</p>}
      </div>
      {props.children}
    </section>
  )
}

export default function HowItWorks() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])

  return (
    <Page
      title="How it works"
      subtitle="Where the thirty numbers come from, what the model does with them, and how far you can trust it."
    >
      <nav aria-label="On this page" className="-mt-4 flex flex-wrap gap-2">
        {SECTIONS.map(([id, name]) => (
          <a key={id} href={`#${id}`} className="rounded-lg border bg-card px-3.5 py-1.5 text-[13px] font-medium hover:border-brand hover:text-brand">
            {name}
          </a>
        ))}
      </nav>

      <Section id="source" title="From a needle to thirty numbers">
        <Steps steps={STEPS} />
      </Section>

      <Section
        id="measure"
        title="How to take the measurements"
        intro="If you have a digitised slide, this is how to get the thirty numbers yourself."
      >
        <Steps steps={MEASURE_STEPS} />

        <div className="mt-4">
          <h3 className="text-base font-semibold">Outlining one nucleus</h3>
          <p className="mt-1 mb-5 text-[13px] text-muted-foreground">
            What step 2 looks like, and the parts of the outline that steps 3 and 4 measure.
          </p>
          <NucleusDiagram />
        </div>

        <div className="mt-4">
          <h3 className="text-base font-semibold">From many nuclei to three numbers</h3>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Here x is one measurement taken from each of the n nuclei, and x₍₁₎ is the largest.
          </p>
          <ul className="mt-4 divide-y border-y">
            {SUMMARIES.map(([name, text, tex]) => (
              <li key={name} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[1fr_16rem] sm:items-center">
                <div>
                  <h4 className="text-[15px] font-semibold">{name}</h4>
                  <p className="mt-0.5 text-sm leading-6 text-muted-foreground">{text}</p>
                </div>
                <Formula tex={tex} />
              </li>
            ))}
          </ul>
        </div>

        <p className="border-l-2 border-uncertain pl-4 text-sm leading-6 text-muted-foreground">
          <span className="font-semibold text-foreground">Scale matters.</span> The model learned from values measured
          by the original software at its own image scale. Values from another tool or magnification can be larger or
          smaller for the same cells, and the score is then unreliable. New check marks any value outside the range
          seen in training.
        </p>
      </Section>

      <Section id="measurements" title="The ten measurements" intro="What to measure on each outlined nucleus.">
        <dl className="divide-y border-y">
          {MEASURES.map((name, i) => {
            const [how, tex] = MEANINGS[i]
            return (
              <div key={name} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[11rem_1fr_16rem] sm:items-center">
                <dt className="text-[15px] font-semibold">{name}</dt>
                <dd className="text-sm leading-6 text-muted-foreground">{how}</dd>
                <dd>{tex && <Formula tex={tex} />}</dd>
              </div>
            )
          })}
        </dl>
      </Section>

      <Section
        id="model"
        title="The model"
        intro="A logistic regression from scikit-learn. It standardises each input, weighs them, adds them up and squeezes the total into a probability."
      >
        <div className="divide-y border-y">
          {EQUATIONS.map(([title, tex, note]) => (
            <div key={title} className="grid gap-x-8 gap-y-2 py-6 md:grid-cols-[1fr_18rem] md:items-center">
              <div>
                <h3 className="text-[15px] font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{note}</p>
              </div>
              <Formula tex={tex} className="text-lg" />
            </div>
          ))}
        </div>

        <ModelDownload />

        <h3 className="mt-4 text-base font-semibold">Reading a score</h3>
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
      </Section>

      <Section
        id="accuracy"
        title="How accurate it is"
        intro={`Measured on ${total} cases the model never saw while training, calling a case malignant at 50% or more.`}
      >
        <ul className="divide-y border-y">
          {METRICS.map(([name, value, meaning, tex]) => (
            <li key={name} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-5 sm:grid-cols-[10rem_1fr_14rem]">
              <p className="text-3xl leading-none font-semibold tracking-tight tabular-nums">{value}</p>
              <div className="max-sm:text-right">
                <h3 className="text-[15px] font-semibold">{name}</h3>
                <p className="text-[13px] leading-5 text-muted-foreground">{meaning}</p>
              </div>
              <Formula tex={tex} className="text-[13px] max-sm:col-span-2" />
            </li>
          ))}
        </ul>

        <div className="mt-4">
          <h3 className="text-base font-semibold">Where the scores fell</h3>
          <p className="mt-1 mb-8 text-[13px] text-muted-foreground">
            Most cases land at one end or the other. The few in the middle are where it can be wrong.
          </p>
          <ScoreHistogram />
        </div>

        <div className="mt-4 grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="mb-4 text-base font-semibold">Right and wrong</h3>
            <table className="w-full text-center">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <td />
                  <th scope="col" className="pb-2 font-medium">Said benign</th>
                  <th scope="col" className="pb-2 font-medium">Said malignant</th>
                </tr>
              </thead>
              <tbody>
                {MATRIX.map(([truth, cells]) => (
                  <tr key={truth} className="border-t">
                    <th scope="row" className="pr-2 text-left text-xs font-medium text-muted-foreground">{truth}</th>
                    {cells.map(([n, name, colour]) => (
                      <td key={name} className={cn('border-l py-4', colour)}>
                        <span className="block text-2xl leading-none font-semibold">{n}</span>
                        <span className="text-[11px]">{name}</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <h3 className="mb-4 text-base font-semibold">ROC curve</h3>
            <RocCurve />
          </div>
        </div>

        <div className="mt-4">
          <h3 className="mb-4 text-base font-semibold">Six models compared</h3>
          <ul className="flex flex-col gap-3 text-[13px]">
            {MODELS.map(([name, accuracy], i) => (
              <li key={name} className={cn('flex items-center gap-3', i === 0 && 'font-semibold text-brand')}>
                <span className="w-32 shrink-0 md:w-40">{name}</span>
                <span className="h-2 flex-1 rounded-full bg-muted" aria-hidden="true">
                  <span
                    className={cn('block h-full rounded-full', i === 0 ? 'bg-brand' : 'bg-input')}
                    style={{ width: `${((accuracy - 0.9) / 0.1) * 100}%` }}
                  />
                </span>
                <span className="w-24 shrink-0 text-right whitespace-nowrap tabular-nums">
                  {accuracy.toFixed(2)}
                  {i === 0 && <span className="ml-2 text-muted-foreground">in use</span>}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            Test accuracy from the notebook. Bars start at 0.90. Logistic regression was kept because it ties for best
            and its weights can be explained.
          </p>
        </div>
      </Section>

      <Section id="dataset" title="The dataset">
        <dl className="divide-y border-y">
          {DATASET.map(([term, meaning]) => (
            <div key={term} className="grid grid-cols-[7.5rem_1fr] gap-3 py-3.5 text-sm sm:grid-cols-[13rem_1fr]">
              <dt className="text-muted-foreground">{term}</dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-muted-foreground">
          Cite as: Wolberg, W., Mangasarian, O., Street, N. &amp; Street, W. (1995). Breast Cancer Wisconsin
          (Diagnostic). UCI Machine Learning Repository.
        </p>
      </Section>

      <Section id="limits" title="What it cannot do" intro="It supports a clinician. It never replaces one.">
        <dl className="divide-y border-y">
          {LIMITS.map(([title, text]) => (
            <div key={title} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[13rem_1fr]">
              <dt className="text-[15px] font-semibold">{title}</dt>
              <dd className="text-sm leading-6 text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Disclaimer />
    </Page>
  )
}
