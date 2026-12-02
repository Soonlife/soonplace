export const categories = ['한식', '분식', '카페', '편의점'] as const

export type Category = (typeof categories)[number]
export type Place = {
  name: string
  category: Category
  coordinates: [number, number]
}

// 가게 정보 연동 전 지도와 검색을 확인할 수 있는 시연 데이터.
export const places: Place[] = [
  { name: '한식 예시', category: '한식', coordinates: [126.93194, 36.7711] },
  { name: '분식 예시', category: '분식', coordinates: [126.93275, 36.77134] },
  { name: '카페 예시', category: '카페', coordinates: [126.93343, 36.77081] },
  { name: '편의점 예시', category: '편의점', coordinates: [126.93158, 36.77038] },
]
