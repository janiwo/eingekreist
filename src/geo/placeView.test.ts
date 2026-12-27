import type { MultiPolygon, Polygon } from 'geojson'
import { describe, expect, it } from 'vitest'
import { circlePolygon } from './circle'
import { placeBounds, placeCenter, placeOutline, placeRadiusKm } from './placeView'
import { distanceKm } from './sphere'

const square: Polygon = {
  type: 'Polygon',
  coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]],
}

// An area cut at the antimeridian into an eastern and a western part
const acrossSeam: MultiPolygon = {
  type: 'MultiPolygon',
  coordinates: [
    [[[170, 60], [180, 60], [180, 70], [170, 70], [170, 60]]],
    [[[-180, 60], [-170, 60], [-170, 70], [-180, 70], [-180, 60]]],
  ],
}

describe('placeOutline', () => {
  it('keeps an ordinary ring whole', () => {
    expect(placeOutline(square).coordinates).toEqual(square.coordinates)
  })

  it('leaves out the edges along the antimeridian', () => {
    expect(placeOutline(acrossSeam).coordinates).toEqual([
      [[170, 60], [180, 60]],
      [[180, 70], [170, 70], [170, 60]],
      [[-180, 60], [-170, 60], [-170, 70], [-180, 70]],
    ])
  })
})

describe('placeBounds', () => {
  it('is the plain bounding box for ordinary places', () => {
    expect(placeBounds(square)).toEqual([0, 0, 1, 1])
  })

  it('runs across the antimeridian when that is narrower', () => {
    expect(placeBounds(acrossSeam)).toEqual([170, 60, 190, 70])
  })
})

describe('placeCenter', () => {
  it('is the middle of the bounding box', () => {
    expect(placeCenter(square)).toEqual([0.5, 0.5])
  })

  it('lies on the antimeridian for an area across it', () => {
    expect(placeCenter(acrossSeam)).toEqual([-180, 65])
  })

  it('is the point of a landmark, the centre of its buffer circle', () => {
    const landmark = circlePolygon({ center: [2.2945, 48.8584], radiusKm: 1 })
    expect(distanceKm(placeCenter(landmark), [2.2945, 48.8584])).toBeLessThan(0.01)
  })
})

describe('placeRadiusKm', () => {
  it('reaches the farthest vertex', () => {
    expect(placeRadiusKm(square, [0, 0])).toBeCloseTo(distanceKm([0, 0], [1, 1]), 6)
  })

  it('is the buffer radius of a landmark', () => {
    const landmark = circlePolygon({ center: [78.0421, 27.1751], radiusKm: 1 })
    expect(placeRadiusKm(landmark, placeCenter(landmark))).toBeCloseTo(1, 2)
  })
})
