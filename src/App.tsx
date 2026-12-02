import { useState, useSyncExternalStore, type CSSProperties } from 'react'

import { BottomSheet, type SheetPosition } from './components/bottom-sheet'
import { CampusMap, type MapStatus } from './components/campus-map'
import { SearchIcon, SearchResults } from './components/search-results'
import { searchPlaces, suggestions, suggestPlaces } from './data/places'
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

function Highlight({ text, keyword }: { text: string, keyword: string }) {
  const index = text.toLowerCase().indexOf(keyword.toLowerCase())
  if (index < 0) return <span className="suggestion-name">{text}</span>
  const end = index + keyword.length
  return (
    <span className="suggestion-name">
      {text.slice(0, index)}<mark>{text.slice(index, end)}</mark>{text.slice(end)}
    </span>
  )
}

function App() {
  const scheme = useSyncExternalStore(subscribeToScheme, getScheme)
  const [mapStatus, setMapStatus] = useState<MapStatus>('loading')
  const starting = mapStatus === 'loading'
  const [category, setCategory] = useState<Category | null>(null)
  const [sheet, setSheet] = useState<SheetPosition>(0)
  const [dragHeight, setDragHeight] = useState<number>()
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [showResults, setShowResults] = useState(false)

  const matches = suggestPlaces(query)
  const typing = query.trim() !== ''

  function submitSearch(value: string) {
    setQuery(value)
    setSearchOpen(false)
    setShowResults(true)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }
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
        inert={starting || showResults}
        aria-hidden={starting}
      >
        <div className="home-content" inert={sheet === 2} aria-hidden={sheet === 2}>
          <header className="app-header">
            <BrandTitle />
          </header>
          <div className="map-area">
            <div className="map-tools">
              <div
                className="search-wrap"
                onFocus={() => setSearchOpen(true)}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setSearchOpen(false)
                }}
              >
                <form
                  className="search-form"
                  role="search"
                  data-open={searchOpen}
                  onSubmit={(event) => {
                    event.preventDefault()
                    submitSearch(query)
                  }}
                >
                  <label className="search-box">
                    <SearchIcon />
                    <input
                      type="search"
                      aria-label="가게 검색"
                      placeholder="가게 검색"
                      enterKeyHint="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </label>
                  {searchOpen && (
                    <ul className="suggestions" aria-label={typing ? '가게 검색 결과' : '추천 검색어'}>
                      {!typing && suggestions.map((word) => (
                        <li key={word}>
                          <button type="button" onClick={() => submitSearch(word)}>{word}</button>
                        </li>
                      ))}
                      {typing && matches.map((place) => (
                        <li key={place.id}>
                          <button type="button" onClick={() => submitSearch(place.name)}>
                            <Highlight text={place.name} keyword={query.trim()} />
                            <span className="suggestion-category">{place.category.split(',')[0]}</span>
                          </button>
                        </li>
                      ))}
                      {typing && !matches.length && <li className="suggestions-empty">일치하는 가게가 없어요.</li>}
                    </ul>
                  )}
                </form>
              </div>
              {!searchOpen && (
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
              )}
              <p className="search-status" role="status">
                {!searchOpen && (query.trim() || category) && !searchPlaces(`${query} ${category ?? ''}`).length ? '등록된 가게가 없어요.' : ''}
              </p>
            </div>
            <CampusMap scheme={scheme} status={mapStatus} onStatusChange={setMapStatus} />
          </div>
        </div>
        <BottomSheet position={sheet} onPositionChange={setSheet} onDragHeightChange={setDragHeight} />
      </main>
      {showResults && (
        <SearchResults query={query} onQueryChange={setQuery} onBack={() => setShowResults(false)} />
      )}
    </div>
  )
}

export default App
