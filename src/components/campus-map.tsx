import type { Map as MapInstance, StyleSpecification } from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'

import { localStyle, styleFor } from './campus-map-style'
import type { ColorScheme } from '../constants/theme'
import 'maplibre-gl/dist/maplibre-gl.css'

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

export function CampusMap({
  scheme,
  status,
  onStatusChange,
}: {
  scheme: ColorScheme
  status: MapStatus
  onStatusChange: (status: MapStatus) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const currentMap = useRef<{ instance: MapInstance; style: StyleSpecification } | null>(null)
  const latestScheme = useRef(scheme)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    latestScheme.current = scheme
    const current = currentMap.current
    if (current) current.instance.setStyle(styleFor(current.style, scheme))
  }, [scheme])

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

    container.dataset.mapState = 'loading'
    void Promise.all([import('maplibre-gl'), loadStyle(request.signal)]).then(([library, style]) => {
      if (request.signal.aborted) return
      const map = new library.Map({
        container,
        center: [126.9329, 36.7701],
        zoom: 16.3,
        pitch: 35,
        maxPitch: 60,
        style: styleFor(style, latestScheme.current),
        canvasContextAttributes: { antialias: true },
        attributionControl: { compact: true },
        locale: { 'Map.Title': '순천향대학교 주변 지도', 'AttributionControl.ToggleAttribution': '지도 출처' },
      })
      instance = map
      const current = { instance: map, style }
      currentMap.current = current

      const recover = () => {
        if (settled) return
        window.clearTimeout(timer)
        if (current.style === localStyle) {
          container.dataset.mapState = 'error'
          finish('error')
          return
        }
        current.style = localStyle
        timer = window.setTimeout(recover, 5000)
        map.setStyle(styleFor(localStyle, latestScheme.current))
      }

      timer = window.setTimeout(recover, 7000)
      map.on('error', recover)
      map.once('idle', () => {
        if (settled) return
        container.dataset.mapState = current.style === localStyle ? 'campus' : 'live'
        finish('ready')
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
      instance?.remove()
    }
  }, [attempt, onStatusChange])

  return (
    <>
      <div className="map-canvas" ref={host} />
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
