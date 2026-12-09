import { memo, useState } from 'react'

import type { Place } from '../data/places'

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

/** 검색 결과·바텀 시트 목록에서 함께 쓰는 가게 카드 */
export const PlaceCard = memo(function PlaceCard({
  place,
  onSelect,
}: {
  place: Place
  onSelect: (place: Place) => void
}) {
  const hours = place.holiday
    ?? (place.openTime && `영업 시작 ${place.openTime}`)
    ?? (place.closeTime && `영업 종료 ${place.closeTime}`)
    ?? (place.lastOrderTime && `라스트오더 ${place.lastOrderTime}`)
  const meta = [place.category.split(',').slice(0, 2).join(', '), hours].filter(Boolean).join(' · ')
  return (
    <li>
      <button type="button" className="place-card" onClick={() => onSelect(place)}>
        <PlaceThumb images={place.images} />
        <div className="place-info">
          <h3>{place.name}</h3>
          <p className="place-meta">{meta}</p>
          <p className="place-reviews">
            리뷰 {Number(place.visitorReviewCount).toLocaleString()}
            {Number(place.blogCafeReviewCount) > 0 && ` · 블로그 ${Number(place.blogCafeReviewCount).toLocaleString()}`}
          </p>
        </div>
      </button>
    </li>
  )
})
