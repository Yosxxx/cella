import { cn } from 'cn'
import { ChevronDown, ChevronUp, Minus, Plus } from 'lucide-react'
import { useEffect, useRef, type PointerEvent } from 'react'

/** Calls `action` once on press, then repeatedly while the button is held. */
function useHold(action: () => void) {
  const timers = useRef<number[]>([])
  const stop = () => {
    // Timeouts and intervals share one id space, so clearTimeout ends either.
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
  }
  useEffect(() => stop, [])
  return {
    onPointerDown: (event: PointerEvent) => {
      if (event.button !== 0) return
      stop()
      action()
      timers.current.push(
        window.setTimeout(() => timers.current.push(window.setInterval(action, 70)), 400),
      )
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    // Keyboard and assistive-tech activation has no pointer events (detail is 0).
    onClick: (event: { detail: number }) => {
      if (event.detail === 0) action()
    },
  }
}

const button =
  'flex shrink-0 touch-manipulation items-center justify-center text-muted-foreground transition-colors select-none hover:bg-accent hover:text-foreground'

export function NumberStepper(props: {
  value: string
  label: string
  invalid: boolean
  warning: boolean
  onChange: (value: string) => void
  onStep: (direction: 1 | -1) => void
}) {
  const up = useHold(() => props.onStep(1))
  const down = useHold(() => props.onStep(-1))

  return (
    // The buttons follow the pill's round ends. The field shows the focus outline.
    <div
      className={cn(
        'flex h-11 min-w-0 flex-1 items-stretch rounded-full border border-input bg-card p-0.5 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring',
        props.warning && 'border-uncertain',
        props.invalid && 'border-destructive',
      )}
    >
      {/* Phones: − value +. Wider screens: value with stacked arrows. */}
      <button type="button" tabIndex={-1} aria-label={`Decrease ${props.label}`} className={cn(button, 'w-10 rounded-full sm:hidden')} {...down}>
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <input
        inputMode="decimal"
        autoComplete="off"
        aria-label={props.label}
        aria-invalid={props.invalid}
        title={props.warning ? 'Outside the range seen in training' : undefined}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
          event.preventDefault()
          props.onStep(event.key === 'ArrowUp' ? 1 : -1)
        }}
        className="w-full min-w-0 bg-transparent px-2 text-center text-base tabular-nums outline-none sm:text-right sm:text-sm"
      />
      <button type="button" tabIndex={-1} aria-label={`Increase ${props.label}`} className={cn(button, 'w-10 rounded-full sm:hidden')} {...up}>
        <Plus className="size-4" aria-hidden="true" />
      </button>
      <div className="hidden w-8 shrink-0 flex-col sm:flex">
        <button type="button" tabIndex={-1} aria-label={`Increase ${props.label}`} className={cn(button, 'flex-1 rounded-tl-sm rounded-tr-full pr-1')} {...up}>
          <ChevronUp className="size-3.5" aria-hidden="true" />
        </button>
        <button type="button" tabIndex={-1} aria-label={`Decrease ${props.label}`} className={cn(button, 'flex-1 rounded-bl-sm rounded-br-full pr-1')} {...down}>
          <ChevronDown className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
