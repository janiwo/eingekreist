import { describe, expect, it } from 'vitest'
import { markerZooms } from './placeMarker'
import { zoomForRadius } from './view'

describe('markerZooms', () => {
  it('shows the pin until a landmark is 16 px wide and hides it at 28 px', () => {
    const zooms = markerZooms(1, 48.86)!
    expect(zooms.fadeFrom).toBeCloseTo(zoomForRadius(1, 8, 48.86), 6)
    expect(zooms.hideAt).toBeCloseTo(zoomForRadius(1, 14, 48.86), 6)
    expect(zooms.fadeFrom).toBeLessThan(zooms.hideAt)
    // Still there at the reveal's closest view of a place, zoom 7.
    expect(zooms.fadeFrom).toBeGreaterThan(7)
  })

  it('has no pin for places that are never that small', () => {
    expect(markerZooms(2000, -25)).toBeNull()
  })

  it('stays within the zooms a layer can be limited to', () => {
    expect(markerZooms(0.00001, 0)!.hideAt).toBe(24)
  })
})
