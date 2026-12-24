import { cn } from 'cn'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { parseValue } from '@/lib/draft'
import { featureIndex, isOutsideTraining, MEASURES, STATS } from '@/model/model'
import { stepValue } from '@/model/step'
import { NumberStepper } from './NumberStepper'

const columns = 'sm:grid sm:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,1fr))] sm:items-center sm:gap-3'

/** One line for a closed row. Three significant figures are enough. */
function summary(texts: string[]) {
  if (texts.every((text) => !text.trim())) return 'Empty'
  return texts
    .map((text) => {
      const value = parseValue(text)
      return value === null ? text.trim() || 'empty' : String(Number(value.toPrecision(3)))
    })
    .join(', ')
}

export function Measurements(props: {
  values: string[]
  /** Show which fields are missing or not numbers. */
  showErrors: boolean
  onChange: (index: number, update: (text: string) => string) => void
}) {
  // On phones one measurement starts open; the rest show a one-line summary.
  const [open, setOpen] = useState(() => new Set([0]))
  const toggle = (m: number) =>
    setOpen((current) => {
      const next = new Set(current)
      if (!next.delete(m)) next.add(m)
      return next
    })

  return (
    <div>
      <div className={cn(columns, 'hidden border-y py-3 text-xs font-semibold text-muted-foreground')} aria-hidden="true">
        <span>Feature</span>
        {STATS.map((stat) => (
          <span key={stat} className="pr-11 text-right">
            {stat}
          </span>
        ))}
      </div>
      {MEASURES.map((measure, m) => {
        const indexes = STATS.map((_, s) => featureIndex(m, s))
        const invalid = props.showErrors && indexes.some((i) => parseValue(props.values[i]) === null)
        const expanded = open.has(m) || invalid
        return (
          <div key={measure} className={cn(columns, 'border-b py-1 last:border-b-0 sm:py-2.5')}>
            <span className="hidden text-sm font-medium sm:block">{measure}</span>
            <button
              type="button"
              className="flex w-full items-center min-h-11 justify-between gap-3 text-sm font-medium sm:hidden"
              aria-expanded={expanded}
              onClick={() => toggle(m)}
            >
              <span className="shrink-0">{measure}</span>
              <span className="flex min-w-0 items-center gap-1 font-normal text-muted-foreground">
                {!expanded && (
                  <span className="truncate tabular-nums">{summary(indexes.map((i) => props.values[i]))}</span>
                )}
                <ChevronRight className={cn('size-4 shrink-0', expanded && 'rotate-90')} aria-hidden="true" />
              </span>
            </button>
            {indexes.map((index, s) => {
              const text = props.values[index]
              const value = parseValue(text)
              return (
                <div key={index} className={cn('mb-2 flex min-w-0 items-center gap-3 sm:mb-0', !expanded && 'hidden sm:flex')}>
                  <span className="w-11 shrink-0 text-xs text-muted-foreground sm:hidden" aria-hidden="true">
                    {STATS[s]}
                  </span>
                  <NumberStepper
                    value={text}
                    label={`${measure} ${STATS[s]}`}
                    invalid={value === null && (props.showErrors || text.trim() !== '')}
                    warning={value !== null && isOutsideTraining(index, value)}
                    onChange={(next) => props.onChange(index, () => next)}
                    onStep={(direction) => props.onChange(index, (current) => stepValue(current, index, direction))}
                  />
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
