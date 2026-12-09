import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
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

// CSS 변수(--v, --c)를 인라인 style로 넘길 때 사용
const cssVars = (vars: Record<`--${string}`, string>) => vars as CSSProperties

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

// 아래는 시안의 임시 데이터
const STORE_NAME = '밀플랜비 순천향대점'

const TABS = [
  { id: 'home', label: '홈' },
  { id: 'menu', label: '메뉴' },
  { id: 'reviews', label: '리뷰' },
  { id: 'info', label: '정보' },
] as const
type TabId = (typeof TABS)[number]['id']

// [시각, 혼잡도(%)]
const BUSY = [
  [11, 30],
  [12, 70],
  [13, 55],
  [15, 15],
  [17, 35],
  [18, 60],
  [19, 45],
  [20, 20],
] as const
const NOW_HOUR = 18

const DISHES = [
  { name: '메뉴 1', price: '0,000원', likes: 24 },
  { name: '메뉴 2', price: '0,000원', likes: 17 },
  { name: '메뉴 3', price: '0,000원', likes: 9 },
  { name: '메뉴 4', price: '0,000원', likes: 5 },
]

const SCENES = [
  { label: '혼밥', value: 48, color: 'var(--blue)' },
  { label: '친구', value: 32, color: 'var(--green)' },
  { label: '팀플·모임', value: 20, color: 'var(--star)' },
]

const REVIEWS = [
  { author: '작성자 1', stars: '★★★★★', width: '70%' },
  { author: '작성자 2', stars: '★★★★☆', width: '45%' },
  { author: '작성자 3', stars: '★★★★★', width: '60%' },
]

