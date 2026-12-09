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

/** 바텀 시트 기본 추천: 방문자 리뷰가 많은 가게 (편의점 제외, 사진 있는 곳 우선) */
export const recommendedPlaces = allPlaces
  .filter((place) => place.businessCategory !== 'cvs' && place.images?.length)
  .sort((a, b) => Number(b.visitorReviewCount) - Number(a.visitorReviewCount))
  .slice(0, 10)
