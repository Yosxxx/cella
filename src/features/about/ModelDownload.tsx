import { ChevronDown, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { csvCell, downloadCsv, downloadText } from '@/lib/csv'
import { weightsJson, weightsRows } from '@/model/weights'
import joblib from '../../../training/logreg_pipeline.joblib?url&no-inline'

const csv = () => weightsRows().map((row) => row.map(csvCell).join(',')).join('\r\n')

export function ModelDownload() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          <Download aria-hidden="true" />
          Model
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
  )
}
