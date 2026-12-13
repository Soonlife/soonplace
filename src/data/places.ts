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

/** 메인 지도 위 테마 필터 */
export const categories = ['한식', '분식', '카페', '편의점'] as const
export type Category = (typeof categories)[number]

/** 테마별로 묶을 세부 카테고리. 데이터의 category 값(쉼표 구분)과 정확히 일치해야 한다. */
const categoryTags: Record<Category, ReadonlySet<string>> = {
  한식: new Set([
    '한식', '한정식', '기사식당', '국밥', '순댓국', '해장국', '감자탕', '추어탕', '칼국수', '국수', '만두',
    '찌개', '전골', '덮밥', '컵밥', '도시락', '육류', '고기요리', '돼지고기구이', '소고기구이', '정육식당',
    '족발', '보쌈', '닭갈비', '닭요리', '오리요리', '곱창', '막창', '양', '아귀찜', '해물찜',
  ]),
  분식: new Set(['분식', '종합분식', '떡볶이', '김밥', '오뎅', '토스트', '핫도그']),
  카페: new Set(['카페', '테이크아웃커피', '디저트', '베이커리', '와플', '도넛', '빙수', '아이스크림', '차']),
  편의점: new Set(['편의점']),
}

/** 업종 코드만으로도 테마가 확실한 경우 */
const categoryBusiness: Partial<Record<Category, string>> = {
  카페: 'cafe',
  편의점: 'cvs',
}

export function matchesCategory(place: Place, category: Category) {
  if (place.businessCategory && place.businessCategory === categoryBusiness[category]) return true
  const tags = categoryTags[category]
  return place.category.split(',').some((tag) => tags.has(tag.trim()))
}

function inCategory(category: Category | null) {
  return category ? allPlaces.filter((place) => matchesCategory(place, category)) : allPlaces
}

/** 검색어(상호명·카테고리)와 테마 필터를 함께 적용 */
export function searchPlaces(query: string, category: Category | null = null) {
  const keyword = query.trim().toLowerCase()
  const pool = inCategory(category)
  if (!keyword) return pool
  return pool.filter((place) => `${place.name} ${place.category}`.toLowerCase().includes(keyword))
}

/** 상호명 자동완성: 이름이 검색어로 시작하는 가게를 먼저, 그다음 포함하는 가게 */
export function suggestPlaces(query: string, category: Category | null = null, limit = 8) {
  const keyword = query.trim().toLowerCase()
  if (!keyword) return []
  const starts: Place[] = []
  const includes: Place[] = []
  for (const place of inCategory(category)) {
    const name = place.name.toLowerCase()
    if (name.startsWith(keyword)) starts.push(place)
    else if (name.includes(keyword)) includes.push(place)
  }
  return [...starts, ...includes].slice(0, limit)
}

/** 지도 초기 중심과 같은 캠퍼스 기준점. PC에서는 현재 위치 대신 여기서 거리를 재다. */
const campus = { x: 126.9329, y: 36.7701 }

export const placeSorts = ['reviews', 'distance', 'value'] as const
export type PlaceSort = (typeof placeSorts)[number]
export const placeSortLabels: Record<PlaceSort, string> = {
  reviews: '리뷰순',
  distance: '거리순',
  value: '가성비순',
}

/** "1,497", "500+"처럼 섞인 리뷰 수 문자열을 숫자로 읽는다. */
export function reviewCount(value: string) {
  const digits = value.replace(/[^\d]/g, '')
  return digits ? Number(digits) : 0
}

/** 캠퍼스 중심에서 가게까지 직선거리를 도보 분으로 바꾼다. 분속 75m. */
export function walkMinutes(place: Place) {
  if (place.x === undefined || place.y === undefined) return null
  const toRad = (degree: number) => degree * Math.PI / 180
  const dLat = toRad(place.y - campus.y)
  const dLng = toRad(place.x - campus.x)
  const lat1 = toRad(campus.y)
  const lat2 = toRad(place.y)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  const meters = 2 * 6371000 * Math.asin(Math.sqrt(a))
  return Math.max(1, Math.round(meters / 75))
}

function priceWon(averagePrice?: string) {
  const match = averagePrice?.match(/(\d{1,3}(?:,\d{3})+|\d+)\s*원/)
  if (!match) return null
  const value = Number(match[1].replaceAll(',', ''))
  return Number.isFinite(value) ? value : null
}

/** 카드·상세에 쓸 1인 가격. 없으면 null. */
export function priceLabel(averagePrice?: string) {
  const value = priceWon(averagePrice)
  if (value === null) return null
  if (value >= 10000) {
    const man = value / 10000
    const text = man >= 10 ? String(Math.round(man)) : man.toFixed(1).replace(/\.0$/, '')
    return `~${text}만`
  }
  return `~${value.toLocaleString()}원`
}

/** 평점 대비 가격. 가격이 없으면 맨 뒤로 보낸다. */
function valueScore(place: Place) {
  const price = priceWon(place.averagePrice)
  if (!price) return -1
  const score = place.visitorReviewScore && place.visitorReviewScore > 0 ? place.visitorReviewScore : 3
  return score / price
}

function comparePlaces(sort: PlaceSort) {
  return (a: Place, b: Place) => {
    if (sort === 'distance') {
      return (walkMinutes(a) ?? Number.POSITIVE_INFINITY) - (walkMinutes(b) ?? Number.POSITIVE_INFINITY)
    }
    if (sort === 'value') return valueScore(b) - valueScore(a)
    return reviewCount(b.visitorReviewCount) - reviewCount(a.visitorReviewCount)
  }
}

/** 추천·테마 목록을 정렬한다. limit가 있으면 앞에서 그만큼만 남긴다. */
export function rankedPlaces(places: Place[], sort: PlaceSort, limit?: number) {
  const sorted = [...places].sort(comparePlaces(sort))
  return limit === undefined ? sorted : sorted.slice(0, limit)
}
