import { Check, Upload } from 'lucide-react'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Measurements } from './Measurements'
import { ResultCard } from './ResultCard'
import { Samples } from './Samples'
import { DownloadMenu } from '@/components/DownloadMenu'
import { Disclaimer, Page } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadCsv, templateRows } from '@/lib/csv'
import { emptyDraft, filledDraft, useDraft, type Draft } from '@/lib/draft'
import { downloadXlsx, readMeasurements } from '@/lib/files'
import { addCheck } from '@/lib/history'
import { bandOf, formatPercent } from '@/model/bands'
import { FEATURES, isOutsideTraining, probability } from '@/model/model'
import { parseValue } from '@/model/step'

export default function Predict() {
  const [draft, setDraft] = useDraft()
  const [showErrors, setShowErrors] = useState(false)
  const [fileError, setFileError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const resultArea = useRef<HTMLDivElement>(null)

  const { patient, result } = draft
  const numbers = draft.values.map(parseValue)
  const filledCount = numbers.filter((number) => number !== null).length
  const missingCount = FEATURES.length - filledCount
  const unusualCount = numbers.filter((number, i) => number !== null && isOutsideTraining(i, number)).length
  const isStarted = patient !== '' || draft.values.some((text) => text !== '')
  const errorMessage = showErrors && missingCount > 0 ? missingMessage(missingCount) : ''

  function replaceDraft(next: Draft) {
    setDraft(next)
    setShowErrors(false)
    setFileError('')
  }

  function changeValue(index: number, update: (text: string) => string) {
    setDraft((current) => ({
      ...current,
      values: current.values.with(index, update(current.values[index])),
      result: null, // The result on screen no longer matches the form.
    }))
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // So choosing the same file again still counts as a change.
    if (!file) return

    try {
      const { id, values } = await readMeasurements(file)
      replaceDraft(filledDraft(id, values, id || file.name))
    } catch (error) {
      setFileError(error instanceof Error ? error.message : 'The file could not be read.')
    }
  }

  function runCheck(event: FormEvent) {
    event.preventDefault()

    if (missingCount > 0) {
      setShowErrors(true)
      afterRender(focusFirstError)
      return
    }

    const values = numbers as number[]
    const id = patient.trim()
    addCheck(id, values)
    setDraft({ ...draft, result: { values, label: id || 'This check' } })
    afterRender(() => scrollToTop(resultArea.current))
  }

  return (
    <Page
      title="New check"
      subtitle="Enter thirty biopsy measurements to get a score."
      actions={
        <>
          <Button variant="outline" onClick={() => fileInput.current?.click()}>
            <Upload aria-hidden="true" />
            Import file
          </Button>
          <DownloadMenu
            label="Template"
            options={[
              {
                label: 'CSV (.csv)',
                download: () => downloadCsv('cella-template.csv', templateRows()),
              },
              {
                label: 'Excel (.xlsx)',
                download: () => void downloadXlsx('cella-template.xlsx', templateRows()),
              },
            ]}
          />
          <input ref={fileInput} type="file" accept=".csv,.xlsx" className="hidden" onChange={importFile} />
        </>
      }
    >
      <section className="flex flex-col gap-3" aria-labelledby="samples">
        <div className="flex min-h-11 items-center justify-between gap-3 md:min-h-10">
          <h2 id="samples" className="title">
            Try sample data
          </h2>
          {isStarted && (
            <Button variant="ghost" size="sm" onClick={() => replaceDraft(emptyDraft)}>
              Clear form
            </Button>
          )}
        </div>
        <Samples result={result} onSelect={replaceDraft} onClear={() => replaceDraft(emptyDraft)} />
        {fileError && (
          <p role="alert" className="text-sm text-destructive">
            {fileError}
          </p>
        )}
      </section>

      <ResultAnnouncement result={result} />
      {result && (
        <div ref={resultArea} className="scroll-mt-4">
          <ResultCard {...result} />
        </div>
      )}

      <form noValidate onSubmit={runCheck}>
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="title">Measurements</h2>
            <p className="mt-1 text-sm text-muted-foreground">Mean, standard error (SE) and worst of each.</p>
          </div>
          <div className="flex flex-col gap-2 sm:w-48">
            <Label htmlFor="patient" className="text-muted-foreground">
              Patient ID
            </Label>
            <Input
              id="patient"
              value={patient}
              maxLength={40}
              autoComplete="off"
              placeholder="Optional"
              className="h-11"
              onChange={(event) => setDraft({ ...draft, patient: event.target.value })}
            />
          </div>
        </div>

        <Measurements values={draft.values} showErrors={showErrors} onChange={changeValue} />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <FilledCount count={filledCount} errorMessage={errorMessage} />
            {unusualCount > 0 && <p className="text-uncertain">{unusualCount} outside the training range</p>}
          </div>
          <Button type="submit" size="lg" className="max-md:hidden">
            Run check
          </Button>
        </div>

        {/* Phones and small tablets: the button stays above the tab bar. */}
        <div className="fixed inset-x-0 bottom-20 z-10 border-t bg-card px-4 py-3 short:static short:mt-5 short:border-0 short:bg-transparent short:p-0 md:hidden">
          {/* The same message as at the end of the form, which is off screen here. */}
          {errorMessage && (
            <p className="mb-2 text-center text-sm text-destructive" aria-hidden="true">
              {errorMessage}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full">
            Run check
          </Button>
        </div>
      </form>

      <Disclaimer />
      {/* Room for the fixed Run button above. */}
      <div className="h-10 short:hidden md:hidden" />
    </Page>
  )
}

/** Always on the page, so screen readers announce a new result in one short line. */
function ResultAnnouncement({ result }: { result: Draft['result'] }) {
  const p = result && probability(result.values)
  return (
    <p role="status" className="sr-only">
      {p !== null && `Result: ${formatPercent(p)}, ${bandOf(p).verdict}`}
    </p>
  )
}

function FilledCount({ count, errorMessage }: { count: number; errorMessage: string }) {
  if (errorMessage) {
    return (
      <p role="alert" className="text-destructive">
        {errorMessage}
      </p>
    )
  }

  if (count === FEATURES.length) {
    return (
      <p className="flex items-center gap-1.5">
        <Check className="size-4" aria-hidden="true" />
        All {FEATURES.length} values filled
      </p>
    )
  }

  return (
    <p className="text-muted-foreground">
      {count} of {FEATURES.length} values filled
    </p>
  )
}

function missingMessage(count: number) {
  return count === 1 ? '1 value needs a number' : `${count} values need a number`
}

/** Runs once React has drawn the change that was just made. */
function afterRender(action: () => void) {
  setTimeout(action)
}

function focusFirstError() {
  document.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus()
}

function scrollToTop(element: HTMLElement | null) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
}
