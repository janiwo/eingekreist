import type { Circle, Place } from '../game/types'
import { placeBounds, placeCenter } from '../geo/placeView'
import type { Map as MapLibreMap } from './maplibre'
import { circleCamera, freeSide, revealZoom, type Padding } from './view'

/** How far the camera zooms in on small places (cities, landmarks). */
const PLACE_MAX_ZOOM = 7

/**
 * From this zoom on, MapLibre's globe renders as flat Mercator (it blends in from zoom 11).
 * Fitting and flying from there use Mercator's camera math, which misses the globe's view
 * of a place: a different zoom, and the centre tens of degrees east or west.
 */
export const GLOBE_MERCATOR_ZOOM = 12
/** Just below GLOBE_MERCATOR_ZOOM, where the globe still renders (barely) as a globe. */
const GLOBE_RENDERING_ZOOM = GLOBE_MERCATOR_ZOOM - 0.01

/**
 * The reveal's view of the place: centered on it in the free area, zoomed out from the
 * place's own fit (at most PLACE_MAX_ZOOM) until the players' circles fit, within the limits
 * of `revealZoom`. Like every camera move, it interrupts a running flight. The view is the
 * same wherever the camera starts, zoomed in on a player's circle included.
 */
export function flyToPlace(map: MapLibreMap, place: Place, circles: Circle[], padding: Padding, duration: number) {
  if (map.getZoom() >= GLOBE_MERCATOR_ZOOM) {
    // Back to globe rendering first, so the fit uses the globe's math. The projection only
    // switches when the map renders, hence the synchronous redraw.
    map.jumpTo({ zoom: GLOBE_RENDERING_ZOOM })
    map.redraw()
  }
  const fit = map.cameraForBounds(placeBounds(place.geometry), { padding, maxZoom: PLACE_MAX_ZOOM, bearing: 0 })
  const placeZoom = fit?.zoom ?? PLACE_MAX_ZOOM
  const center = placeCenter(place.geometry)
  const { clientWidth, clientHeight } = map.getContainer()
  map.flyTo({
    center,
    zoom: revealZoom(placeZoom, center, circles, freeSide(padding, clientWidth, clientHeight)),
    bearing: 0,
    pitch: 0,
    // Unlike `padding`, the offset does not stay on the map after the flight.
    offset: [(padding.left - padding.right) / 2, (padding.top - padding.bottom) / 2],
    duration,
  })
}

/** Flies to a player's circle, as large as fits into the free area (see `circleCamera`). */
export function flyToCircle(map: MapLibreMap, { center, radiusKm }: Circle, padding: Padding, duration: number) {
  const { clientWidth, clientHeight } = map.getContainer()
  map.flyTo({ ...circleCamera(center, radiusKm, padding, clientWidth, clientHeight), duration })
}
