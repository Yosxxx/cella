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

  return (
    <Page
      title="History"
      subtitle="Saved in this browser only."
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
      {scored.length === 0 ? (
        <div className="flex flex-col items-center gap-3 border-y py-16 text-center">
          <h2 className="title">Nothing here yet</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Checks you run are saved here.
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
          <section className="flex flex-col gap-6">
            <div className="flex flex-col gap-3 lg:flex-row-reverse lg:items-center lg:justify-between">
              <Input
                type="search"
                aria-label="Search patient ID"
                placeholder="Search patient ID"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="lg:w-52"
              />
              <ToggleGroup
                type="single"
                variant="outline"
                spacing={2}
                value={filter}
                onValueChange={(value) => setFilter((value || 'all') as BandKey | 'all')}
                aria-label="Filter by result"
                className="w-full flex-wrap lg:w-fit"
              >
                {[{ key: 'all' as const, name: 'All' }, ...BANDS].map(({ key, name }) => (
                  <ToggleGroupItem key={key} value={key} className="tabular-nums">
                    {name} {key === 'all' ? scored.length : count(key)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            {shown.length === 0 && (
              <p className="border-y py-10 text-center text-sm text-muted-foreground">
                No checks match{search && ` “${query.trim()}”`}{filter !== 'all' && ` in ${BANDS.find((band) => band.key === filter)!.name}`}.
              </p>
            )}
            {[...days].map(([day, items]) => (
              <div key={day}>
                <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{day}</h2>
                <ul className="divide-y border-y">
                    {items.map((check) => (
                      <li key={check.id} className="py-1">
                        <button
                          type="button"
                          className="group -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-accent md:gap-4"
                          onClick={() => {
                            setDraft(filledDraft(check.patient, check.values, check.patient || 'Saved check'))
                            navigate('/')
                          }}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">{check.patient || 'No ID'}</span>
                            <span className="block text-xs text-muted-foreground">{time.format(check.at)}</span>
                          </span>
                          <span className={cn('w-16 shrink-0 text-right text-base font-semibold tabular-nums', check.band.text)}>
                            {formatPercent(check.p)}
                          </span>
                          <span className="flex w-26 shrink-0 justify-end md:w-32">
                            <Pill band={check.band} dotClassName="max-md:hidden" />
                          </span>
                          <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </section>

          <div className="flex justify-end">
            {confirming ? (
              <div className="flex items-center gap-2">
                <span className="text-sm">Delete all {scored.length}?</span>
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
