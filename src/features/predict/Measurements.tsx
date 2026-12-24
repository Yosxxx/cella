import { cn } from 'cn'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { NumberStepper } from './NumberStepper'
import { featureIndex, isOutsideTraining, MEASURES, STATS } from '@/model/model'
import { parseValue, stepValue } from '@/model/step'

const COLUMNS = 'sm:grid sm:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,1fr))] sm:items-center sm:gap-3'

type MeasurementsProps = {
  values: string[]
  /** Show which fields are missing or not numbers. */
  showErrors: boolean
  /** Receives a function, so a held arrow button always steps from the latest text. */
  onChange: (index: number, update: (text: string) => string) => void
}

/** Ten measures with a mean, standard error and worst value each. */
export function Measurements({ values, showErrors, onChange }: MeasurementsProps) {
  return (
    <div>
      <div className={cn(COLUMNS, 'hidden border-y py-3 text-xs font-semibold text-muted-foreground')} aria-hidden="true">
        <span>Feature</span>
        {STATS.map((stat) => (
          // The padding lines the heading up with the numbers, left of the arrows.
          <span key={stat} className="pr-11 text-right">
            {stat}
          </span>
        ))}
      </div>

      {MEASURES.map((measure, measureIndex) => (
        <MeasureRow
          key={measure}
          measure={measure}
          indexes={STATS.map((_, statIndex) => featureIndex(measureIndex, statIndex))}
          startsOpen={measureIndex === 0}
          values={values}
          showErrors={showErrors}
          onChange={onChange}
        />
      ))}
    </div>
  )
}

type MeasureRowProps = MeasurementsProps & {
  measure: string
  /** Where this measure's mean, SE and worst are in `values`. */
  indexes: number[]
  startsOpen: boolean
}

/** One measure. On phones it folds into a single line. */
function MeasureRow({ measure, indexes, startsOpen, values, showErrors, onChange }: MeasureRowProps) {
  const [open, setOpen] = useState(startsOpen)
  const texts = indexes.map((index) => values[index])
  const hasError = showErrors && texts.some((text) => parseValue(text) === null)
  const expanded = open || hasError

  return (
    <div className={cn(COLUMNS, 'border-b py-1 last:border-b-0 sm:py-2.5')}>
      <span className="hidden text-sm font-medium sm:block">{measure}</span>
      <button
        type="button"
        className="flex min-h-11 w-full items-center justify-between gap-3 text-sm font-medium sm:hidden"
        aria-expanded={expanded}
        onClick={() => setOpen(!open)}
      >
        <span className="shrink-0">{measure}</span>
        <span className="flex min-w-0 items-center gap-1 font-normal text-muted-foreground">
          {!expanded && <span className="truncate tabular-nums">{summarise(texts)}</span>}
          <ChevronRight className={cn('size-4 shrink-0', expanded && 'rotate-90')} aria-hidden="true" />
        </span>
      </button>

      {STATS.map((stat, statIndex) => {
        const index = indexes[statIndex]
        const text = values[index]
        const value = parseValue(text)
        const isFilled = text.trim() !== ''

        return (
          <div
            key={stat}
            className={cn('mb-2 flex min-w-0 items-center gap-3 sm:mb-0', !expanded && 'hidden sm:flex')}
          >
            <span className="w-11 shrink-0 text-xs text-muted-foreground sm:hidden" aria-hidden="true">
              {stat}
            </span>
            <NumberStepper
              value={text}
              label={`${measure} ${stat}`}
              invalid={value === null && (showErrors || isFilled)}
              warning={value !== null && isOutsideTraining(index, value)}
              onChange={(next) => onChange(index, () => next)}
              onStep={(direction) => onChange(index, (current) => stepValue(current, index, direction))}
            />
          </div>
        )
      })}
    </div>
  )
}

/** The values of a folded row on one line, to three significant figures. */
function summarise(texts: string[]) {
  const isEmpty = texts.every((text) => text.trim() === '')
  if (isEmpty) return 'Empty'

  return texts
    .map((text) => {
      const value = parseValue(text)
      if (value === null) return text.trim() || 'empty'
      return String(Number(value.toPrecision(3)))
    })
    .join(', ')
}
