import type { Map as MapInstance, Marker as MarkerInstance, StyleSpecification } from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'

import { localStyle, styleFor } from './campus-map-style'
import { MapControls } from './map-controls'
import type { ColorScheme } from '../constants/theme'
import type { Place } from '../data/places'
import 'maplibre-gl/dist/maplibre-gl.css'

// 시안 핀(30px, -45°)의 뾰족한 끝이 좌표에 닿도록 중심에서 내린 거리
const pinTipOffset: [number, number] = [0, -Math.round((30 / 2) * Math.SQRT2)]

type PinMarkerCtor = new (options: { element: HTMLElement; anchor: 'center'; offset?: [number, number] }) => MarkerInstance

const remoteStyle = 'https://tiles.openfreemap.org/styles/liberty'

export type MapStatus = 'loading' | 'ready' | 'error'

async function loadStyle(signal: AbortSignal): Promise<StyleSpecification> {
  try {
    const response = await fetch(remoteStyle, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
    })
    if (!response.ok) return localStyle
    return await response.json() as StyleSpecification
  } catch {
    return localStyle
  }
}

const wideQuery = '(min-width: 900px)'

/** 검색·목록 패널과 업체 상세가 가리는 영역을 뺀 카메라 여백. */
function viewPadding(map: MapInstance) {
  const wide = window.matchMedia(wideQuery).matches
  const detail = map.getContainer().closest('.home')?.getAttribute('data-detail') === 'true'
  const height = map.getContainer().clientHeight
  if (wide) {
    return detail
      ? { left: 460, top: 96, right: 48, bottom: 48 }
      : { left: 460, top: 48, right: 48, bottom: 48 }
  }
  if (detail) return { top: 88, bottom: Math.round(height * 0.58), left: 28, right: 28 }
  const top = 132
  const bottom = Math.max(24, Math.min(window.innerHeight * 0.48 + 16, height - top - 80))
  return { top, bottom, left: 32, right: 32 }
}

/** 검색창·칩(위)과 시트에 가리지 않도록 마커 전체가 보이게 맞춘다. */
function fitPlaces(map: MapInstance, places: Place[]) {
  const points = places.filter((place) => place.x !== undefined && place.y !== undefined)
  if (!points.length) return
  map.resize()
  const xs = points.map((place) => place.x!)
  const ys = points.map((place) => place.y!)
  map.fitBounds(
    [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]],
    { padding: viewPadding(map), maxZoom: 16.5, duration: 600 },
  )
}

function focusPlace(map: MapInstance, place: Place) {
  if (place.x === undefined || place.y === undefined) return
  map.resize()
  map.easeTo({
    center: [place.x, place.y],
    zoom: 16.8,
    padding: viewPadding(map),
    duration: 600,
  })
}

function createPin(name: string, selected: boolean) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'place-pin-hit'
  button.dataset.selected = selected ? 'true' : 'false'
  button.setAttribute('aria-label', name)
  const pin = document.createElement('span')
  pin.className = 'place-pin'
  pin.setAttribute('aria-hidden', 'true')
  button.append(pin)
  return button
}

