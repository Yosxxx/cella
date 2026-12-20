import stats from '@/model/stats.json'

const BINS = stats.histogram
const PEAK = Math.max(...BINS.flat())

/** How the test cases scored, split by what they really were. */
export function ScoreHistogram() {
  // A square-root scale keeps the handful of middle cases visible beside the two tall ends.
  const height = (n: number) => (n ? `${Math.max(4, Math.sqrt(n / PEAK) * 100)}%` : '0%')
  return (
    <figure>
      <div className="flex h-40 items-end gap-1 border-b sm:gap-2" aria-hidden="true">
        {BINS.map(([benign, malignant], i) => (
          <div key={i} className="flex h-full flex-1 items-end justify-center gap-0.5">
            {[
              [benign, 'bg-normal'],
              [malignant, 'bg-malignant'],
            ].map(([n, fill]) => (
              <span key={fill} className="relative flex h-full w-full items-end">
                <span className={`w-full rounded-t-sm ${fill}`} style={{ height: height(Number(n)) }} />
                {Number(n) > 0 && (
                  <span
                    className="absolute inset-x-0 text-center text-[10px] tabular-nums text-muted-foreground"
                    style={{ bottom: `calc(${height(Number(n))} + 2px)` }}
                  >
                    {n}
                  </span>
                )}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground" aria-hidden="true">
        <span>0%</span>
        <span>model score</span>
        <span>100%</span>
      </div>
      <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-normal" />
          Really benign
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-malignant" />
          Really malignant
        </span>
        <span>Bar heights use a square-root scale.</span>
      </figcaption>
      <table className="sr-only">
        <caption>Test cases by model score</caption>
        <thead>
          <tr>
            <th>Score</th>
            <th>Benign</th>
            <th>Malignant</th>
          </tr>
        </thead>
        <tbody>
          {BINS.map(([benign, malignant], i) => (
            <tr key={i}>
              <td>
                {i * 10} to {(i + 1) * 10}%
              </td>
              <td>{benign}</td>
              <td>{malignant}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

export function RocCurve() {
  const points = stats.roc.map(([x, y]) => `${x * 100},${100 - y * 100}`).join(' ')
  return (
    <figure className="mx-auto w-full max-w-60">
      <svg viewBox="-2 -2 104 104" className="w-full" role="img" aria-label={`ROC curve, area ${stats.auc.toFixed(3)}`}>
        <rect x="0" y="0" width="100" height="100" fill="none" stroke="var(--border)" />
        <line x1="0" y1="100" x2="100" y2="0" stroke="var(--border)" strokeDasharray="3 3" />
        <polygon points={`${points} 100,100 0,100`} fill="var(--brand)" opacity="0.12" />
        <polyline points={points} fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted-foreground">
        False alarms → against cancers caught ↑
      </figcaption>
    </figure>
  )
}
