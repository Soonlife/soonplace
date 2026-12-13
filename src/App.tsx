import { useCallback, useMemo, useState, useSyncExternalStore, type CSSProperties } from 'react'

import { BottomSheet, type SheetPosition } from './components/bottom-sheet'
import { CampusMap, type MapStatus } from './components/campus-map'
import { PlaceCard } from './components/place-card'
import { SearchIcon, SearchResults } from './components/search-results'
import { allPlaces, placeSortLabels, placeSorts, rankedPlaces, searchPlaces, suggestions, suggestPlaces, type Category, type Place, type PlaceSort } from './data/places'
import StoreDetail from './pages/StoreDetail'
import { BrandTitle, CategoryChips } from './components/ui'
import { getSemanticColors } from './constants/theme'
import './App.css'
import './sheet.css'

const colorPreference = '(prefers-color-scheme: dark)'
/** StoreDetail·지도 패딩과 같은 기준. 이 너비부터 메인 UI도 왼쪽 패널이다. */
const widePreference = '(min-width: 900px)'

function subscribeToScheme(onChange: () => void) {
  const media = window.matchMedia(colorPreference)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function getScheme() {
  return window.matchMedia(colorPreference).matches ? 'dark' : 'light'
}

function subscribeWide(onChange: () => void) {
  const media = window.matchMedia(widePreference)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function getWide() {
  return window.matchMedia(widePreference).matches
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
  const wide = useSyncExternalStore(subscribeWide, getWide)
  const [mapStatus, setMapStatus] = useState<MapStatus>('loading')
  const starting = mapStatus === 'loading'
  const [category, setCategory] = useState<Category | null>(null)
  const [sort, setSort] = useState<PlaceSort>('reviews')
  const [sheet, setSheet] = useState<SheetPosition>(0)
  const [dragHeight, setDragHeight] = useState<number>()
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [selected, setSelected] = useState<Place | null>(null)
  const [closingDetail, setClosingDetail] = useState(false)

  const themedPlaces = useMemo(() => category ? searchPlaces('', category) : [], [category])
  const sheetPlaces = useMemo(() => {
    if (category) return rankedPlaces(themedPlaces, sort)
    const pool = allPlaces.filter((place) => place.businessCategory !== 'cvs' && place.images?.length)
    return rankedPlaces(pool, sort, 10)
  }, [category, sort, themedPlaces])
  const mapPlaces = useMemo(() => {
    if (closingDetail) return []
    if (selected) return [selected]
    if (category) return sheetPlaces
    return []
  }, [category, closingDetail, selected, sheetPlaces])
  const matches = suggestPlaces(query, category)
  const typing = query.trim() !== ''

  function submitSearch(value: string) {
    setQuery(value)
    setSearchOpen(false)
    setShowResults(true)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }

  /** 지도에서 테마를 고르면 지도에 마커를 찍고 바텀 시트를 올려 목록을 보여준다. */
  function selectCategory(next: Category | null) {
    setCategory(next)
    setSheet(next ? 1 : 0)
  }

  function openPlace(place: Place) {
    setClosingDetail(false)
    setSelected(place)
    setSearchOpen(false)
    setShowResults(false)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }

  function openPlaceById(id: string) {
    const place = allPlaces.find((item) => item.id === id)
    if (place) openPlace(place)
  }

  const beginClose = useCallback(() => {
    setClosingDetail(true)
    setCategory(null)
    setSheet(0)
    setShowResults(false)
    setSearchOpen(false)
  }, [])

  const finishClose = useCallback(() => {
    setSelected(null)
    setClosingDetail(false)
  }, [])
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
        data-detail={selected !== null && !closingDetail}
        data-dragging={dragHeight !== undefined}
        style={dragHeight === undefined ? undefined : { '--drag-height': `${dragHeight}px` } as CSSProperties}
        inert={starting || showResults}
        aria-hidden={starting}
      >
        <div className="home-content" inert={!wide && sheet === 2} aria-hidden={!wide && sheet === 2}>
          <div className="map-area">
            <CampusMap
              scheme={scheme}
              status={mapStatus}
              onStatusChange={setMapStatus}
              places={mapPlaces}
              focus={closingDetail ? null : selected}
              onPlaceSelect={openPlaceById}
            />
          </div>
          <div className="map-chrome">
            <header className="app-header">
              <BrandTitle />
            </header>
            <div className="map-tools">
              <div
                className="search-wrap"
                onPointerDown={() => setSearchOpen(true)}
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
                          <button type="button" onClick={() => openPlace(place)}>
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
              {(!searchOpen || wide) && (
                <CategoryChips className="map-filters" value={category} onChange={selectCategory} />
              )}
            </div>
          </div>
        </div>
        <BottomSheet
          title={category ? `${category} ${sheetPlaces.length}곳` : `추천 업체 ${sheetPlaces.length}곳`}
          accessory={(
            <label className="sheet-sort">
              <span className="sr-only">정렬</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as PlaceSort)}>
                {placeSorts.map((key) => (
                  <option key={key} value={key}>{placeSortLabels[key]}</option>
                ))}
              </select>
            </label>
          )}
          position={sheet}
          onPositionChange={setSheet}
          onDragHeightChange={setDragHeight}
        >
          {category && !sheetPlaces.length ? (
            <p className="sheet-empty">{category} 가게가 없어요.</p>
          ) : (
            <ul className="sheet-list" aria-label={category ? `${category} 가게 목록` : '추천 업체 목록'}>
              {sheetPlaces.map((place) => (
                <PlaceCard key={place.id} place={place} onSelect={openPlace} />
              ))}
            </ul>
          )}
        </BottomSheet>
      </main>
      {showResults && (
        <SearchResults
          query={query}
          onQueryChange={setQuery}
          category={category}
          onCategoryChange={setCategory}
          onBack={() => setShowResults(false)}
          onSelect={openPlace}
        />
      )}
      {selected && (
        <StoreDetail key={selected.id} place={selected} closing={closingDetail} onClose={beginClose} onClosed={finishClose} />
      )}
    </div>
  )
}

export default App