export function CampusMap({
  scheme,
  status,
  onStatusChange,
  places,
  focus,
  onPlaceSelect,
}: {
  scheme: ColorScheme
  status: MapStatus
  onStatusChange: (status: MapStatus) => void
  /** 지도에 마커로 표시할 가게 */
  places: Place[]
  /** 업체 상세로 보고 있는 가게. 마커를 강조하고 화면 가운데로 옮긴다. */
  focus?: Place | null
  onPlaceSelect?: (id: string) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const currentMap = useRef<{ instance: MapInstance; style: StyleSpecification } | null>(null)
  const markerCtor = useRef<PinMarkerCtor | null>(null)
  const placeMarkers = useRef(new Map<string, MarkerInstance>())
  const userMarker = useRef<MarkerInstance | null>(null)
  const latestScheme = useRef(scheme)
  const latestFocus = useRef(focus)
  const latestPlaceList = useRef(places)
  const onSelectRef = useRef(onPlaceSelect)
  const [attempt, setAttempt] = useState(0)
  const [bearing, setBearing] = useState(0)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState(false)

  const syncPins = (map: MapInstance) => {
    const Ctor = markerCtor.current
    if (!Ctor) return
    const list = latestPlaceList.current
    const selectedId = latestFocus.current?.id
    const next = new Set(list.map((place) => place.id))
    for (const [id, marker] of placeMarkers.current) {
      if (next.has(id)) continue
      marker.remove()
      placeMarkers.current.delete(id)
    }
    for (const place of list) {
      if (place.x === undefined || place.y === undefined) continue
      let marker = placeMarkers.current.get(place.id)
      if (!marker) {
        const element = createPin(place.name, place.id === selectedId)
        element.addEventListener('click', () => onSelectRef.current?.(place.id))
        element.style.zIndex = place.id === selectedId ? '2' : '1'
        marker = new Ctor({ element, anchor: 'center', offset: pinTipOffset }).setLngLat([place.x, place.y]).addTo(map)
        placeMarkers.current.set(place.id, marker)
      } else {
        marker.setLngLat([place.x, place.y])
        const element = marker.getElement()
        element.dataset.selected = place.id === selectedId ? 'true' : 'false'
        element.style.zIndex = place.id === selectedId ? '2' : '1'
      }
    }
  }

  useEffect(() => {
    latestFocus.current = focus
    latestPlaceList.current = places
    onSelectRef.current = onPlaceSelect
    const map = currentMap.current?.instance
    if (map) syncPins(map)
  })

  useEffect(() => {
    latestScheme.current = scheme
    const current = currentMap.current
    if (current) current.instance.setStyle(styleFor(current.style, scheme))
  }, [scheme])

  useEffect(() => {
    const map = currentMap.current?.instance
    if (!map || focus || !places.length) return
    fitPlaces(map, places)
  }, [places, focus])

  useEffect(() => {
    const map = currentMap.current?.instance
    if (!map || !focus) return
    focusPlace(map, focus)
  }, [focus])

  useEffect(() => {
    const media = window.matchMedia(wideQuery)
    const onChange = () => {
      const map = currentMap.current?.instance
      if (!map) return
      const padding = viewPadding(map)
      const target = latestFocus.current
      if (target?.x !== undefined && target.y !== undefined) {
        map.easeTo({ center: [target.x, target.y], zoom: map.getZoom(), padding, duration: 300 })
        return
      }
      if (latestPlaceList.current.length) {
        fitPlaces(map, latestPlaceList.current)
        return
      }
      map.easeTo({ padding, duration: 300 })
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const container = host.current
    if (!container) return
    const request = new AbortController()
    let instance: MapInstance | undefined
    let timer: number | undefined
    let settled = false

    function finish(result: 'ready' | 'error') {
      if (settled || request.signal.aborted) return
      settled = true
      window.clearTimeout(timer)
      onStatusChange(result)
    }

    const pins = placeMarkers.current
    container.dataset.mapState = 'loading'
    void Promise.all([import('maplibre-gl'), loadStyle(request.signal)]).then(([library, style]) => {
      if (request.signal.aborted) return
      const styled = styleFor(style, latestScheme.current)
      const map = new library.Map({
        container,
        center: [126.9329, 36.7701],
        zoom: 16.3,
        pitch: 35,
        maxPitch: 60,
        style: styled,
        canvasContextAttributes: { antialias: true },
        attributionControl: false,
        locale: { 'Map.Title': '순천향대학교 주변 지도', 'AttributionControl.ToggleAttribution': '지도 출처' },
      })
      if (window.matchMedia(wideQuery).matches) {
        map.jumpTo({ padding: { left: 460, top: 48, right: 48, bottom: 48 } })
      }
      instance = map
      markerCtor.current = library.Marker
      const current = { instance: map, style }
      currentMap.current = current
      syncPins(map)
      const syncBearing = () => {
        const next = map.getBearing()
        setBearing(Math.abs(next) < 1 ? 0 : next)
      }
      map.on('rotate', syncBearing)

      const giveUp = () => {
        if (settled) return
        if (map.isStyleLoaded()) {
          container.dataset.mapState = current.style === localStyle ? 'campus' : 'live'
          finish('ready')
          return
        }
        window.clearTimeout(timer)
        if (current.style === localStyle) {
          container.dataset.mapState = 'error'
          finish('error')
          return
        }
        current.style = localStyle
        timer = window.setTimeout(giveUp, 12000)
        map.setStyle(styleFor(localStyle, latestScheme.current))
      }

      timer = window.setTimeout(giveUp, 15000)
      map.on('error', giveUp)
      map.once('idle', () => {
        if (settled) return
        container.dataset.mapState = current.style === localStyle ? 'campus' : 'live'
        finish('ready')
        const target = latestFocus.current
        if (target) focusPlace(map, target)
        else if (latestPlaceList.current.length) fitPlaces(map, latestPlaceList.current)
      })
    }).catch(() => {
      if (request.signal.aborted) return
      container.replaceChildren()
      container.dataset.mapState = 'error'
      finish('error')
    })

    return () => {
      request.abort()
      window.clearTimeout(timer)
      currentMap.current = null
      markerCtor.current = null
      pins.clear()
      userMarker.current = null
      instance?.remove()
    }
  }, [attempt, onStatusChange])

  const locate = () => {
    const map = currentMap.current?.instance
    const Ctor = markerCtor.current
    if (!map || !Ctor || !navigator.geolocation) {
      setLocationError(true)
      return
    }
    setLocating(true)
    setLocationError(false)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        const lng = position.coords.longitude
        const lat = position.coords.latitude
        if (!userMarker.current) {
          const dot = document.createElement('div')
          dot.className = 'user-dot'
          userMarker.current = new Ctor({ element: dot, anchor: 'center' }).setLngLat([lng, lat]).addTo(map)
        } else {
          userMarker.current.setLngLat([lng, lat])
        }
        map.resize()
        map.easeTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), 16.5), padding: viewPadding(map), duration: 600 })
      },
      () => {
        setLocating(false)
        setLocationError(true)
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 10_000 },
    )
  }

  return (
    <>
      <div className="map-canvas" ref={host} />
      <MapControls
        bearing={bearing}
        locating={locating}
        onLocate={locate}
        onResetNorth={() => currentMap.current?.instance.resetNorth({ duration: 360 })}
      />
      {locationError && <p className="map-locate-error" role="status">현재 위치를 가져오지 못했어요.</p>}
      {status === 'error' && (
        <div className="map-message" role="status">
          지도를 불러오지 못했어요.
          <button type="button" onClick={() => {
            onStatusChange('loading')
            setAttempt((value) => value + 1)
          }}>다시 시도</button>
        </div>
      )}
    </>
  )
}
