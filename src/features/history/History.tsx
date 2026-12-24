import { cn } from 'cn'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DownloadMenu } from '@/components/DownloadMenu'
import { BandBadge, Disclaimer, Page } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { filledDraft, useDraft } from '@/lib/draft'
import {
  addExamples,
  clearHistory,
  exportHistoryCsv,
  exportHistoryXlsx,
  useHistory,
  type Check,
} from '@/lib/history'
import { BANDS, bandOf, formatPercent, type Band, type BandKey } from '@/model/bands'
import { probability } from '@/model/model'

type Filter = BandKey | 'all'
type ScoredCheck = Check & { p: number; band: Band }

const DAY = 86_400_000

export default function History() {
  const checks = useHistory()

  return (
    <Page
      title="History"
      subtitle="Saved in this browser only."
      actions={
        checks.length > 0 && (
          <DownloadMenu
            label="Export"
            options={[
              { label: 'CSV (.csv)', download: exportHistoryCsv },
              { label: 'Excel (.xlsx)', download: () => void exportHistoryXlsx() },
            ]}
          />
        )
      }
    >
      {checks.length === 0 ? <EmptyHistory /> : <CheckList checks={checks} />}
      <Disclaimer />
    </Page>
  )
}

function EmptyHistory() {
  return (
    <div className="flex flex-col items-center gap-3 border-y py-16 text-center">
      <h2 className="title">Nothing here yet</h2>
      <p className="text-sm text-muted-foreground">Checks you run are saved here.</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link to="/">Run a check</Link>
        </Button>
        <Button variant="outline" onClick={addExamples}>
          Add example records
        </Button>
      </div>
    </div>
  )
}

function CheckList({ checks }: { checks: Check[] }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')

  const scored: ScoredCheck[] = checks.map((check) => {
    const p = probability(check.values)
    return { ...check, p, band: bandOf(p) }
  })

  const search = query.trim().toLowerCase()
  const shown = scored.filter((check) => {
    const matchesFilter = filter === 'all' || check.band.key === filter
    const matchesSearch = check.patient.toLowerCase().includes(search)
    return matchesFilter && matchesSearch
  })
  const checksByDay = Map.groupBy(shown, (check) => dayLabel(check.at))

  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: `All ${scored.length}` },
    ...BANDS.map((band) => {
      const count = scored.filter((check) => check.band === band).length
      return { key: band.key, label: `${band.name} ${count}` }
    }),
  ]

  return (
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
            value={filter}
            // Pressing the active filter again gives an empty value: show everything.
            onValueChange={(value) => setFilter((value || 'all') as Filter)}
            aria-label="Filter by result"
          >
            {filters.map(({ key, label }) => (
              <ToggleGroupItem key={key} value={key} className="tabular-nums">
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        {shown.length === 0 && (
          <p className="border-y py-10 text-center text-sm text-muted-foreground">No checks match.</p>
        )}

        {[...checksByDay].map(([day, checksOfDay]) => (
          <div key={day}>
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{day}</h2>
            <ul className="divide-y border-y">
              {checksOfDay.map((check) => (
                <li key={check.id} className="py-1">
                  <CheckRow check={check} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <ClearHistory count={checks.length} />
    </>
  )
}

/** One saved check. Pressing it opens it on the New check page. */
function CheckRow({ check }: { check: ScoredCheck }) {
  const [, setDraft] = useDraft()
  const navigate = useNavigate()

  function open() {
    setDraft(filledDraft(check.patient, check.values, check.patient || 'Saved check'))
    navigate('/')
  }

  return (
    // Wider than the column by its own padding, so the text lines up and the hover fill has room.
    <button
      type="button"
      className="group -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-accent md:gap-4"
      onClick={open}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{check.patient || 'No ID'}</span>
        <span className="block text-xs text-muted-foreground">{timeLabel(check.at)}</span>
      </span>
      <span className={cn('w-16 shrink-0 text-right text-base font-semibold tabular-nums', check.band.text)}>
        {formatPercent(check.p)}
      </span>
      <span className="flex w-26 shrink-0 justify-end md:w-32">
        <BandBadge band={check.band} dotClassName="max-md:hidden" />
      </span>
      {/* The smallest phones need the space for the patient ID. */}
      <ChevronRight
        className="size-4 shrink-0 max-[359px]:hidden text-muted-foreground transition-colors group-hover:text-foreground"
        aria-hidden="true"
      />
    </button>
  )
}

/** Deletes everything, after asking once. */
function ClearHistory({ count }: { count: number }) {
  const [confirming, setConfirming] = useState(false)

  if (!confirming) {
    return (
      <Button variant="ghost" size="sm" className="self-end text-destructive" onClick={() => setConfirming(true)}>
        Clear history
      </Button>
    )
  }

  return (
    <div className="flex items-center gap-2 self-end">
      <span className="text-sm">Delete all {count}?</span>
      <Button variant="destructive" size="sm" onClick={clearHistory}>
        Delete
      </Button>
      <Button variant="outline" size="sm" onClick={() => setConfirming(false)}>
        Cancel
      </Button>
    </div>
  )
}

function timeLabel(at: number) {
  return new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function dayLabel(at: number) {
  const date = new Date(at)
  const today = new Date()
  const daysAgo = Math.round((startOfDay(today) - startOfDay(date)) / DAY)

  if (daysAgo === 0) return 'Today'
  if (daysAgo === 1) return 'Yesterday'

  const isThisYear = date.getFullYear() === today.getFullYear()
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: isThisYear ? undefined : 'numeric',
  })
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}
