import { useEffect } from 'react'
import type { Place } from '../game/types'
import { placeCenter, placeRadiusKm } from '../geo/placeView'
import { addCircleLayer, type ColoredCircle } from './circleLayer'
import type { Map as MapLibreMap } from './maplibre'
import { addPlaceMarker } from './placeMarker'
import { flyToPlace } from './revealCamera'
import { addShapeLayer, placeFeatures } from './shapeLayer'
import type { Padding } from './view'

export const PLACE_LAYER_ID = 'reveal-place'
export const CIRCLES_LAYER_ID = 'reveal-circles'
export const MARKER_LAYER_ID = 'reveal-marker'
/** The place's outline: white stands out on land and sea and is no player color. */
const PLACE_COLOR = '#ffffff'
const FLIGHT_MS = 2000

interface RevealLayersProps {
  map: MapLibreMap
  place: Place
  circles: ColoredCircle[]
  /** Screen space the camera should keep free (header, result card); read when the flight starts. */
  padding: () => Padding
  /** Called once the camera has arrived and the map has rendered. */
  onArrived: () => void
}

/**
 * Shows the place's outline, every player's circle and, while the place is too small to see,
 * a pin on it; and flies the globe to the place.
 * All props must stay stable while the round is revealed; a change starts the flight anew.
 */
export function RevealLayers({ map, place, circles, padding, onArrived }: RevealLayersProps) {
  useEffect(() => {
    const placeLayer = addShapeLayer(map, PLACE_LAYER_ID, { fillOpacity: 0.3, lineWidth: 2 })
    const circleLayer = addCircleLayer(map, CIRCLES_LAYER_ID)
    placeLayer.setFeatures(placeFeatures(place.geometry, PLACE_COLOR))
    circleLayer.setCircles(circles)
    const center = placeCenter(place.geometry)
    const marker = addPlaceMarker(map, MARKER_LAYER_ID, center, placeRadiusKm(place.geometry, center))

    map.stop()
    flyToPlace(map, place, circles.map((c) => c.circle), padding(), FLIGHT_MS)
    // `idle` waits for the end of the flight.
    map.once('idle', onArrived)
    return () => {
      map.off('idle', onArrived)
      map.stop()
      marker.remove()
      circleLayer.remove()
      placeLayer.remove()
    }
  }, [map, place, circles, padding, onArrived])

  return null
}
