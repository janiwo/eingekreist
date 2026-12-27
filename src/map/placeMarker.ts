import type { LngLat } from '../game/types'
import type { Map as MapLibreMap } from './maplibre'
import { zoomForRadius } from './view'

const IMAGE_ID = 'place-marker-pin'
/** The pin's size in CSS px; its needle tip is the bottom centre. */
const PIN_WIDTH = 40
const PIN_HEIGHT = 48
/** The pin is fully visible while the place is narrower than this on screen … */
const SHOW_BELOW_PX = 16
/** … and gone once the place is this wide: then its outline shows it. */
const HIDE_FROM_PX = 28
/** The highest zoom a layer can be limited to. */
const MAX_LAYER_ZOOM = 24

/** Draws the 📍-style pin: a red ball head with a highlight on a grey needle. */
function drawPin(pixelRatio: number): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = PIN_WIDTH * pixelRatio
  canvas.height = PIN_HEIGHT * pixelRatio
  const g = canvas.getContext('2d')!
  g.scale(pixelRatio, pixelRatio)
  const dark = '#0b1020'
  // Needle, with a dark edge so it reads on land and sea. It ends flush with the bottom edge,
  // the anchor, so its tip sits exactly on the place's centre.
  g.beginPath()
  g.moveTo(20, PIN_HEIGHT)
  g.lineTo(20, 24)
  g.strokeStyle = dark
  g.lineWidth = 4.5
  g.stroke()
  g.strokeStyle = '#c9ced8'
  g.lineWidth = 2
  g.stroke()
  // Head
  g.beginPath()
  g.arc(20, 15, 12, 0, 2 * Math.PI)
  g.fillStyle = dark
  g.fill()
  const shade = g.createRadialGradient(16, 11, 2, 20, 15, 11)
  shade.addColorStop(0, '#ff8a80')
  shade.addColorStop(1, '#d32f2f')
  g.beginPath()
  g.arc(20, 15, 10.5, 0, 2 * Math.PI)
  g.fillStyle = shade
  g.fill()
  g.beginPath()
  g.ellipse(16, 10.5, 3.2, 2.2, -0.6, 0, 2 * Math.PI)
  g.fillStyle = 'rgba(255, 255, 255, 0.75)'
  g.fill()
  return g.getImageData(0, 0, canvas.width, canvas.height)
}

/**
 * The zooms between which the pin fades out, for a place reaching `radiusKm` from its centre:
 * fully visible below `fadeFrom`, gone at `hideAt`. `null` when the place is never that small.
 */
export function markerZooms(radiusKm: number, lat: number): { fadeFrom: number; hideAt: number } | null {
  const fadeFrom = zoomForRadius(radiusKm, SHOW_BELOW_PX / 2, lat)
  const hideAt = Math.min(MAX_LAYER_ZOOM, zoomForRadius(radiusKm, HIDE_FROM_PX / 2, lat))
  return hideAt > 0 ? { fadeFrom, hideAt } : null
}

/**
 * A 📍 pin whose needle tip sits on `center`, for places too small to see at the current zoom.
 * It fades out as the place grows on screen. Adds nothing for places that are never that small.
 */
export function addPlaceMarker(map: MapLibreMap, id: string, center: LngLat, radiusKm: number) {
  const zooms = markerZooms(radiusKm, center[1])
  if (!zooms) return { remove() {} }
  if (!map.hasImage(IMAGE_ID)) {
    const pixelRatio = Math.min(3, Math.ceil(window.devicePixelRatio || 1))
    map.addImage(IMAGE_ID, drawPin(pixelRatio), { pixelRatio })
  }
  map.addSource(id, {
    type: 'geojson',
    data: { type: 'Point', coordinates: center },
  })
  map.addLayer({
    id,
    type: 'symbol',
    source: id,
    maxzoom: zooms.hideAt,
    layout: {
      'icon-image': IMAGE_ID,
      'icon-anchor': 'bottom',
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
    paint: {
      'icon-opacity': ['interpolate', ['linear'], ['zoom'], zooms.fadeFrom, 1, zooms.hideAt, 0],
    },
  })
  return {
    remove() {
      // The map may already be gone if the globe unmounted first.
      if (!map.style) return
      map.removeLayer(id)
      map.removeSource(id)
    },
  }
}
