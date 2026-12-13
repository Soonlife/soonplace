import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'

export type SheetPosition = 0 | 1 | 2

const positionNames = ['기본', '중간', '전체 화면']
const dragThreshold = 32

function adjacentPosition(position: SheetPosition, direction: number) {
  return Math.max(0, Math.min(2, position + direction)) as SheetPosition
}

export function BottomSheet({
  title,
  accessory,
  children,
  position,
  onPositionChange,
  onDragHeightChange,
}: {
  title: string
  accessory?: ReactNode
  children?: ReactNode
  position: SheetPosition
  onPositionChange: (position: SheetPosition) => void
  onDragHeightChange: (height: number | undefined) => void
}) {
  const sheet = useRef<HTMLElement>(null)
  const handle = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; startY: number; startHeight: number } | null>(null)
  const full = position === 2

  function changePosition(next: SheetPosition) {
    onPositionChange(next)
    handle.current?.focus({ preventScroll: true })
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!sheet.current || !event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      id: event.pointerId,
      startY: event.clientY,
      startHeight: sheet.current.getBoundingClientRect().height,
    }
    onDragHeightChange(drag.current.startHeight)
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current
    if (current?.id !== event.pointerId) return
    onDragHeightChange(current.startHeight + current.startY - event.clientY)
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current
    if (current?.id !== event.pointerId) return
    cancelDrag()
    const distance = current.startY - event.clientY
    const direction = Math.abs(distance) >= dragThreshold ? Math.sign(distance) : 0
    if (direction) changePosition(adjacentPosition(position, direction))
    else if (Math.abs(distance) < 8) changePosition(full ? 1 : adjacentPosition(position, 1))
  }

  function cancelDrag() {
    drag.current = null
    onDragHeightChange(undefined)
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    const positions: Partial<Record<string, SheetPosition>> = {
      ArrowUp: adjacentPosition(position, 1),
      ArrowRight: adjacentPosition(position, 1),
      ArrowDown: adjacentPosition(position, -1),
      ArrowLeft: adjacentPosition(position, -1),
      Home: 0,
      End: 2,
      Enter: full ? 1 : adjacentPosition(position, 1),
      ' ': full ? 1 : adjacentPosition(position, 1),
    }
    const next = positions[event.key]
    if (next === undefined) return
    event.preventDefault()
    changePosition(next)
  }

  return (
    <section
      className="bottom-sheet"
      ref={sheet}
      aria-labelledby="sheet-title"
      data-full={full}
      onKeyDown={(event) => {
        if (full && event.key === 'Escape') changePosition(1)
      }}
    >
      <div className="sheet-toolbar">
        {full && (
          <button className="sheet-back" type="button" aria-label="지도로 돌아가기" onClick={() => changePosition(1)}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
        )}
        <div
          className="sheet-grip"
          ref={handle}
          role="slider"
          tabIndex={0}
          aria-label="바텀 시트 높이"
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={2}
          aria-valuenow={position}
          aria-valuetext={positionNames[position]}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={finishDrag}
          onPointerCancel={cancelDrag}
          onLostPointerCapture={cancelDrag}
          onKeyDown={handleKey}
        >
          <span aria-hidden="true" />
        </div>
      </div>
      <div className="sheet-heading">
        <h2 id="sheet-title">{title}</h2>
        {accessory}
      </div>
      {children}
    </section>
  )
}
