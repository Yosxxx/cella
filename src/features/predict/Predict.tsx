import { cn } from 'cn'
import { Check, ChevronDown, Download, Shuffle, Upload } from 'lucide-react'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Measurements } from './Measurements'
import { ResultCard } from './ResultCard'
import { Disclaimer, Page } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { csvTemplate, downloadCsv, templateRows } from '@/lib/csv'
import { emptyDraft, filledDraft, parseValue, useDraft } from '@/lib/draft'
import { downloadXlsx, readMeasurements } from '@/lib/files'
import { addCheck, sampleId } from '@/lib/history'
import { bandOf, formatPercent } from '@/model/bands'
import { isOutsideTraining, probability } from '@/model/model'
import samples from '@/model/samples.json'

const SAMPLES = [224, 86, 172].map((row) => {
  const { values } = samples.find((sample) => sample.row === row)!
  const p = probability(values)
  return { row, values, p, name: bandOf(p).name }
})

const choice =
  'rounded-lg border px-4 py-3 text-left transition-colors hover:bg-accent aria-pressed:border-brand aria-pressed:ring-1 aria-pressed:ring-brand'

export default function Predict() {
  const [draft, setDraft] = useDraft()
  const [showErrors, setShowErrors] = useState(false)
  const [fileError, setFileError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLDivElement>(null)

  const parsed = draft.values.map(parseValue)
  const filled = parsed.filter((value) => value !== null).length
  const unusual = parsed.filter((value, i) => value !== null && isOutsideTraining(i, value)).length
  const sample = SAMPLES.find((s) => draft.result && s.values.every((v, i) => v === draft.result!.values[i]))
  const random = draft.result?.label.startsWith('Dataset row') ?? false
  const missing = showErrors && filled < 30 && `${30 - filled} ${filled === 29 ? 'value needs' : 'values need'} a number`
  const score = draft.result && probability(draft.result.values)
  const dirty = draft.patient !== '' || draft.values.some((value) => value !== '')

  function fill(next: typeof draft) {
    setDraft(next)
    setShowErrors(false)
    setFileError('')
  }

  /** A real, randomly chosen case from the dataset, with its recorded diagnosis. */
  async function randomize() {
    const { default: cases } = await import('@/model/cases.json')
    const [row, malignant, ...values] = cases[Math.floor(Math.random() * cases.length)]
    const label = `Dataset row ${row}, recorded ${malignant ? 'malignant' : 'benign'}`
    fill(filledDraft(sampleId(row), values, label))
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0]
    event.target.value = ''
    if (!chosen) return
    try {
      const { id, values } = await readMeasurements(chosen)
      fill(filledDraft(id, values, id || chosen.name))
    } catch (error) {
      setFileError(error instanceof Error ? error.message : 'The file could not be read.')
    }
  }

  function run(event: FormEvent) {
    event.preventDefault()
    if (parsed.some((value) => value === null)) {
      setShowErrors(true)
      // After the render that opens the rows with errors.
      setTimeout(() => document.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus())
      return
    }
    const values = parsed as number[]
    const patient = draft.patient.trim()
    addCheck(patient, values)
    setDraft((current) => ({ ...current, result: { values, label: patient || 'This check' } }))
    setTimeout(() => {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      results.current?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })
    })
  }

  return (
    <Page
      title="New check"
      subtitle="Enter thirty biopsy measurements to get a score."
      actions={
        <>
          <Button variant="outline" onClick={() => file.current?.click()}>
            <Upload aria-hidden="true" />
            Import file
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Download aria-hidden="true" />
                Template
                <ChevronDown aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => downloadCsv('cella-template.csv', csvTemplate())}>
                CSV (.csv)
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void downloadXlsx('cella-template.xlsx', templateRows())}>
                Excel (.xlsx)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      }
    >
      <input ref={file} type="file" accept=".csv,.xlsx" className="hidden" onChange={upload} />

      <section className="flex flex-col gap-3" aria-labelledby="samples">
        <div className="flex min-h-11 items-center justify-between gap-3 md:min-h-8">
          <h2 id="samples" className="title">
            Try sample data
          </h2>
          {dirty && (
            <Button variant="ghost" size="sm" onClick={() => fill(emptyDraft)}>
              Clear form
            </Button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SAMPLES.map((s) => (
            <button
              key={s.row}
              type="button"
              aria-pressed={sample === s}
              // Pressing the selected sample again empties the form.
              onClick={() => fill(sample === s ? emptyDraft : filledDraft(sampleId(s.row), s.values, `Sample row ${s.row}`))}
              className={choice}
            >
              <span className="block text-sm font-semibold">{s.name}</span>
              <span className="flex justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                <span>Row {s.row}</span>
                <span>{formatPercent(s.p)}</span>
              </span>
            </button>
          ))}
          <button type="button" aria-pressed={random} onClick={() => void randomize()} className={choice}>
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Shuffle className="size-4 text-brand" aria-hidden="true" />
              Randomize
            </span>
            <span className="block text-xs text-muted-foreground">Any of 569 real cases</span>
          </button>
        </div>
        {fileError && (
          <p role="alert" className="text-sm text-destructive">
            {fileError}
          </p>
        )}
      </section>

      {/* Always present, so screen readers announce a new result in one short line. */}
      <p role="status" className="sr-only">
        {score !== null && `Result: ${formatPercent(score)}, ${bandOf(score).verdict}`}
      </p>
      {draft.result && (
        <div ref={results} className="scroll-mt-4">
          <ResultCard key={draft.result.label} {...draft.result} />
        </div>
      )}

      <form noValidate onSubmit={run}>
        <div>
          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="title">Measurements</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Each as mean, standard error (SE) and worst.{' '}
                <Link to="/how-it-works#measure" className="link font-medium whitespace-nowrap text-foreground">
                  How to take them
                </Link>
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:w-48">
              <Label htmlFor="patient" className="text-muted-foreground">
                Patient ID
              </Label>
              <Input
                id="patient"
                value={draft.patient}
                maxLength={40}
                autoComplete="off"
                placeholder="Optional"
                className="h-11"
                onChange={(event) => setDraft({ ...draft, patient: event.target.value })}
              />
            </div>
          </div>

          <Measurements
            values={draft.values}
            showErrors={showErrors}
            onChange={(index, update) =>
              setDraft((current) => ({
                ...current,
                values: current.values.with(index, update(current.values[index])),
                result: null,
              }))
            }
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <p
              role={missing ? 'alert' : undefined}
              className={cn(
                'flex flex-wrap items-center gap-1.5 text-sm',
                filled === 30 ? 'text-foreground' : showErrors ? 'text-destructive' : 'text-muted-foreground',
              )}
            >
              {filled === 30 && <Check className="size-4" aria-hidden="true" />}
              {filled === 30 ? 'All 30 values filled' : missing || `${filled} of 30 values filled`}
              {unusual > 0 && <span className="ml-2 text-uncertain">{unusual} outside the training range</span>}
            </p>
            <Button type="submit" size="lg" className="max-md:hidden">
              Run check
            </Button>
          </div>
        </div>

        <div className="fixed inset-x-0 bottom-20 z-10 border-t bg-card px-4 py-3 md:hidden">
          {/* The same message as at the end of the form, which is off screen on a phone. */}
          {missing && (
            <p className="mb-2 text-center text-sm text-destructive" aria-hidden="true">
              {missing}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full">
            Run check
          </Button>
        </div>
      </form>

      <Disclaimer />
      {/* Room for the fixed Run button on phones. */}
      <div className="h-10 md:hidden" />
    </Page>
  )
}
