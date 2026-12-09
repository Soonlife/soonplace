type MapControlsProps = {
  bearing: number
  locating: boolean
  onLocate: () => void
  onResetNorth: () => void
}

export function MapControls({ bearing, locating, onLocate, onResetNorth }: MapControlsProps) {
  const rotated = Math.abs(bearing) >= 1
  return (
    <div className="map-controls">
      {rotated && (
        <button type="button" className="fab map-compass" aria-label="북쪽 방향으로 돌리기" onClick={onResetNorth}>
          <span className="map-compass-needle" style={{ transform: `rotate(${-bearing}deg)` }}>
            <svg width="22" height="26" viewBox="0 0 22 26" fill="none" aria-hidden="true">
              <path d="M9.9 2.3a1.25 1.25 0 0 1 2.2 0l4.6 8.3a1.25 1.25 0 0 1-1.6 1.75L11 10.8l-4.1 1.55a1.25 1.25 0 0 1-1.6-1.75z" />
              <path d="M8 23v-6l6 6v-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
      )}
      <button type="button" className="fab" aria-label="내 위치로 이동" aria-busy={locating} onClick={onLocate}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <circle cx="12" cy="12" r="8" />
          <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
        </svg>
      </button>
    </div>
  )
}
