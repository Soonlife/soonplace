import type { Map as MapInstance, StyleSpecification } from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'

import { toDarkMapStyle, toLightMapStyle } from '../map-style'
import type { ColorScheme } from '../constants/theme'
import type { Place } from '../places'
import buildings from '../assets/map/buildings.geojson?url'
import roads from '../assets/map/roads.geojson?url'
import campusStyle from '../assets/map/style.json'
import 'maplibre-gl/dist/maplibre-gl.css'

const remoteStyle = 'https://tiles.openfreemap.org/styles/liberty'
const osmAttribution = '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>'

const localStyle = {
  ...campusStyle,
  sources: {
    road: { type: 'geojson', data: roads, attribution: osmAttribution },
    building: { type: 'geojson', data: buildings },
  },
} as StyleSpecification

function styleFor(style: StyleSpecification, scheme: ColorScheme) {
  return (scheme === 'dark' ? toDarkMapStyle(style) : toLightMapStyle(style)) as StyleSpecification
}

export function CampusMap({ scheme, places }: { scheme: ColorScheme; places: Place[] }) {
  const host = useRef<HTMLDivElement>(null)
  const [mapState, setMapState] = useState<{ map: MapInstance; library: typeof import('maplibre-gl') }>()
  const map = mapState?.map
  const [baseStyle, setBaseStyle] = useState(localStyle)
  const [failed, setFailed] = useState(false)
  const latestScheme = useRef(scheme)

  useEffect(() => {
    latestScheme.current = scheme
  }, [scheme])

  useEffect(() => {
    const container = host.current
    if (!container) return
    const request = new AbortController()
    let instance: MapInstance | undefined

    void import('maplibre-gl').then((library) => {
      if (request.signal.aborted) return
      instance = new library.Map({
        container,
        center: [126.9327, 36.77045],
        zoom: 16.25,
        maxPitch: 0,
        dragRotate: false,
        style: styleFor(localStyle, latestScheme.current),
        attributionControl: { compact: false },
        locale: { 'Map.Title': '순천향대학교 주변 지도', 'Popup.Close': '닫기' },
      })
      setMapState({ map: instance, library })
    }).catch(() => {
      if (request.signal.aborted) return
      container.replaceChildren()
      setFailed(true)
    })

    void fetch(remoteStyle, { signal: request.signal })
      .then((response) => {
        if (!response.ok) throw new Error('지도 스타일 응답 오류')
        return response.json() as Promise<StyleSpecification>
      })
      .then((style) => {
        if (!request.signal.aborted) setBaseStyle(style)
      })
      .catch(() => {
        // 캠퍼스 도로와 건물 지도를 유지한다.
      })

    return () => {
      request.abort()
      instance?.remove()
    }
  }, [])

  useEffect(() => {
    if (!map) return
    const container = map.getContainer()
    container.dataset.mapState = 'loading'
    const onReady = () => {
      container.dataset.mapState = baseStyle === localStyle ? 'campus' : 'live'
    }
    const onError = () => {
      if (baseStyle !== localStyle) setBaseStyle(localStyle)
    }
    map.once('idle', onReady)
    map.on('error', onError)
    map.setStyle(styleFor(baseStyle, scheme))
    return () => {
      map.off('idle', onReady)
      map.off('error', onError)
    }
  }, [map, baseStyle, scheme])

  useEffect(() => {
    if (!mapState) return
    const { map, library: { Marker, Popup } } = mapState
    const markers = places.map((place) => {
      const pin = document.createElement('button')
      pin.type = 'button'
      pin.className = 'map-pin'
      pin.setAttribute('aria-label', place.name)
      const popup = new Popup({ anchor: 'top', offset: 18 }).setText(place.name)
      return new Marker({ element: pin })
        .setLngLat(place.coordinates)
        .setPopup(popup)
        .addTo(map)
    })
    return () => markers.forEach((marker) => marker.remove())
  }, [mapState, places])

  return (
    <>
      <div className="map-canvas" ref={host} />
      {failed && <p className="map-message" role="status">이 브라우저에서 지도를 표시할 수 없어요.</p>}
    </>
  )
}
