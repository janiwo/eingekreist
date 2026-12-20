import { booleanPointInPolygon } from '@turf/boolean-point-in-polygon'
import type { Position } from 'geojson'
import { describe, expect, it } from 'vitest'
import { fitToCoast } from './coast.ts'
import { toGeometry, type Polys } from './geometry.ts'

// At the equator 0.01° ≈ 1.1 km.
const rect = (w: number, s: number, e: number, n: number): Position[] => [[w, s], [e, s], [e, n], [w, n], [w, s]]
const has = (polys: Polys, at: Position) => polys.length > 0 && booleanPointInPolygon(at, toGeometry(polys))

// Land from y = 0 up to the drawn coast at y = 0.1, sea to the north. The place and its
// neighbours stop at OSM's coast, 2.2 km short of the drawn one.
const land: Polys = [[rect(0, 0, 0.2, 0.1)]]
const place: Polys = [[rect(0.05, 0, 0.1, 0.08)]]
const west: Polys = [[rect(0, 0, 0.05, 0.08)]]
const east: Polys = [[rect(0.1, 0, 0.2, 0.08)]]

describe('fitToCoast', () => {
  const fitted = fitToCoast({ raw: place, outline: place, land, neighbours: [...west, ...east] })

  it('gives the place the strip OSM calls sea in front of it', () => {
    expect(has(fitted, [0.075, 0.095])).toBe(true)
    expect(has(fitted, [0.075, 0.085])).toBe(true)
  })

  it('leaves a neighbour its land', () => {
    expect(has(fitted, [0.15, 0.04])).toBe(false)
  })

  it('leaves the strip in front of a neighbour to the neighbour', () => {
    expect(has(fitted, [0.03, 0.095])).toBe(false)
    expect(has(fitted, [0.13, 0.095])).toBe(false)
  })

  it('claims nothing further than the reach', () => {
    // A place alone on a long coast: the strip in front of it is claimed for 5 km to each side.
    const alone = fitToCoast({ raw: place, outline: place, land, neighbours: [] })
    expect(has(alone, [0.1 + 0.03, 0.09])).toBe(true) // 3.3 km east
    expect(has(alone, [0.1 + 0.08, 0.09])).toBe(false) // 8.9 km east
  })

  it('reaches nothing across water', () => {
    // An islet 1.1 km off the drawn coast, owned by nobody
    const islet: Position[] = rect(0.07, 0.11, 0.08, 0.12)
    const fit = fitToCoast({ raw: place, outline: place, land: [...land, [islet]], neighbours: [...west, ...east] })
    expect(has(fit, [0.075, 0.115])).toBe(false)
  })

  it('keeps an enclave a hole', () => {
    const withHole: Polys = [[rect(0.05, 0, 0.1, 0.08), rect(0.065, 0.02, 0.085, 0.04)]]
    const enclave: Polys = [[rect(0.065, 0.02, 0.085, 0.04)]]
    const fit = fitToCoast({ raw: withHole, outline: withHole, land, neighbours: [...west, ...east, ...enclave] })
    expect(has(fit, [0.075, 0.03])).toBe(false)
    expect(has(fit, [0.075, 0.095])).toBe(true)
  })

  it('keeps the place its own area where a neighbour overlaps it', () => {
    const overlapping: Polys = [[rect(0.08, 0, 0.2, 0.08)]]
    const fit = fitToCoast({ raw: place, outline: place, land, neighbours: [...west, ...overlapping] })
    expect(has(fit, [0.09, 0.04])).toBe(true)
  })
})
