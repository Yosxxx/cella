import { useEffect, useRef, useState } from 'react'

const INSET = 3
const MIN_THUMB = 32
const EDGE_ZONE = 16
const HIDE_DELAY = 900

/** Decorative overlay thumb for the document scroll; takes no layout space. */
export function OverlayScrollbar() {
  const thumbRef = useRef<HTMLDivElement>(null)
  const [overflowing, setOverflowing] = useState(false)
  const [active, setActive] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [coarse, setCoarse] = useState(false)

  const activeRef = useRef(false)
  const draggingRef = useRef(false)
  const nearRef = useRef(false)
  const hideTimer = useRef<number | undefined>(undefined)
  const dragStart = useRef({ y: 0, scroll: 0 })

  useEffect(() => {
    const root = document.documentElement
    const mq = window.matchMedia('(pointer: coarse)')
    const syncCoarse = () => setCoarse(mq.matches)
    syncCoarse()
    mq.addEventListener('change', syncCoarse)

    const metrics = () => {
      const vh = window.innerHeight
      const sh = root.scrollHeight
      const track = Math.max(0, vh - INSET * 2)
      const thumb = Math.min(track, Math.max(MIN_THUMB, (vh * vh) / sh))
      const maxScroll = Math.max(1, sh - vh)
      return { vh, sh, track, thumb, maxScroll, travel: Math.max(0, track - thumb) }
    }

    const update = () => {
      const m = metrics()
      const over = m.sh > m.vh + 1
      setOverflowing((prev) => (prev === over ? prev : over))
      const el = thumbRef.current
      if (!el) return
      const y = INSET + (window.scrollY / m.maxScroll) * m.travel
      el.style.height = `${m.thumb}px`
      el.style.transform = `translateY(${Math.max(INSET, y)}px)`
    }

    const setShown = (v: boolean) => {
      if (activeRef.current === v) return
      activeRef.current = v
      setActive(v)
    }
    const wake = () => {
      setShown(true)
      window.clearTimeout(hideTimer.current)
      hideTimer.current = window.setTimeout(() => {
        if (!draggingRef.current && !nearRef.current) setShown(false)
      }, HIDE_DELAY)
    }

    const onScroll = () => {
      update()
      wake()
    }
    const onResize = () => update()
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const near = e.clientX >= window.innerWidth - EDGE_ZONE
      if (near === nearRef.current) return
      nearRef.current = near
      if (near) wake()
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onMove, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(document.body)
    update()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onMove)
      mq.removeEventListener('change', syncCoarse)
      ro.disconnect()
      window.clearTimeout(hideTimer.current)
      document.body.style.userSelect = ''
    }
  }, [])

  // Position the thumb as soon as it mounts (overflow can appear after first paint).
  useEffect(() => {
    if (!overflowing) return
    const el = thumbRef.current
    if (!el) return
    const vh = window.innerHeight
    const sh = document.documentElement.scrollHeight
    const track = Math.max(0, vh - INSET * 2)
    const thumb = Math.min(track, Math.max(MIN_THUMB, (vh * vh) / sh))
    const travel = Math.max(0, track - thumb)
    el.style.height = `${thumb}px`
    el.style.transform = `translateY(${INSET + (window.scrollY / Math.max(1, sh - vh)) * travel}px)`
  }, [overflowing])

  if (!overflowing) return null

  const scheduleHide = () => {
    window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(() => {
      if (!draggingRef.current && !nearRef.current) {
        activeRef.current = false
        setActive(false)
      }
    }, HIDE_DELAY)
  }

  const onThumbDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    draggingRef.current = true
    setDragging(true)
    dragStart.current = { y: e.clientY, scroll: window.scrollY }
    document.body.style.userSelect = 'none'
  }
  const onThumbMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    const vh = window.innerHeight
    const sh = document.documentElement.scrollHeight
    const track = Math.max(0, vh - INSET * 2)
    const thumb = Math.min(track, Math.max(MIN_THUMB, (vh * vh) / sh))
    const travel = Math.max(1, track - thumb)
    const ratio = (sh - vh) / travel
    window.scrollTo({
      top: dragStart.current.scroll + (e.clientY - dragStart.current.y) * ratio,
      behavior: 'instant',
    })
  }
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    draggingRef.current = false
    setDragging(false)
    document.body.style.userSelect = ''
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    nearRef.current = e.clientX >= window.innerWidth - EDGE_ZONE
    scheduleHide()
  }
  const onTrackDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    const thumbRect = thumbRef.current?.getBoundingClientRect()
    if (!thumbRect) return
    const dir = e.clientY < thumbRect.top ? -1 : e.clientY > thumbRect.bottom ? 1 : 0
    if (dir === 0) return
    window.scrollBy({ top: dir * window.innerHeight * 0.9, behavior: 'instant' })
  }

  const shown = active || dragging
  return (
    <div aria-hidden="true">
      {!coarse && (
        <div
          className="fixed inset-y-0 right-0 z-50 w-3"
          onPointerDown={onTrackDown}
        />
      )}
      <div
        ref={thumbRef}
        onPointerDown={onThumbDown}
        onPointerMove={onThumbMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={[
          'fixed right-[3px] top-0 z-50 rounded-full touch-none will-change-transform',
          'transition-[opacity,width,background-color] duration-150 motion-reduce:transition-none',
          shown ? 'opacity-100' : 'pointer-events-none opacity-0',
          dragging ? 'w-2 bg-foreground/45' : 'w-1.5 bg-foreground/25 hover:w-2 hover:bg-foreground/45',
          coarse ? 'pointer-events-none' : '',
        ].join(' ')}
      />
    </div>
  )
}
