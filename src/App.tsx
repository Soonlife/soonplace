import { useState, useSyncExternalStore, type CSSProperties } from 'react'

import { BottomSheet, type SheetPosition } from './components/bottom-sheet'
import { CampusMap, type MapStatus } from './components/campus-map'
import { BrandTitle, Chip } from './components/ui'
import { getSemanticColors } from './constants/theme'
import './App.css'
import './sheet.css'

const categories = ['한식', '분식', '카페', '편의점'] as const
type Category = (typeof categories)[number]

const colorPreference = '(prefers-color-scheme: dark)'

function subscribeToScheme(onChange: () => void) {
  const media = window.matchMedia(colorPreference)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function getScheme() {
  return window.matchMedia(colorPreference).matches ? 'dark' : 'light'
}

function App() {
  const scheme = useSyncExternalStore(subscribeToScheme, getScheme)
  const [mapStatus, setMapStatus] = useState<MapStatus>('loading')
  const starting = mapStatus === 'loading'
  const [category, setCategory] = useState<Category | null>(null)
  const [sheet, setSheet] = useState<SheetPosition>(0)
  const [dragHeight, setDragHeight] = useState<number>()
  const [query, setQuery] = useState('')
  const theme = Object.fromEntries(
    Object.entries(getSemanticColors(scheme)).flatMap(([group, colors]) => (
      Object.entries(colors).map(([name, value]) => [`--${group}-${name}`, value])
    )),
  ) as CSSProperties

  return (
    <div className="app" data-scheme={scheme} style={theme}>
      <div className="splash" data-hidden={!starting} aria-hidden={!starting}>
        <BrandTitle className="splash-brand" />
        <span className="sr-only" role="status">지도를 불러오고 있어요.</span>
      </div>
      <main
        className="home"
        data-sheet={sheet}
        data-dragging={dragHeight !== undefined}
        style={dragHeight === undefined ? undefined : { '--drag-height': `${dragHeight}px` } as CSSProperties}
        inert={starting}
        aria-hidden={starting}
      >
        <div className="home-content" inert={sheet === 2} aria-hidden={sheet === 2}>
          <header className="app-header">
            <BrandTitle />
          </header>
          <div className="map-area">
            <div className="map-tools">
              <label className="search-box">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="m16 16 4 4" />
                </svg>
                <input
                  type="search"
                  aria-label="가게 검색"
                  placeholder="가게 검색"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <div className="map-filters" role="group" aria-label="가게 카테고리">
                {categories.map((name) => (
                  <Chip
                    key={name}
                    label={name}
                    active={category === name}
                    onClick={() => setCategory((current) => current === name ? null : name)}
                  />
                ))}
              </div>
              <p className="search-status" role="status">
                {query.trim() || category ? '등록된 가게가 없어요.' : ''}
              </p>
            </div>
            <CampusMap scheme={scheme} status={mapStatus} onStatusChange={setMapStatus} />
          </div>
        </div>
        <BottomSheet position={sheet} onPositionChange={setSheet} onDragHeightChange={setDragHeight} />
      </main>
    </div>
  )
}

export default App
