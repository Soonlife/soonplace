import places from './places.json'

export type Place = {
  id: string
  name: string
  category: string
  businessCategory?: string
  address: string
  jibunAddress?: string
  /** 경도 / 위도 */
  x?: number
  y?: number
  phone?: string
  /** 썸네일 후보 (앞에서부터 시도) */
  images?: string[]
  visitorReviewCount: string
  blogCafeReviewCount: string
  visitorReviewScore?: number
  microReview?: string
  options?: string[]
  popularMenu?: string
  averagePrice?: string
  saveCount?: string
  hasBooking?: boolean
  newOpening?: boolean
  parcelService?: boolean
  /** 영업 시작 시각 (HH:MM) */
  openTime?: string
  /** 영업 종료 시각 (HH:MM) */
  closeTime?: string
  lastOrderTime?: string
  holiday?: string
}

export const allPlaces: Place[] = places

/** 데이터에서 가장 많이 등장하는 카테고리를 추천 검색어로 사용 */
export const suggestions = (() => {
  const counts = new Map<string, number>()
  for (const place of allPlaces) {
    for (const tag of place.category.split(',')) {
      if (tag) counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([tag]) => tag)
})()

export function searchPlaces(query: string) {
  const keyword = query.trim().toLowerCase()
  if (!keyword) return allPlaces
  return allPlaces.filter((place) => `${place.name} ${place.category}`.toLowerCase().includes(keyword))
}

/** 상호명 자동완성: 이름이 검색어로 시작하는 가게를 먼저, 그다음 포함하는 가게 */
export function suggestPlaces(query: string, limit = 8) {
  const keyword = query.trim().toLowerCase()
  if (!keyword) return []
  const starts: Place[] = []
  const includes: Place[] = []
  for (const place of allPlaces) {
    const name = place.name.toLowerCase()
    if (name.startsWith(keyword)) starts.push(place)
    else if (name.includes(keyword)) includes.push(place)
  }
  return [...starts, ...includes].slice(0, limit)
}
