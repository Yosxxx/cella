import { DownloadMenu } from '@/components/DownloadMenu'
import { downloadCsv, downloadText, downloadUrl } from '@/lib/csv'
import { weightsJson, weightsRows } from '@/model/weights'
import joblibUrl from '../../../training/logreg_pipeline.joblib?url&no-inline'

export function ModelDownload() {
  return (
    <DownloadMenu
      label="Model"
      options={[
        {
          label: 'JSON (.json)',
          download: () => downloadText('cella-weights.json', weightsJson(), 'application/json'),
        },
        {
          label: 'CSV (.csv)',
          download: () => downloadCsv('cella-weights.csv', weightsRows()),
        },
        {
          label: 'scikit-learn (.joblib)',
          download: () => downloadUrl('logreg_pipeline.joblib', joblibUrl),
        },
      ]}
    />
  )
}
