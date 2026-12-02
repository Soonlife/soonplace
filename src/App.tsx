import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties } from 'react'

import { BottomSheet, type SheetPosition } from './components/bottom-sheet'
import { CampusMap } from './components/campus-map'
import { BrandTitle, Chip } from './components/ui'
import { getSemanticColors } from './constants/theme'
import { categories, places, type Category } from './places'
import './App.css'
import './sheet.css'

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
  const [starting, setStarting] = useState(true)
  const [category, setCategory] = useState<Category | null>(null)
  const [sheet, setSheet] = useState<SheetPosition>(0)
  const [query, setQuery] = useState('')
  const results = useMemo(() => places.filter((place) => (
    (!category || place.category === category) && place.name.includes(query.trim())
  )), [category, query])
  const theme = Object.fromEntries(
    Object.entries(getSemanticColors(scheme)).flatMap(([group, colors]) => (
      Object.entries(colors).map(([name, value]) => [`--${group}-${name}`, value])
    )),
  ) as CSSProperties

  useEffect(() => {
    const timer = window.setTimeout(() => setStarting(false), 650)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className="app" data-scheme={scheme} style={theme}>
      {starting && (
        <div className="splash">
          <BrandTitle className="splash-brand" />
        </div>
      )}
      <main className="home" data-sheet={sheet} inert={starting} aria-hidden={starting}>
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
                {results.length === 0 ? '조건에 맞는 가게가 없어요.' : ''}
              </p>
            </div>
            <CampusMap scheme={scheme} places={results} />
          </div>
        </div>
        <BottomSheet position={sheet} onPositionChange={setSheet} />
      </main>
    </div>
  )
}

export default App
