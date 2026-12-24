import { cn } from 'cn'
import { BANDS, bandOf, formatPercent } from '@/model/bands'
import { probability, topDrivers } from '@/model/model'
import { Pill } from '@/components/shared'

export function ResultCard({ values, label }: { values: number[]; label: string }) {
  const p = probability(values)
  const band = bandOf(p)
  const drivers = topDrivers(values, 4)
  const largest = Math.abs(drivers[0].push) || 1

  return (
    <section aria-label="Result" className="border-y">
      <div className="flex flex-col gap-6 py-7">
        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 truncate text-sm font-medium text-muted-foreground">{label}</h2>
          <Pill band={band} />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-7">
          <p className={cn('text-6xl leading-none font-semibold tracking-tight tabular-nums md:text-7xl', band.text)}>
            {formatPercent(p)}
          </p>
          <div>
            <p className="title">{band.verdict}</p>
            <p className="mt-1 max-w-[65ch] text-sm text-muted-foreground">{band.advice}</p>
          </div>
        </div>

        <div>
          <div className="relative flex h-6 items-center gap-1" aria-hidden="true">
            {BANDS.map((b) => (
              <span
                key={b.key}
                className={cn('h-2.5 rounded-full', b === band ? b.fill : 'bg-border')}
                style={{ flexGrow: b.to - b.from, flexBasis: 0 }}
              />
            ))}
            <span
              className="absolute inset-y-0 w-1 -translate-x-1/2 rounded-full bg-foreground"
              style={{ left: `clamp(2px, ${p * 100}%, calc(100% - 2px))` }}
            />
          </div>
          <p className={cn('mt-1.5 text-xs font-semibold sm:hidden', band.text)}>
            {band.name} band, {band.range}
          </p>
          <div className="mt-1.5 hidden text-xs text-muted-foreground sm:flex" aria-hidden="true">
            {BANDS.map((b) => (
              <span
                key={b.key}
                className={cn('last:text-right last:whitespace-nowrap', b === band && cn('font-semibold', b.text))}
                style={{ flexGrow: b.to - b.from, flexBasis: 0 }}
              >
                {b.name} {b.range}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t py-7">
        <h3 className="mb-4 text-sm font-semibold">What moved it</h3>
        <ul className="flex flex-col gap-3 text-sm">
          {drivers.map((driver) => {
            const up = driver.push > 0
            return (
              <li key={driver.index} className="flex items-center gap-3">
                <span className="w-36 shrink-0 sm:w-44">{driver.label}</span>
                <span className="relative h-2 flex-1" aria-hidden="true">
                  <span className="absolute -inset-y-1 left-1/2 w-px bg-border" />
                  <span
                    className={cn('absolute inset-y-0 rounded-full', up ? 'left-1/2 bg-malignant' : 'right-1/2 bg-normal')}
                    style={{ width: `${(Math.abs(driver.push) / largest) * 50}%` }}
                  />
                </span>
                <span className={cn('w-16 text-right font-medium', up ? 'text-malignant' : 'text-normal')}>
                  {up ? 'Raised' : 'Lowered'}
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
