/**
 * How to outline one nucleus: the traced points, the centre, a radius, and a chord across a dent.
 * Numbered markers match the legend under the drawing, so the labels stay readable on a phone.
 */

const C = { x: 190, y: 135 }

/** Distance from the centre to the edge at angle t: a slightly lumpy circle with one dent on the right. */
const edge = (t: number) => {
  const d = Math.atan2(Math.sin(t), Math.cos(t)) // the angle from the dent, in -π..π
  return 92 + 5 * Math.sin(2 * t + 0.6) + 3 * Math.cos(3 * t) - 40 * Math.exp(-((d / 0.35) ** 2))
}

const at = (t: number, extra = 0) => {
  const r = edge(t) + extra
  return { x: C.x + r * Math.cos(t), y: C.y + r * Math.sin(t) }
}

const outline =
  Array.from({ length: 180 }, (_, i) => {
    const p = at((i / 180) * 2 * Math.PI)
    return `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`
  }).join('') + 'Z'

const points = Array.from({ length: 24 }, (_, i) => at((i / 24) * 2 * Math.PI))

/** A closed path around (cx, cy) whose radius at angle t is r(t). */
const blob = (cx: number, cy: number, r: (t: number) => number, steps = 120) =>
  Array.from({ length: steps }, (_, i) => {
    const t = (i / steps) * 2 * Math.PI
    return `${i ? 'L' : 'M'}${(cx + r(t) * Math.cos(t)).toFixed(1)} ${(cy + r(t) * Math.sin(t)).toFixed(1)}`
  }).join('') + 'Z'

/** The same speckles on every render. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

// Stain colours, as on a Papanicolaou or H&E slide: violet nuclei, pink cytoplasm. The same in both themes.
const STAIN = {
  cytoplasm: '#e9a7c6',
  cytoplasmEdge: '#c97aa3',
  nucleus: '#5b3d8f',
  membrane: '#2f1b55',
  pale: '#8a6fc0',
  chromatin: ['#2e1b52', '#3d2668', '#4a3079'],
}

/** Clumps of chromatin and a couple of nucleoli inside a nucleus whose edge is r(t). */
function chromatin(cx: number, cy: number, r: (t: number) => number, count: number, seed: number) {
  const random = seeded(seed)
  const pale = Array.from({ length: Math.round(count / 18) }, () => {
    const t = random() * 2 * Math.PI
    const d = Math.sqrt(random()) * (r(t) - 16)
    return { x: cx + d * Math.cos(t), y: cy + d * Math.sin(t), r: 7 + random() * 9 }
  })
  const specks = Array.from({ length: count }, () => {
    const t = random() * 2 * Math.PI
    const d = Math.sqrt(random()) * (r(t) - 4)
    return {
      x: cx + d * Math.cos(t),
      y: cy + d * Math.sin(t),
      r: 0.9 + random() * 1.9,
      fill: STAIN.chromatin[Math.floor(random() * 3)],
      opacity: 0.55 + random() * 0.4,
    }
  })
  return { pale, specks }
}

const cell = chromatin(C.x, C.y, edge, 170, 7)
const nucleoli = [
  { x: C.x - 22, y: C.y + 30, r: 6 },
  { x: C.x + 28, y: C.y - 34, r: 4.5 },
]

// Two neighbouring cells whose nuclei overlap: not measured.
const left = { x: 430, y: 104, r: (t: number) => 33 + 2 * Math.sin(3 * t + 1) }
const right = { x: 474, y: 128, r: (t: number) => 29 + 2 * Math.cos(2 * t) }
const leftChromatin = chromatin(left.x, left.y, left.r, 45, 11)
const rightChromatin = chromatin(right.x, right.y, right.r, 40, 23)

// A chord between two outline points either side of the dent, and how far the edge sits below it.
const chordA = at(-0.62)
const chordB = at(0.62)
const deepest = at(0)
const chordX = chordA.x + ((deepest.y - chordA.y) / (chordB.y - chordA.y)) * (chordB.x - chordA.x)
const radiusEnd = at(-2.25)
const pointMark = at(-1.35)

function Nucleus(props: { path: string; parts: ReturnType<typeof chromatin>; clip: string }) {
  return (
    <g>
      <clipPath id={props.clip}>
        <path d={props.path} />
      </clipPath>
      <path d={props.path} fill={STAIN.nucleus} />
      <g clipPath={`url(#${props.clip})`}>
        {props.parts.pale.map((p, i) => (
          <circle key={`p${i}`} cx={p.x} cy={p.y} r={p.r} fill={STAIN.pale} opacity={0.22} />
        ))}
        {props.parts.specks.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={p.fill} opacity={p.opacity} />
        ))}
      </g>
      <path d={props.path} fill="none" stroke={STAIN.membrane} strokeWidth={2.5} />
    </g>
  )
}
function Marker({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={11} className="fill-background stroke-foreground" strokeWidth={1.25} />
      <text x={x} y={y} textAnchor="middle" dominantBaseline="central" className="fill-foreground text-[12px] font-semibold">
        {n}
      </text>
    </g>
  )
}

