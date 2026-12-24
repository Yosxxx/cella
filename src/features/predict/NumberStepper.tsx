import { cn } from 'cn'
import { ChevronDown, ChevronUp, Minus, Plus } from 'lucide-react'
import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react'

const HOLD_DELAY = 400
const REPEAT_EVERY = 70

type NumberStepperProps = {
  value: string
  label: string
  invalid: boolean
  warning: boolean
  onChange: (value: string) => void
  onStep: (direction: 1 | -1) => void
}

/** A number field. Touch screens show − and + around it, others show small stacked arrows. */
export function NumberStepper({ value, label, invalid, warning, onChange, onStep }: NumberStepperProps) {
  const increase = () => onStep(1)
  const decrease = () => onStep(-1)

  function stepWithArrowKeys(event: KeyboardEvent) {
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      increase()
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      decrease()
    }
  }

  return (
    // The whole pill shows the focus outline, not only the input inside it.
    <div
      className={cn(
        'flex h-11 min-w-0 flex-1 items-stretch rounded-full border border-input bg-card p-0.5 touch:p-0',
        'has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring',
        warning && 'border-uncertain',
        invalid && 'border-destructive',
      )}
    >
      <StepButton label={`Decrease ${label}`} onStep={decrease} className="hidden w-11 rounded-full touch:flex md:w-9">
        <Minus className="size-4" aria-hidden="true" />
      </StepButton>

      <input
        inputMode="decimal"
        autoComplete="off"
        aria-label={label}
        aria-invalid={invalid}
        title={warning ? 'Outside the range seen in training' : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={stepWithArrowKeys}
        className="w-full min-w-0 bg-transparent px-2 text-right text-sm tabular-nums outline-none touch:px-1 touch:text-center touch:text-base"
      />

      <StepButton label={`Increase ${label}`} onStep={increase} className="hidden w-11 rounded-full touch:flex md:w-9">
        <Plus className="size-4" aria-hidden="true" />
      </StepButton>

      <div className="flex w-8 shrink-0 flex-col touch:hidden">
        <StepButton
          label={`Increase ${label}`}
          onStep={increase}
          className="flex-1 rounded-tl-sm rounded-tr-full pr-1"
        >
          <ChevronUp className="size-3.5" aria-hidden="true" />
        </StepButton>
        <StepButton
          label={`Decrease ${label}`}
          onStep={decrease}
          className="flex-1 rounded-bl-sm rounded-br-full pr-1"
        >
          <ChevronDown className="size-3.5" aria-hidden="true" />
        </StepButton>
      </div>
    </div>
  )
}

type StepButtonProps = {
  label: string
  onStep: () => void
  className: string
  children: ReactNode
}

function StepButton({ label, onStep, className, children }: StepButtonProps) {
  return (
    <button
      type="button"
      // The arrow keys do the same from inside the field, so Tab goes straight to the next one.
      tabIndex={-1}
      aria-label={label}
      className={cn(
        'flex shrink-0 touch-manipulation items-center justify-center text-muted-foreground transition-colors select-none hover:bg-accent hover:text-foreground',
        className,
      )}
      {...useHold(onStep)}
    >
      {children}
    </button>
  )
}

/** Runs the action once on press, then repeatedly while the button is held. */
function useHold(action: () => void) {
  const delay = useRef<number>(undefined)
  const repeat = useRef<number>(undefined)

  function stop() {
    window.clearTimeout(delay.current)
    window.clearInterval(repeat.current)
  }

  function start(event: PointerEvent) {
    const isMainButton = event.button === 0
    if (!isMainButton) return

    stop()
    action()
    delay.current = window.setTimeout(() => {
      repeat.current = window.setInterval(action, REPEAT_EVERY)
    }, HOLD_DELAY)
  }

  function runWithoutPointer(event: MouseEvent) {
    // Screen readers and keyboards click without a pointer press, which reports a detail of 0.
    if (event.detail === 0) action()
  }

  // Stop if the button disappears while it is held.
  useEffect(() => stop, [])

  return {
    onPointerDown: start,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onClick: runWithoutPointer,
  }
}
