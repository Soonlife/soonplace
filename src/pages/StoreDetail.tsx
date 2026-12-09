import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import type { Place } from '../data/places'
import './StoreDetail.css'

// 업체 상세 화면 (soonplace_store_detail.html 시안 이식)
// 바텀 시트 드래그는 pointermove마다 리렌더하지 않도록 시안처럼 DOM을 직접 다룬다.

type Snap = 'full' | 'half' | 'peek'
type Drag = { id: number; x: number; y: number; base: number; now: number; dy: number }

const SNAPS: Snap[] = ['full', 'half', 'peek']

// StoreDetail.css의 PC 레이아웃 media query와 같은 기준
const isWide = () => window.matchMedia('(min-width: 900px)').matches

// 시트 위치별 translateY(px)
const sheetOffset = (screen: HTMLElement, snap: Snap) => {
  const h = screen.clientHeight
  return { full: 0, half: h * 0.42, peek: h - 190 }[snap]
}

const ICONS = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  back: <path d="m15 5-7 7 7 7" />,
  photo: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="m4 18 5-5 4 4 3-3 4 4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1-5 15-5 16 0" />
    </>
  ),
  bag: <path d="M5 8h14l-1 13H6zM9 8a3 3 0 0 1 6 0" />,
  pin: (
    <>
      <path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z" />
      <circle cx="12" cy="9" r="2.5" />
    </>
  ),
  phone: (
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />
  ),
  bookmark: <path d="M6 3h12v18l-6-4-6 4z" />,
  navigate: <path d="M21 3 3 10.5l7.5 3 3 7.5z" />,
}

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
}

const TABS = [
  { id: 'home', label: '홈' },
  { id: 'menu', label: '메뉴' },
  { id: 'reviews', label: '리뷰' },
  { id: 'info', label: '정보' },
] as const
type TabId = (typeof TABS)[number]['id']

// 지도 초기 중심과 같은 캠퍼스 기준점. 도보 시간은 여기서 가게까지 직선거리로 잡는다.
const CAMPUS = { x: 126.9329, y: 36.7701 }

function minutesOf(value: string) {
  const [hour, minute] = value.split(':').map(Number)
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null
  return hour * 60 + minute
}

function isOpenNow(place: Place, now = new Date()) {
  const start = place.openTime ? minutesOf(place.openTime) : place.closeTime ? 0 : null
  const end = place.closeTime ? minutesOf(place.closeTime) : place.openTime ? 24 * 60 : null
  if (start === null || end === null) return null
  const current = now.getHours() * 60 + now.getMinutes()
  if (end === start) return true
  return end > start ? current >= start && current < end : current >= start || current < end
}

function hoursText(place: Place) {
  if (place.holiday) return place.holiday
  if (place.openTime && place.closeTime) return `${place.openTime} – ${place.closeTime}`
  if (place.openTime) return `${place.openTime} 오픈`
  if (place.closeTime) return `${place.closeTime} 마감`
  if (place.lastOrderTime) return `라스트오더 ${place.lastOrderTime}`
  return '영업시간 정보 없음'
}

function walkMinutes(place: Place) {
  if (place.x === undefined || place.y === undefined) return null
  const toRad = (degree: number) => degree * Math.PI / 180
  const dLat = toRad(place.y - CAMPUS.y)
  const dLng = toRad(place.x - CAMPUS.x)
  const lat1 = toRad(CAMPUS.y)
  const lat2 = toRad(place.y)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  const meters = 2 * 6371000 * Math.asin(Math.sqrt(a))
  return Math.max(1, Math.round(meters / 75))
}

function priceLabel(averagePrice?: string) {
  const match = averagePrice?.match(/(\d{1,3}(?:,\d{3})+|\d+)\s*원/)
  if (!match) return '—'
  const value = Number(match[1].replaceAll(',', ''))
  if (!Number.isFinite(value)) return '—'
  if (value >= 10000) {
    const man = value / 10000
    const text = man >= 10 ? String(Math.round(man)) : man.toFixed(1).replace(/\.0$/, '')
    return `~${text}만`
  }
  return `~${match[1]}`
}

function menuNames(place: Place) {
  return (place.popularMenu ?? '').split(',').map((name) => name.trim()).filter(Boolean)
}

function visitTips(place: Place) {
  const tips: { icon: keyof typeof ICONS, text: string }[] = []
  const options = place.options ?? []
  if (options.includes('포장')) tips.push({ icon: 'bag', text: '포장할 수 있어요' })
  if (options.includes('예약')) tips.push({ icon: 'clock', text: '예약할 수 있어요' })
  if (options.includes('단체 이용 가능')) tips.push({ icon: 'person', text: '여러 명이 함께 이용할 수 있어요' })
  if (options.includes('주차')) tips.push({ icon: 'pin', text: '주차가 가능해요' })
  if (options.includes('배달')) tips.push({ icon: 'bag', text: '배달이 가능해요' })
  return tips
}