const LEGEND = [
  ['Outline points', 'Trace the edge as a chain of points pⱼ, close together, all the way round.'],
  ['Centre', 'The middle of the outline, c. Each radius is measured from here.'],
  ['Radius', 'The distance from c to one outline point. Radius is the mean of these.'],
  ['Chord and dent', 'Where the edge dips below a chord between two points, the depth adds to concavity and those points count as concave points.'],
  ['Skip these', 'Leave out nuclei that overlap another or are cut off by the edge of the image.'],
]

export function NucleusDiagram() {
  return (
    <figure className="flex flex-col gap-4">
      <svg
        viewBox="0 0 560 270"
        role="img"
        aria-label="A stained cell with a violet nucleus inside pink cytoplasm, its nucleus traced: points along its edge, the centre, a radius to one point, and a chord across a dent in the outline. Beside it, two cells whose nuclei overlap, which should be skipped."
        className="w-full max-w-[600px]"
      >
        {/* The cell as it looks on a stained slide: pink cytoplasm around a violet nucleus. */}
        <path
          d={blob(C.x - 4, C.y + 2, (t) => 118 + 6 * Math.sin(2 * t + 1.3) + 4 * Math.cos(4 * t + 0.5))}
          fill={STAIN.cytoplasm}
          fillOpacity={0.85}
          stroke={STAIN.cytoplasmEdge}
          strokeOpacity={0.6}
        />
        <Nucleus path={outline} parts={cell} clip="nucleus-main" />
        {nucleoli.map((n, i) => (
          <circle key={i} cx={n.x} cy={n.y} r={n.r} fill={STAIN.membrane} stroke={STAIN.pale} strokeWidth={1.5} />
        ))}

        {/* The traced outline on top. */}
        <path d={outline} fill="none" className="stroke-brand" strokeWidth={2} />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={3.5} className="fill-brand stroke-background" strokeWidth={1} />
        ))}

        {/* Radius from the centre to one outline point, white so it reads on the stain. */}
        <line x1={C.x} y1={C.y} x2={radiusEnd.x} y2={radiusEnd.y} stroke="#ffffff" strokeWidth={2} />
        <circle cx={C.x} cy={C.y} r={4.5} fill="#ffffff" stroke={STAIN.membrane} strokeWidth={1.5} />

        {/* Chord across the dent, and the depth of the dent below it. */}
        <line x1={chordA.x} y1={chordA.y} x2={chordB.x} y2={chordB.y} className="stroke-foreground" strokeWidth={1.5} strokeDasharray="5 4" />
        <line x1={deepest.x} y1={deepest.y} x2={chordX} y2={deepest.y} className="stroke-uncertain" strokeWidth={3} />

        {/* Two cells whose nuclei overlap: not measured. */}
        <path d={blob(left.x - 6, left.y - 4, (t) => 52 + 4 * Math.sin(2 * t))} fill={STAIN.cytoplasm} fillOpacity={0.75} stroke={STAIN.cytoplasmEdge} strokeOpacity={0.5} />
        <path d={blob(right.x + 6, right.y + 6, (t) => 48 + 4 * Math.cos(3 * t))} fill={STAIN.cytoplasm} fillOpacity={0.75} stroke={STAIN.cytoplasmEdge} strokeOpacity={0.5} />
        <Nucleus path={blob(left.x, left.y, left.r)} parts={leftChromatin} clip="nucleus-left" />
        <Nucleus path={blob(right.x, right.y, right.r)} parts={rightChromatin} clip="nucleus-right" />
        <path d="M428 84 L478 144 M478 84 L428 144" className="stroke-background" strokeWidth={6} strokeLinecap="round" />
        <path d="M428 84 L478 144 M478 84 L428 144" className="stroke-malignant" strokeWidth={3} strokeLinecap="round" />

        <Marker x={pointMark.x - 22} y={pointMark.y - 14} n={1} />
        <Marker x={C.x + 6} y={C.y + 24} n={2} />
        <Marker x={(C.x + radiusEnd.x) / 2 - 18} y={(C.y + radiusEnd.y) / 2 + 10} n={3} />
        <Marker x={chordX + 22} y={deepest.y} n={4} />
        <Marker x={520} y={58} n={5} />
      </svg>
      <figcaption>
        <ol className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          {LEGEND.map(([name, text], i) => (
            <li key={name} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-foreground text-xs font-semibold">
                {i + 1}
              </span>
              <span>
                <span className="font-semibold">{name}.</span>{' '}
                <span className="text-muted-foreground">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  )
}
