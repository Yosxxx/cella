import { cn } from 'cn'
import { ChevronDown, ChevronRight, Download } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Disclaimer, Page, Pill } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { filledDraft, useDraft } from '@/lib/draft'
import { addExamples, clearHistory, exportHistory, useHistory } from '@/lib/history'
import { BANDS, bandOf, formatPercent, type BandKey } from '@/model/bands'
import { probability } from '@/model/model'

const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

function dayLabel(at: number) {
  const day = new Date(at)
  const now = new Date()
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const age = Math.round((midnight(now) - midnight(day)) / 86_400_000)
  if (age === 0) return 'Today'
  if (age === 1) return 'Yesterday'
  return day.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: day.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  })
}

export default function History() {
  const checks = useHistory()
  const [filter, setFilter] = useState<BandKey | 'all'>('all')
  const [query, setQuery] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [, setDraft] = useDraft()
  const navigate = useNavigate()

  const scored = checks.map((check) => {
    const p = probability(check.values)
    return { ...check, p, band: bandOf(p) }
  })
  const count = (key: BandKey) => scored.filter((c) => c.band.key === key).length
  const search = query.trim().toLowerCase()
  const shown = scored.filter(
    (c) => (filter === 'all' || c.band.key === filter) && c.patient.toLowerCase().includes(search),
  )
  const days = Map.groupBy(shown, (c) => dayLabel(c.at))
  const oldest = scored.at(-1)

  const sorted = scored.map((c) => c.p).sort((a, b) => a - b)
  const median = sorted.length
    ? (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.ceil((sorted.length - 1) / 2)]) / 2
    : 0
  const since = oldest && new Date(oldest.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })

  return (
    <Page
      title="History"
      subtitle="Every check you have run in this browser. Select one to open it again."
      actions={
        scored.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Download aria-hidden="true" />
                Export
                <ChevronDown aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => void exportHistory(checks, 'csv')}>CSV (.csv)</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void exportHistory(checks, 'xlsx')}>Excel (.xlsx)</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      }
    >
      {!oldest ? (
        <div className="flex flex-col items-center gap-3 border-y py-16 text-center">
          <h2 className="title">Nothing here yet</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Run a prediction and it is saved here, in this browser only.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button asChild>
              <Link to="/">Run a check</Link>
            </Button>
            <Button variant="outline" onClick={addExamples}>
              Add example records
            </Button>
          </div>
        </div>
      ) : (
        <>
          <section className="flex flex-col gap-3" aria-label="Summary">
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground tabular-nums">{scored.length}</span>{' '}
              {scored.length === 1 ? 'check' : 'checks'} since {since}.
              Median score <span className="font-semibold text-foreground tabular-nums">{formatPercent(median)}</span>.
            </p>
            <div className="flex h-2.5 gap-1" role="img" aria-label={BANDS.map((band) => `${band.name} ${count(band.key)}`).join(', ')}>
              {BANDS.map(
                (band) =>
                  count(band.key) > 0 && (
                    <span
                      key={band.key}
                      className={cn('rounded-full', band.fill)}
                      style={{ flexGrow: count(band.key), flexBasis: 0 }}
                    />
                  ),
              )}
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 lg:flex-row-reverse lg:items-center lg:justify-between">
              <Input
                type="search"
                aria-label="Search patient ID"
                placeholder="Search patient ID"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-10 px-3.5 lg:w-52"
              />
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                spacing={2}
                value={filter}
                onValueChange={(value) => setFilter((value || 'all') as BandKey | 'all')}
                aria-label="Filter by result"
                className="w-full flex-wrap lg:w-fit"
              >
                {[{ key: 'all' as const, name: 'All' }, ...BANDS].map(({ key, name }) => (
                  <ToggleGroupItem
                    key={key}
                    value={key}
                    className="rounded-lg! data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary data-[state=on]:hover:text-primary-foreground"
                  >
                    {name} {key === 'all' ? scored.length : count(key)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            {shown.length === 0 && (
              <p className="border-y py-10 text-center text-sm text-muted-foreground">No checks match this filter.</p>
            )}
            {[...days].map(([day, items]) => (
              <div key={day}>
                <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{day}</h2>
                <ul className="divide-y border-y">
                    {items.map((check) => (
                      <li key={check.id}>
                        <button
                          type="button"
                          className="flex w-full items-center gap-2.5 py-3.5 text-left md:gap-4"
                          onClick={() => {
                            setDraft(filledDraft(check.patient, check.values, check.patient || 'Saved check'))
                            navigate('/')
                          }}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">{check.patient || 'No ID'}</span>
                            <span className="block text-xs text-muted-foreground">{time.format(check.at)}</span>
                          </span>
                          <span className="hidden h-1.5 w-48 shrink-0 rounded-full bg-muted lg:block" aria-hidden="true">
                            <span
                              className={cn('block h-full min-w-1 rounded-full', check.band.fill)}
                              style={{ width: `${check.p * 100}%` }}
                            />
                          </span>
                          <span className={cn('w-16 shrink-0 text-right text-base font-semibold tabular-nums', check.band.text)}>
                            {formatPercent(check.p)}
                          </span>
                          <span className="flex w-26 shrink-0 justify-end md:w-32">
                            <Pill band={check.band} dotClassName="max-md:hidden" />
                          </span>
                          <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </section>

          <div className="flex flex-col-reverse items-center gap-3 md:flex-row md:justify-between">
            <p className="text-xs text-muted-foreground">Saved only on this device. Nothing is uploaded.</p>
            {confirming ? (
              <div className="flex items-center gap-2">
                <span className="text-[13px]">Delete all {scored.length}?</span>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    clearHistory()
                    setConfirming(false)
                  }}
                >
                  Delete
                </Button>
                <Button variant="outline" size="sm" onClick={() => setConfirming(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setConfirming(true)}>
                Clear history
              </Button>
            )}
          </div>
        </>
      )}
      <Disclaimer />
    </Page>
  )
}
