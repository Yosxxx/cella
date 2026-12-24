import { cn } from 'cn'
import { BandBadge } from '@/components/shared'
import { BANDS, bandOf, formatPercent, type Band } from '@/model/bands'
import { probability, topDrivers } from '@/model/model'

const DRIVER_COUNT = 4

export function ResultCard({ values, label }: { values: number[]; label: string }) {
  const p = probability(values)
  const band = bandOf(p)

  return (
    <section aria-label="Result" className="divide-y border-y">
      <div className="flex flex-col gap-6 py-7">
        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 truncate text-sm font-medium text-muted-foreground">{label}</h2>
          <BandBadge band={band} />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-7">
          <p className={cn('text-6xl leading-none font-semibold tracking-tight tabular-nums md:text-7xl', band.text)}>
            {formatPercent(p)}
          </p>
          <div>
            <p className="title">{band.verdict}</p>
            <p className="mt-1 text-sm text-muted-foreground">{band.advice}</p>
          </div>
        </div>

        <BandScale p={p} current={band} />
      </div>

      <div className="py-7">
        <h3 className="mb-4 text-sm font-semibold">What moved it</h3>
        <Drivers values={values} />
      </div>
    </section>
  )
}

/** The four bands drawn to scale, with a marker at the score. */
function BandScale({ p, current }: { p: number; current: Band }) {
  const widthOf = (band: Band) => ({ flexGrow: band.to - band.from, flexBasis: 0 })

  return (
    <div>
      <div className="relative flex h-6 items-center gap-1" aria-hidden="true">
        {BANDS.map((band) => (
          <span
            key={band.key}
            className={cn('h-2.5 rounded-full', band === current ? band.fill : 'bg-border')}
            style={widthOf(band)}
          />
        ))}
        <span
          className="absolute inset-y-0 w-1 -translate-x-1/2 rounded-full bg-foreground"
          style={{ left: `clamp(2px, ${p * 100}%, calc(100% - 2px))` }}
        />
      </div>

      {/* Phones have room for the current band only. */}
      <p className={cn('mt-1.5 text-xs font-semibold sm:hidden', current.text)}>
        {current.name} band, {current.range}
      </p>
      <div className="mt-1.5 hidden text-xs text-muted-foreground sm:flex" aria-hidden="true">
        {BANDS.map((band) => (
          <span
            key={band.key}
            className={cn(
              'last:text-right last:whitespace-nowrap',
              band === current && ['font-semibold', band.text],
            )}
            style={widthOf(band)}
          >
            {band.name} {band.range}
          </span>
        ))}
      </div>
    </div>
  )
}

/** The measurements that moved the score most, as bars to the left (lowered) or right (raised). */
function Drivers({ values }: { values: number[] }) {
  const drivers = topDrivers(values, DRIVER_COUNT)
  const strongest = Math.abs(drivers[0].push) || 1

  return (
    // On phones the first column is as wide as its longest label, so no label wraps.
    <ul className="grid grid-cols-[auto_1fr_4rem] gap-3 text-sm sm:grid-cols-[11rem_1fr_4rem]">
      {drivers.map(({ label, push }) => {
        const raised = push > 0
        const halfWidth = (Math.abs(push) / strongest) * 50

        return (
          <li key={label} className="col-span-3 grid grid-cols-subgrid items-center">
            <span className="whitespace-nowrap">{label}</span>
            <span className="relative h-2" aria-hidden="true">
              <span className="absolute -inset-y-1 left-1/2 w-px bg-border" />
              <span
                className={cn(
                  'absolute inset-y-0 rounded-full',
                  raised ? 'left-1/2 bg-malignant' : 'right-1/2 bg-normal',
                )}
                style={{ width: `${halfWidth}%` }}
              />
            </span>
            <span className={cn('text-right font-medium', raised ? 'text-malignant' : 'text-normal')}>
              {raised ? 'Raised' : 'Lowered'}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
