import { ChevronDown, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { csvCell, downloadCsv, downloadText } from '@/lib/csv'
import { weightsJson, weightsRows } from '@/model/weights'
import joblib from '../../../training/logreg_pipeline.joblib?url&no-inline'

const csv = () => weightsRows().map((row) => row.map(csvCell).join(',')).join('\r\n')

export function ModelDownload() {
  return (
    <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h3 className="text-base font-semibold">Model weights</h3>
        <p className="mt-1 max-w-md text-[13px] leading-5 text-muted-foreground">
          The 30 weights, the training averages and the intercept. The .joblib file is a Python pickle, so only
          load copies you trust.
        </p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="shrink-0 self-start sm:self-auto">
            <Download aria-hidden="true" />
            Download weights
            <ChevronDown aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => downloadText('cella-weights.json', weightsJson(), 'application/json')}>
            JSON (.json)
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => downloadCsv('cella-weights.csv', csv())}>CSV (.csv)</DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href={joblib} download="logreg_pipeline.joblib">
              scikit-learn (.joblib)
            </a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