function StorePhotos({ images = [] }: { images?: string[] }) {
  const [failed, setFailed] = useState<string[]>([])
  const available = images.filter((src) => !failed.includes(src))
  const shown = available.slice(0, 4)
  const extra = available.length - shown.length
  return (
    <div className="photos" data-count={Math.min(shown.length, 4)}>
      {shown.length ? shown.map((src) => (
        <div className="ph" key={src}>
          <img
            src={src}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setFailed((urls) => urls.includes(src) ? urls : [...urls, src])}
          />
        </div>
      )) : (
        <div className="ph"><Icon name="photo" /></div>
      )}
      {extra > 0 && <div className="ph more">+{extra}</div>}
    </div>
  )
}

function StoreDetail({
  place,
  closing,
  onClose,
  onClosed,
}: {
  place: Place
  closing: boolean
  onClose: () => void
  onClosed: () => void
}) {
  const screenRef = useRef<HTMLElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const topbarRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const snapRef = useRef<Snap>('half')
  const closingRef = useRef(closing)
  const pinnedTab = useRef(false)
  const sections = useRef<Record<TabId, HTMLElement | null>>({
    home: null,
    menu: null,
    reviews: null,
    info: null,
  })

  const [tab, setTab] = useState<TabId>('home')
  const [saved, setSaved] = useState(false)
  const [rating, setRating] = useState(0)

  const open = isOpenNow(place)
  const walk = walkMinutes(place)
  const menus = menuNames(place)
  const tips = visitTips(place)
  const reviewCount = Number(place.visitorReviewCount) || 0
  const blogCount = Number(place.blogCafeReviewCount) || 0
  const category = place.category.split(',')[0] || '가게'
  const featured = menus.slice(0, 4)
  const restMenus = menus.slice(4)

  useLayoutEffect(() => {
    closingRef.current = closing
  }, [closing])

  useEffect(() => {
    if (!closing) return
    const sheet = sheetRef.current
    if (!sheet || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onClosed()
      return
    }
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      onClosed()
    }
    sheet.classList.remove('dragging', 'full')
    const onEnd = (event: TransitionEvent) => {
      if (event.target !== sheet || event.propertyName !== 'transform') return
      finish()
    }
    sheet.addEventListener('transitionend', onEnd)
    const timer = window.setTimeout(finish, 400)
    return () => {
      sheet.removeEventListener('transitionend', onEnd)
      window.clearTimeout(timer)
    }
  }, [closing, onClosed])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const call = () => {
    if (place.phone) window.location.href = `tel:${place.phone}`
  }

  const navigate = () => {
    if (place.x === undefined || place.y === undefined) return
    const url = `https://map.kakao.com/link/to/${encodeURIComponent(place.name)},${place.y},${place.x}`
    window.open(url, '_blank', 'noopener')
  }

  const snapTo = useCallback((snap: Snap) => {
    const screen = screenRef.current
    const sheet = sheetRef.current
    const body = bodyRef.current
    if (!screen || !sheet || !body || closingRef.current) return
    snapRef.current = snap
    sheet.classList.toggle('full', snap === 'full')
    sheet.style.transform = `translateY(${sheetOffset(screen, snap)}px)`
    if (snap !== 'full' && !isWide()) body.scrollTop = 0
  }, [])

  // 시트 드래그, 휠, 리사이즈 처리 (시안 스크립트와 동일한 동작)
  useLayoutEffect(() => {
    const screen = screenRef.current
    const sheet = sheetRef.current
    if (!screen || !sheet) return

    let drag: Drag | null = null
    let moved = false

    const onPointerDown = (e: PointerEvent) => {
      moved = false
      if (isWide() || closingRef.current) return
      const target = e.target as Element
      // 닫기·탭 같은 버튼은 시트를 끌지 않는다. 손잡이만 드래그로 남긴다.
      if (target.closest('button, a') && !target.closest('.grab')) return
      // full 상태에서는 상단 바를 잡았을 때만 끌어내린다
      if (snapRef.current === 'full' && !topbarRef.current?.contains(target)) return
      const base = sheetOffset(screen, snapRef.current)
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, base, now: base, dy: 0 }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      if (!moved) {
        if (Math.abs(dy) < 8 || Math.abs(dx) > Math.abs(dy)) return
        moved = true
        sheet.classList.add('dragging')
      }
      drag.now = Math.min(Math.max(drag.base + dy, 0), sheetOffset(screen, 'peek'))
      drag.dy = dy
      sheet.style.transform = `translateY(${drag.now}px)`
    }

    const onPointerEnd = () => {
      if (!drag) return
      sheet.classList.remove('dragging')
      if (moved) {
        const { now, dy } = drag
        // 가장 가까운 위치로 붙이고, 제자리라도 60px 넘게 끌었으면 한 단계 이동
        let next = SNAPS.reduce((a, b) =>
          Math.abs(sheetOffset(screen, b) - now) < Math.abs(sheetOffset(screen, a) - now) ? b : a,
        )
        if (next === snapRef.current && Math.abs(dy) > 60) {
          const i = SNAPS.indexOf(next) + Math.sign(dy)
          next = SNAPS[Math.min(Math.max(i, 0), SNAPS.length - 1)]
        }
        snapTo(next)
      }
      drag = null
    }

    // 드래그 직후 따라오는 click은 무시
    const onClickCapture = (e: MouseEvent) => {
      if (!moved) return
      e.stopPropagation()
      e.preventDefault()
      moved = false
    }

    const onWheel = (e: WheelEvent) => {
      if (!isWide() && snapRef.current !== 'full' && e.deltaY > 10) {
        e.preventDefault()
        snapTo('full')
      }
    }

    const onResize = () => snapTo(snapRef.current)

    sheet.addEventListener('pointerdown', onPointerDown)
    sheet.addEventListener('click', onClickCapture, true)
    sheet.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerEnd)
    window.addEventListener('pointercancel', onPointerEnd)
    window.addEventListener('resize', onResize)
    let frame = 0
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (isWide() || reduced) {
      snapTo(snapRef.current)
    } else {
      // 기본 transform이 0이라 트랜지션이 켜진 채로 맞추면 시트가 위에서 내려온다.
      // 화면 밖에 둔 뒤 다음 프레임에 절반 높이로 올려 아래에서 올라오게 한다.
      const cta = screen.querySelector<HTMLElement>('.cta')
      const hidden = screen.clientHeight
      sheet.style.transition = 'none'
      sheet.style.transform = `translateY(${hidden}px)`
      if (cta) {
        cta.style.transition = 'none'
        cta.style.transform = `translateY(${hidden - sheetOffset(screen, snapRef.current)}px)`
      }
      sheet.getBoundingClientRect()
      sheet.style.transition = ''
      if (cta) cta.style.transition = ''
      frame = requestAnimationFrame(() => {
        if (closingRef.current) return
        snapTo(snapRef.current)
        if (cta) cta.style.transform = ''
      })
    }

    return () => {
      cancelAnimationFrame(frame)
      sheet.removeEventListener('pointerdown', onPointerDown)
      sheet.removeEventListener('click', onClickCapture, true)
      sheet.removeEventListener('wheel', onWheel)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerEnd)
      window.removeEventListener('pointercancel', onPointerEnd)
      window.removeEventListener('resize', onResize)
    }
  }, [snapTo])

  const sectionRef = (id: TabId) => (el: HTMLElement | null) => {
    sections.current[id] = el
  }

  const goTab = (id: TabId) => {
    pinnedTab.current = true
    setTab(id)
    if (!isWide()) snapTo('full')
    requestAnimationFrame(() => {
      sections.current[id]?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    })
  }

  // 스크롤 위치에 맞춰 탭 선택 표시. 탭을 눌러 이동하는 동안에는 선택을 유지한다.
  const onBodyScroll = () => {
    if (pinnedTab.current) return
    const body = bodyRef.current
    if (!body) return
    const line = body.getBoundingClientRect().top + 60
    let current: TabId = 'home'
    for (const { id } of TABS) {
      const top = sections.current[id]?.getBoundingClientRect().top
      if (top !== undefined && top <= line) current = id
    }
    setTab(current)
  }

  return (
    <main className={closing ? 'store-detail closing' : 'store-detail'} ref={screenRef}>
      <div className="search">
        <Icon name="search" />
        <span>{place.name}</span>
        <button type="button" className="icon-btn" aria-label="업체 정보 닫기" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>

      <div className="sheet" ref={sheetRef}>
        <button
          type="button"
          className="grab"
          aria-label="시트 펼치기"
          onClick={() => snapTo(snapRef.current === 'peek' ? 'half' : 'full')}
        >
          <i />
        </button>
        <div className="topbar" ref={topbarRef}>
          <button type="button" className="icon-btn" aria-label="지도로 돌아가기" onClick={() => snapTo('half')}>
            <Icon name="back" />
          </button>
          <b>{place.name}</b>
        </div>

        <div
          className="body"
          ref={bodyRef}
          onScroll={onBodyScroll}
          onPointerDown={() => { pinnedTab.current = false }}
          onWheel={() => { pinnedTab.current = false }}
        >
          <div className="head">
            <div>
              <h1>{place.name}</h1>
              <p className="meta">{category} · {place.address}</p>
            </div>
            <button
              type="button"
              className="icon-btn close-half"
              aria-label="업체 정보 닫기"
              onClick={onClose}
            >
              <Icon name="close" />
            </button>
          </div>
          <dl className="stats">
            <div>
              <dt>영업</dt>
              <dd className={open === null ? undefined : open ? 'open' : 'closed'}>
                {open === null ? '정보 없음' : open ? '영업 중' : '영업 종료'}
              </dd>
            </div>
            <div>
              <dt>평점 ({reviewCount.toLocaleString()})</dt>
              <dd className={place.visitorReviewScore ? 'star' : undefined}>
                {place.visitorReviewScore ? `★ ${place.visitorReviewScore.toFixed(1)}` : '—'}
              </dd>
            </div>
            <div>
              <dt>도보</dt>
              <dd>{walk === null ? '—' : `${walk}분`}</dd>
            </div>
            <div>
              <dt>1인</dt>
              <dd>{priceLabel(place.averagePrice)}</dd>
            </div>
          </dl>
          <StorePhotos images={place.images} />

          <nav className="tabs">
            {TABS.map(({ id, label }) => (
              <button type="button" key={id} aria-selected={tab === id} onClick={() => goTab(id)}>
                {label}
              </button>
            ))}
          </nav>

          <section ref={sectionRef('home')}>
            {(place.microReview || place.saveCount) && (
              <div className="coupon">
                <div>
                  {place.microReview ?? `저장 ${place.saveCount}`}
                  {place.microReview && place.saveCount && <span>저장 {place.saveCount}</span>}
                </div>
              </div>
            )}
            {tips.length > 0 && (
              <>
                <h2>방문 전 체크</h2>
                <ul className="tips">
                  {tips.map((tip) => (
                    <li key={tip.text}>
                      <Icon name={tip.icon} />
                      {tip.text}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {!place.microReview && !place.saveCount && tips.length === 0 && (
              <p className="empty">등록된 소개가 없어요.</p>
            )}
          </section>
          <section ref={sectionRef('menu')}>
            <h2>
              추천 메뉴
              {place.averagePrice && <small>{place.averagePrice}</small>}
            </h2>
            {menus.length ? (
              <>
                <div className="dishes">
                  {featured.map((name, index) => (
                    <div key={`${name}-${index}`}>
                      <div className="ph">
                        {place.images?.[index] ? (
                          <img src={place.images[index]} alt="" referrerPolicy="no-referrer" />
                        ) : (
                          <Icon name="photo" />
                        )}
                      </div>
                      <p>{name}</p>
                    </div>
                  ))}
                </div>
                {restMenus.length > 0 && (
                  <ul className="menu">
                    {restMenus.map((name, index) => (
                      <li key={`${name}-${index}`}><span>{name}</span></li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <p className="empty">등록된 메뉴가 없어요.</p>
            )}
          </section>
          <section ref={sectionRef('reviews')}>
            <h2>
              리뷰 <small>{reviewCount.toLocaleString()}개</small>
            </h2>
            <p className="review-note">
              {place.visitorReviewScore ? `방문자 평점 ${place.visitorReviewScore.toFixed(1)}` : '방문자 평점 정보가 없어요.'}
              {blogCount > 0 && ` · 블로그 ${blogCount.toLocaleString()}`}
            </p>
            <div className="rate" role="group" aria-label="내 별점">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  className={n <= rating ? 'on' : undefined}
                  aria-label={`${n}점`}
                  aria-pressed={n === rating}
                  onClick={() => setRating(n)}
                >
                  ★
                </button>
              ))}
            </div>
          </section>
          <section ref={sectionRef('info')} className="info">
            <h2>오시는 길</h2>
            <div className="way">
              <Icon name="pin" />
            </div>
            <ul className="tips">
              <li>
                <Icon name="pin" />
                <span>
                  {place.address}
                  {walk !== null && ` · 캠퍼스에서 도보 ${walk}분`}
                </span>
              </li>
              <li>
                <Icon name="clock" />
                {hoursText(place)}
                {place.lastOrderTime && place.openTime && ` · 라스트오더 ${place.lastOrderTime}`}
              </li>
              <li>
                <Icon name="phone" />
                {place.phone ? <a href={`tel:${place.phone}`}>{place.phone}</a> : '전화번호 없음'}
              </li>
            </ul>
          </section>
          <div className="spacer" />
        </div>
      </div>

      <div className="cta">
        <button type="button" aria-label="저장" aria-pressed={saved} onClick={() => setSaved((value) => !value)}>
          <Icon name="bookmark" />
        </button>
        <button type="button" aria-label="전화" disabled={!place.phone} onClick={call}>
          <Icon name="phone" />
        </button>
        <button
          type="button"
          className="primary"
          disabled={place.x === undefined || place.y === undefined}
          onClick={navigate}
        >
          <Icon name="navigate" />
          길찾기
        </button>
      </div>
    </main>
  )
}

export default StoreDetail
