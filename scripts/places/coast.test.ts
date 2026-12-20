import { booleanPointInPolygon } from '@turf/boolean-point-in-polygon'
import type { Position } from 'geojson'
import { describe, expect, it } from 'vitest'
import { fitToCoast } from './coast.ts'
import { toGeometry, type Polys } from './geometry.ts'

// At the equator 0.01° ≈ 1.1 km.
const rect = (w: number, s: number, e: number, n: number): Position[] => [[w, s], [e, s], [e, n], [w, n], [w, s]]
const has = (polys: Polys, at: Position) => polys.length > 0 && booleanPointInPolygon(at, toGeometry(polys))

// The globe draws land from y = -0.1 up to its coast at y = 0.1, sea to the north. OSM's coast
// runs 2.2 km further south, at y = 0.08: the strip between is land OSM calls sea. The place
// (x 0.05–0.1) and its neighbours to the west and east stop at OSM's coast.
const land: Polys = [[rect(0, -0.1, 0.2, 0.1)]]
const osm: Polys = [[rect(0, -0.1, 0.2, 0.08)]]
const place: Polys = [[rect(0.05, -0.1, 0.1, 0.08)]]
const fit = (over: Partial<Parameters<typeof fitToCoast>[0]> = {}) => fitToCoast({ raw: place, outline: place, land, osmLand: osm, ...over })

describe('fitToCoast', () => {
  const fitted = fit()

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
    // A place alone on its coast, no other land: the strip is claimed for 5 km to each side.
    const alone = fit({ land: [[rect(0, -0.1, 0.2, 0.1)]], osmLand: place })
    expect(has(alone, [0.1 + 0.03, 0.09])).toBe(true) // 3.3 km east
    expect(has(alone, [0.1 + 0.08, 0.09])).toBe(false) // 8.9 km east
  })

  it('reaches nothing across water', () => {
    // An islet 1.1 km off the drawn coast, owned by nobody
    const islet: Position[] = rect(0.07, 0.11, 0.08, 0.12)
    expect(has(fit({ land: [...land, [islet]] }), [0.075, 0.115])).toBe(false)
  })

  it('keeps an enclave a hole', () => {
    const withHole: Polys = [[rect(0.05, -0.1, 0.1, 0.08), rect(0.065, 0.02, 0.085, 0.04)]]
    const fitted = fit({ raw: withHole, outline: withHole })
    expect(has(fitted, [0.075, 0.03])).toBe(false)
    expect(has(fitted, [0.075, 0.095])).toBe(true)
  })

  it('keeps a hole in the boundary a hole where OSM has no land (unincorporated, Marina del Rey)', () => {
    // The hole is drawn land, but missing from OSM's land too: only the boundary's hole says whose.
    const withHole: Polys = [[rect(0.05, -0.1, 0.1, 0.08), rect(0.065, 0.02, 0.085, 0.04)]]
    const osmWithHole: Polys = [[rect(0, -0.1, 0.2, 0.08), rect(0.065, 0.02, 0.085, 0.04)]]
    expect(has(fit({ raw: withHole, outline: withHole, osmLand: osmWithHole }), [0.075, 0.03])).toBe(false)
  })

  it('keeps its own coast that simplifying cut off (Lisbon)', () => {
    // The boundary reaches the drawn coast; the simplified outline stops 1.1 km short of it.
    const own: Polys = [[rect(0.05, -0.1, 0.1, 0.1)]]
    const short: Polys = [[rect(0.05, -0.1, 0.1, 0.09)]]
    expect(has(fit({ raw: own, outline: short }), [0.075, 0.095])).toBe(true)
  })

  it('leaves out its own land along a land border that simplifying cut off', () => {
    // Simplifying left the eastern border 1.1 km short between y = -0.08 and -0.02, inland.
    const notched: Polys = [[[[0.05, -0.1], [0.1, -0.1], [0.1, -0.08], [0.09, -0.08], [0.09, -0.02], [0.1, -0.02], [0.1, 0.08], [0.05, 0.08], [0.05, -0.1]]]]
    expect(has(fit({ outline: notched }), [0.095, -0.05])).toBe(false)
  })

  it("leaves a neighbour its narrow corridor inland (Houston's neighbours)", () => {
    // The place wraps around a 330 m wide corridor of its eastern neighbour, which reaches up
    // from the south and stops 2.2 km short of OSM's coast.
    const around: Polys = [[[[0.05, -0.1], [0.1, -0.1], [0.1, 0.04], [0.103, 0.04], [0.103, -0.1], [0.15, -0.1], [0.15, 0.08], [0.05, 0.08], [0.05, -0.1]]]]
    const deeper: Polys = [[rect(0, -0.2, 0.2, 0.1)]]
    const osmDeeper: Polys = [[rect(0, -0.2, 0.2, 0.08)]]
    expect(has(fit({ raw: around, outline: around, land: deeper, osmLand: osmDeeper }), [0.1015, 0])).toBe(false)
  })

  it('keeps its own islet that simplifying dropped (Ilha de Luanda)', () => {
    // The boundary includes an islet 1.1 km off the coast; the simplified outline doesn't.
    const islet: Position[] = rect(0.07, 0.11, 0.08, 0.12)
    const own: Polys = [[rect(0.05, -0.1, 0.1, 0.08)], [islet]]
    expect(has(fit({ raw: own, land: [...land, [islet]] }), [0.075, 0.115])).toBe(true)
  })
})
