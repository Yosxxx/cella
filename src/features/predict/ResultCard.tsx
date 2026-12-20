import { cn } from 'cn'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BANDS, bandOf, formatPercent } from '@/model/bands'
import { probability, topDrivers } from '@/model/model'
import weights from '@/model/model.json'
import stats from '@/model/stats.json'
import { Pill } from '@/components/shared'

const format = (value: number) => String(Number(value.toPrecision(3)))

export function ResultCard({ values, label }: { values: number[]; label: string }) {
  const p = probability(values)
  const band = bandOf(p)
  const tested = stats.bands[BANDS.indexOf(band)]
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
            <p className="text-xl leading-7 font-semibold">{band.verdict}</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">{band.advice}</p>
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

      <div className="flex items-center gap-5 border-y py-4">
        <p className="shrink-0 text-3xl leading-none font-semibold tracking-tight tabular-nums">
          {tested.malignant}
          <span className="text-muted-foreground"> of {tested.total}</span>
        </p>
        <p className="text-[13px] leading-5 text-muted-foreground">
          test cases that scored in the {band.name.toLowerCase()} range turned out to be malignant.
          {tested.total < 10 && ' So few landed here that this is only a rough guide.'}
        </p>
      </div>

      <Tabs defaultValue="moved" className="gap-5 py-7">
        <TabsList className="max-sm:w-full">
          <TabsTrigger value="moved">What moved it</TabsTrigger>
          <TabsTrigger value="typical">Against typical cases</TabsTrigger>
        </TabsList>

        <TabsContent value="moved">
          <ul className="flex flex-col gap-3 text-[13px]">
            {drivers.map((driver) => {
              const up = driver.push > 0
              return (
                <li key={driver.index} className="flex items-center gap-3">
                  <span className="w-36 shrink-0 font-medium sm:w-44">{driver.label}</span>
                  <span className="relative h-2 flex-1" aria-hidden="true">
                    <span className="absolute -inset-y-1 left-1/2 w-px bg-border" />
                    <span
                      className={cn('absolute inset-y-0 rounded-full', up ? 'left-1/2 bg-malignant' : 'right-1/2 bg-normal')}
                      style={{ width: `${(Math.abs(driver.push) / largest) * 50}%` }}
                    />
                  </span>
                  <span className={cn('w-12 text-right font-semibold tabular-nums', up ? 'text-malignant' : 'text-normal')}>
                    {up ? '+' : '−'}
                    {Math.abs(driver.push).toFixed(2)}
                  </span>
                  <span className="hidden w-28 text-xs text-muted-foreground sm:block">
                    toward {up ? 'malignant' : 'normal'}
                  </span>
                  <span className="sr-only sm:hidden">toward {up ? 'malignant' : 'normal'}</span>
                </li>
              )
            })}
          </ul>
        </TabsContent>

        <TabsContent value="typical">
          <ul className="flex flex-col gap-4">
            {drivers.map(({ index, label: name }) => {
              const at = (value: number) => {
                const share = (value - weights.min[index]) / (weights.max[index] - weights.min[index])
                return `${Math.min(1, Math.max(0, share)) * 100}%`
              }
              return (
                <li key={index} className="grid gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-[11rem_1fr]">
                  <span className="font-medium">{name}</span>
                  <span className="relative mx-1.5 h-4" aria-hidden="true">
                    <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
                    <span className="absolute top-0 h-4 w-0.5 -translate-x-1/2 bg-normal" style={{ left: at(stats.benign[index]) }} />
                    <span className="absolute top-0 h-4 w-0.5 -translate-x-1/2 bg-malignant" style={{ left: at(stats.malignant[index]) }} />
                    <span className="absolute top-0.5 size-3 -translate-x-1/2 rounded-full bg-brand ring-2 ring-background" style={{ left: at(values[index]) }} />
                  </span>
                  <span className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground sm:col-start-2">
                    <b className="font-semibold text-brand">This case {format(values[index])}</b>
                    <span className="text-normal">Benign average {format(stats.benign[index])}</span>
                    <span className="text-malignant">Malignant average {format(stats.malignant[index])}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </TabsContent>
      </Tabs>
    </section>
  )
}
