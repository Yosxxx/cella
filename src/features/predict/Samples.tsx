import { Shuffle } from 'lucide-react'
import type { ReactNode } from 'react'
import { filledDraft, type Draft } from '@/lib/draft'
import { sampleId } from '@/lib/history'
import { bandOf, formatPercent } from '@/model/bands'
import { probability } from '@/model/model'
import samples from '@/model/samples.json'

/** One sample from each of three bands. */
const SHOWN_ROWS = [224, 86, 172]
const SHOWN_SAMPLES = SHOWN_ROWS.map((row) => samples.find((sample) => sample.row === row)!)

/** Starts the label of a random case, which is also how its card knows it is selected. */
const RANDOM_LABEL = 'Dataset row'

type SamplesProps = {
  result: Draft['result']
  onSelect: (draft: Draft) => void
  onClear: () => void
}

/** Cards that fill the form with a real case from the dataset. */
export function Samples({ result, onSelect, onClear }: SamplesProps) {
  async function selectRandomCase() {
    const { default: cases } = await import('@/model/cases.json')
    const [row, malignant, ...values] = cases[Math.floor(Math.random() * cases.length)]
    const diagnosis = malignant ? 'malignant' : 'benign'
    onSelect(filledDraft(sampleId(row), values, `${RANDOM_LABEL} ${row}, recorded ${diagnosis}`))
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {SHOWN_SAMPLES.map(({ row, values }) => {
        const p = probability(values)
        const selected = result !== null && values.every((value, i) => value === result.values[i])
        const select = () => onSelect(filledDraft(sampleId(row), values, `Sample row ${row}`))

        return (
          // Pressing the selected sample again empties the form.
          <SampleCard key={row} selected={selected} onPress={selected ? onClear : select}>
            <span className="block text-sm font-semibold">{bandOf(p).name}</span>
            <span className="flex flex-wrap justify-between gap-x-2 text-xs text-muted-foreground tabular-nums">
              <span>Row {row}</span>
              <span>{formatPercent(p)}</span>
            </span>
          </SampleCard>
        )
      })}

      <SampleCard
        selected={result?.label.startsWith(RANDOM_LABEL) ?? false}
        onPress={() => void selectRandomCase()}
      >
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Shuffle className="size-4 text-brand" aria-hidden="true" />
          Randomize
        </span>
        <span className="block text-xs text-muted-foreground">Any of 569 real cases</span>
      </SampleCard>
    </div>
  )
}

type SampleCardProps = {
  selected: boolean
  onPress: () => void
  children: ReactNode
}

function SampleCard({ selected, onPress, children }: SampleCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onPress}
      className="rounded-xl border px-4 py-3 text-left transition-colors hover:bg-accent aria-pressed:border-brand aria-pressed:ring-1 aria-pressed:ring-brand"
    >
      {children}
    </button>
  )
}