function StoreDetail() {
  const screenRef = useRef<HTMLElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const topbarRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const snapRef = useRef<Snap>('half')
  const sections = useRef<Record<TabId, HTMLElement | null>>({
    home: null,
    menu: null,
    reviews: null,
    info: null,
  })

  const [tab, setTab] = useState<TabId>('home')
  const [couponTaken, setCouponTaken] = useState(false)
  const [saved, setSaved] = useState(false)
  const [rating, setRating] = useState(0)

  const snapTo = useCallback((snap: Snap) => {
    const screen = screenRef.current
    const sheet = sheetRef.current
    const body = bodyRef.current
    if (!screen || !sheet || !body) return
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
      if (isWide()) return
      // full 상태에서는 상단 바를 잡았을 때만 끌어내린다
      if (snapRef.current === 'full' && !topbarRef.current?.contains(e.target as Node)) return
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
    snapTo(snapRef.current)

    return () => {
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
    if (!isWide()) snapTo('full')
    requestAnimationFrame(() => {
      sections.current[id]?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    })
  }

  // 스크롤 위치에 맞춰 탭 선택 표시
  const onBodyScroll = () => {
    const body = bodyRef.current
    if (!body) return
    const line = body.getBoundingClientRect().top + 60
    let current: TabId = 'home'
    for (const { id } of TABS) {
      const top = sections.current[id]?.getBoundingClientRect().top
      if (top !== undefined && top <= line) current = id
    }
    if (body.scrollTop + body.clientHeight >= body.scrollHeight - 2) current = 'info'
    setTab(current)
  }

  return (
    <main className="store-detail" ref={screenRef}>
      <div className="pin" aria-hidden="true" />
      <div className="search">
        <Icon name="search" />
        <span>{STORE_NAME}</span>
        <button className="icon-btn" aria-label="검색어 지우기">
          <Icon name="close" />
        </button>
      </div>

      <div className="sheet" ref={sheetRef}>
        <button
          className="grab"
          aria-label="시트 펼치기"
          onClick={() => snapTo(snapRef.current === 'peek' ? 'half' : 'full')}
        >
          <i />
        </button>
        <div className="topbar" ref={topbarRef}>
          <button className="icon-btn" aria-label="지도로 돌아가기" onClick={() => snapTo('half')}>
            <Icon name="back" />
          </button>
          <b>{STORE_NAME}</b>
        </div>

        <div className="body" ref={bodyRef} onScroll={onBodyScroll}>
          <div className="head">
            <div>
              <h1>{STORE_NAME}</h1>
              <p className="meta">음식점 · 순천향대 후문</p>
            </div>
            <button
              className="icon-btn close-half"
              aria-label="시트 내리기"
              onClick={() => snapTo('peek')}
            >
              <Icon name="close" />
            </button>
          </div>
          <dl className="stats">
            <div>
              <dt>영업</dt>
              <dd className="open">영업 중</dd>
            </div>
            <div>
              <dt>평점 (12)</dt>
              <dd className="star">★ 4.5</dd>
            </div>
            <div>
              <dt>도보</dt>
              <dd>5분</dd>
            </div>
            <div>
              <dt>1인</dt>
              <dd>~1만원</dd>
            </div>
          </dl>
          <div className="photos">
            {[1, 2, 3, 4].map((n) => (
              <div className="ph" key={n}>
                <Icon name="photo" />
              </div>
            ))}
            <div className="ph more">+24</div>
          </div>

          <nav className="tabs">
            {TABS.map(({ id, label }) => (
              <button key={id} aria-selected={tab === id} onClick={() => goTab(id)}>
                {label}
              </button>
            ))}
          </nav>

          <section ref={sectionRef('home')}>
            <div className="coupon">
              <div>
                학생 혜택<span>학생증 제시 시 음료 증정</span>
              </div>
              <button disabled={couponTaken} onClick={() => setCouponTaken(true)}>
                {couponTaken ? '받음' : '받기'}
              </button>
            </div>
          </section>
          <section>
            <h2>방문 전 체크</h2>
            <ul className="tips">
              <li>
                <Icon name="clock" />
                12시대에는 대기가 생겨요
              </li>
              <li>
                <Icon name="person" />
                혼자 먹기 좋은 자리가 있어요
              </li>
              <li>
                <Icon name="bag" />
                포장할 수 있어요
              </li>
            </ul>
          </section>
          <section>
            <h2>
              시간대별 혼잡도 <small>오늘</small>
            </h2>
            <div className="busy">
              {BUSY.map(([hour, level]) => (
                <div key={hour} className={hour === NOW_HOUR ? 'now' : undefined}>
                  <i style={cssVars({ '--v': `${level}%` })} />
                  {hour}
                </div>
              ))}
            </div>
          </section>
          <section ref={sectionRef('menu')}>
            <h2>추천 메뉴</h2>
            <div className="dishes">
              {DISHES.map(({ name, price, likes }) => (
                <div key={name}>
                  <div className="ph">
                    <Icon name="photo" />
                  </div>
                  <p>{name}</p>
                  <small>
                    {price} · 추천 {likes}
                  </small>
                </div>
              ))}
            </div>
            <ul className="menu">
              <li>
                <span>메뉴 5</span>
                <b>0,000원</b>
              </li>
              <li>
                <span>메뉴 6</span>
                <b>0,000원</b>
              </li>
              <li>
                <span>메뉴 7</span>
                <b>0,000원</b>
              </li>
            </ul>
          </section>
          <section>
            <h2>이럴 때 방문해요</h2>
            <div className="scene">
              {SCENES.map(({ label, value, color }) => (
                <i key={label} style={cssVars({ '--v': `${value}%`, '--c': color })} />
              ))}
            </div>
            <div className="legend">
              {SCENES.map(({ label, value, color }) => (
                <span key={label} style={cssVars({ '--c': color })}>
                  {label} {value}%
                </span>
              ))}
            </div>
            <div className="gauge">
              <span>조용함</span>
              <i style={cssVars({ '--v': '62%' })} />
              <span>활기참</span>
            </div>
            <div className="gauge">
              <span>가볍게</span>
              <i style={cssVars({ '--v': '70%' })} />
              <span>든든하게</span>
            </div>
          </section>
          <section ref={sectionRef('reviews')}>
            <h2>
              리뷰 <small>12개</small>
            </h2>
            <div className="rate">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  className={n <= rating ? 'on' : undefined}
                  aria-label={`${n}점`}
                  onClick={() => setRating(n)}
                >
                  ★
                </button>
              ))}
            </div>
            {REVIEWS.map(({ author, stars, width }) => (
              <div className="review" key={author}>
                <div className="who">
                  <b />
                  {author}
                  <em>{stars}</em>
                </div>
                <span className="line" />
                <span className="line" style={{ width }} />
              </div>
            ))}
          </section>
          <section ref={sectionRef('info')} className="info">
            <h2>오시는 길</h2>
            <div className="way">
              <Icon name="pin" />
            </div>
            <ul className="tips">
              <li>
                <Icon name="pin" />
                순천향대 후문에서 도보 5분
              </li>
              <li>
                <Icon name="clock" />
                매일 10:00 – 21:00
              </li>
              <li>
                <Icon name="phone" />
                000-0000-0000
              </li>
            </ul>
          </section>
          <div className="spacer" />
        </div>
      </div>

      <div className="cta">
        <button aria-label="저장" aria-pressed={saved} onClick={() => setSaved((v) => !v)}>
          <Icon name="bookmark" />
        </button>
        <button aria-label="전화">
          <Icon name="phone" />
        </button>
        <button className="primary">
          <Icon name="navigate" />
          길찾기
        </button>
      </div>
    </main>
  )
}

export default StoreDetail
