import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'

import { searchPlaces, type Category, type Place } from '../data/places'
import { PlaceCard } from './place-card'
import { CategoryChips } from './ui'

export function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  )
}

const pageSize = 20

export function SearchResults({
  query,
  onQueryChange,
  category,
  onCategoryChange,
  onBack,
  onSelect,
}: {
  query: string
  onQueryChange: (query: string) => void
  category: Category | null
  onCategoryChange: (category: Category | null) => void
  onBack: () => void
  onSelect: (place: Place) => void
}) {
  const deferredQuery = useDeferredValue(query)
  const results = useMemo(() => searchPlaces(deferredQuery, category), [deferredQuery, category])
  const keyword = deferredQuery.trim()
  const [paging, setPaging] = useState({ results, limit: pageSize })
  if (paging.results !== results) setPaging({ results, limit: pageSize })
  const limit = paging.limit
  const sentinel = useRef<HTMLLIElement>(null)
  const visible = results.slice(0, limit)
  const hasMore = limit < results.length

  useEffect(() => {
    const node = sentinel.current
    if (!node || !hasMore) return
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setPaging((value) => ({ ...value, limit: value.limit + pageSize })),
      { rootMargin: '400px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, limit])

  return (
    <section className="results" aria-label="검색 결과" onKeyDown={(event) => event.key === 'Escape' && onBack()}>
      <header className="results-header">
        <button className="results-back" type="button" aria-label="지도로 돌아가기" onClick={onBack}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <label className="search-box results-search">
          <SearchIcon />
          <input
            type="search"
            aria-label="가게 검색"
            placeholder="가게 검색"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
          />
        </label>
      </header>
      <CategoryChips className="results-filters" value={category} onChange={onCategoryChange} />
      <p className="sr-only" role="status">{results.length}개의 가게</p>
      {results.length ? (
        <ul className="results-list">
          {visible.map((place) => <PlaceCard key={place.id} place={place} onSelect={onSelect} />)}
          {hasMore && <li ref={sentinel} aria-hidden="true" />}
        </ul>
      ) : (
        <p className="results-empty">
          {keyword && `‘${keyword}’에 대한 `}{category ? `${category} 가게` : '가게'}가 없어요.
        </p>
      )}
    </section>
  )
}
