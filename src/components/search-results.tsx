import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'

import { searchPlaces, type Category, type Place } from '../data/places'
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

function PlaceThumb({ images = [] }: { images?: string[] }) {
  const [failed, setFailed] = useState(0)
  const src = images[failed]
  return (
    <div className="place-thumb">
      {src ? (
        <img
          key={src}
          src={src}
          alt=""
          width="88"
          height="88"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed((value) => value + 1)}
        />
      ) : (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 3v8a2 2 0 0 0 2 2v8M8 3v8M6 3v6M16 21V3c-2.2 1.2-3.5 3.8-3.5 7 0 2 1 3 3.5 3" />
        </svg>
      )}
    </div>
  )
}

const PlaceCard = memo(function PlaceCard({ place }: { place: Place }) {
  const hours = place.holiday
    ?? (place.openTime && `영업 시작 ${place.openTime}`)
    ?? (place.closeTime && `영업 종료 ${place.closeTime}`)
    ?? (place.lastOrderTime && `라스트오더 ${place.lastOrderTime}`)
  const meta = [place.category.split(',').slice(0, 2).join(', '), hours].filter(Boolean).join(' · ')
  return (
    <li>
      <article className="place-card">
        <PlaceThumb images={place.images} />
        <div className="place-info">
          <h3>{place.name}</h3>
          <p className="place-meta">{meta}</p>
          <p className="place-reviews">
            리뷰 {Number(place.visitorReviewCount).toLocaleString()}
            {Number(place.blogCafeReviewCount) > 0 && ` · 블로그 ${Number(place.blogCafeReviewCount).toLocaleString()}`}
          </p>
        </div>
      </article>
    </li>
  )
})

export function SearchResults({
  query,
  onQueryChange,
  category,
  onCategoryChange,
  onBack,
}: {
  query: string
  onQueryChange: (query: string) => void
  category: Category | null
  onCategoryChange: (category: Category | null) => void
  onBack: () => void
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
          {visible.map((place) => <PlaceCard key={place.id} place={place} />)}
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
