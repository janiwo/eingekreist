/**
 * Geometry steps of the place build: collect polygon parts, drop excluded parts, buffer points
 * and lines, simplify, round and repair. Everything works on plain coordinate arrays.
 */
import { buffer } from '@turf/buffer'
import { lineString, multiLineString } from '@turf/helpers'
import { simplify } from '@turf/simplify'
import type { MultiPolygon, Position } from 'geojson'
import * as polyclip from 'polyclip-ts'
import type { LngLat } from '../../src/game/types.ts'
import { polygonsOf, type Polys } from '../../src/geo/polygons.ts'
import { destination, distanceKm } from '../../src/geo/sphere.ts'
import type { BBox } from './types.ts'

export { polygonsOf, toGeometry, type Polys } from '../../src/geo/polygons.ts'

/** ~500 m in degrees of latitude (spec §4.3). */
export const SIMPLIFY_TOLERANCE_DEG = 0.0045

/** 3 decimals ≈ 110 m, well below the simplification tolerance. */
export const COORD_DECIMALS = 3

/** Longest piece of a line that is buffered in one go; keeps turf's projection accurate. */
const LINE_CHUNK_KM = 150

export function inBBox([lng, lat]: Position, [w, s, e, n]: BBox): boolean {
  return lng >= w && lng <= e && lat >= s && lat <= n
}

/** Drops every polygon whose outer ring lies completely inside one of the boxes. */
export function excludeParts(polys: Polys, boxes: BBox[] = []): Polys {
  return polys.filter((p) => !boxes.some((b) => p[0].every((v) => inBBox(v, b))))
}

/**
 * Geodesic circle around a point, counter-clockwise. Not split at the antimeridian; no landmark
 * is close enough to it for that to matter, and validation rejects edges that wrap around.
 */
export function bufferPoint(at: LngLat, km: number, steps = 48): Polys {
  const ring: Position[] = []
  for (let i = 0; i < steps; i++) ring.push(destination(at, km, 360 - (i * 360) / steps))
  ring.push(ring[0])
  return [[ring]]
}

/** Splits a line into consecutive pieces of at most `maxKm`, sharing their end points. */
export function chunkLine(line: Position[], maxKm: number): Position[][] {
  const chunks: Position[][] = []
  let current: Position[] = [line[0]]
  let km = 0
  for (let i = 1; i < line.length; i++) {
    km += distanceKm(line[i - 1] as LngLat, line[i] as LngLat)
    current.push(line[i])
    if (km >= maxKm && i < line.length - 1) {
      chunks.push(current)
      current = [line[i]]
      km = 0
    }
  }
  if (current.length > 1) chunks.push(current)
  return chunks
}

/** Side of the grid cells whose line chunks are buffered together, in degrees. */
const LINE_TILE_DEG = 1.5

/**
 * Buffers lines by `km` on each side and merges the result into one area. Chunks are grouped
 * by grid cell and each group is buffered as one MultiLineString, so turf merges overlapping
 * buffers itself; a union of thousands of small pieces (the Great Wall's OSM ways) trips
 * polyclip's floating-point precision.
 */
export function bufferLines(lines: Position[][], km: number): Polys {
  const tiles = new Map<string, Position[][]>()
  for (const line of lines) {
    for (const chunk of chunkLine(line, LINE_CHUNK_KM)) {
      const [lng, lat] = chunk[0]
      const tile = `${Math.floor(lng / LINE_TILE_DEG)},${Math.floor(lat / LINE_TILE_DEG)}`
      if (!tiles.has(tile)) tiles.set(tile, [])
      tiles.get(tile)!.push(chunk)
    }
  }
  const pieces: Polys = []
  for (const chunks of tiles.values()) {
    const buffered = buffer(multiLineString(chunks), km, { units: 'kilometers', steps: 6 })
    if (buffered) pieces.push(...polygonsOf(buffered.geometry))
  }
  return union(pieces)
}

/**
 * Longitude scale for a set of points, so a tolerance in degrees means the same distance
 * east-west as north-south (at the points' mean latitude).
 */
function lngScale(points: Position[]): number {
  const meanLat = points.reduce((sum, p) => sum + p[1], 0) / points.length
  return Math.max(0.1, Math.cos((meanLat * Math.PI) / 180))
}

const scaleRing = (ring: Position[], k: number) => ring.map(([lng, lat]) => [lng * k, lat])

export function simplifyLines(lines: Position[][]): Position[][] {
  return lines.map((l) => {
    if (l.length <= 2) return l
    const k = lngScale(l)
    const simple = simplify(lineString(scaleRing(l, k)), { tolerance: SIMPLIFY_TOLERANCE_DEG })
    return scaleRing(simple.geometry.coordinates, 1 / k)
  })
}

/**
 * Douglas-Peucker per polygon, in degrees of latitude with longitudes scaled to match;
 * turf keeps every ring at four or more points. Rings without area (collapsed to a line or a
 * point, which turf can't simplify) are dropped; a polygon whose outer ring has none goes with them.
 */
export function simplifyPolys(polys: Polys): Polys {
  const hasArea = (r: Position[]) => r.slice(1).reduce((a, v, i) => a + r[i][0] * v[1] - v[0] * r[i][1], 0) !== 0
  return polys.flatMap(([outer, ...holes]) => (hasArea(outer) ? [[outer, ...holes.filter(hasArea)]] : [])).map((p) => {
    const k = lngScale(p[0])
    const coordinates = p.map((r) => scaleRing(r, k))
    const simple = simplify({ type: 'Polygon', coordinates }, { tolerance: SIMPLIFY_TOLERANCE_DEG })
    return simple.coordinates.map((r) => scaleRing(r, 1 / k))
  })
}

const factor = 10 ** COORD_DECIMALS
const roundNum = (n: number) => Math.round(n * factor) / factor

/** Rounds coordinates to COORD_DECIMALS and removes points that rounding made repeat. */
export function roundLine(line: Position[]): Position[] {
  const r: Position[] = []
  for (const [lng, lat] of line) {
    const q = [roundNum(lng), roundNum(lat)]
    const prev = r[r.length - 1]
    if (!prev || prev[0] !== q[0] || prev[1] !== q[1]) r.push(q)
  }
  return r
}

/**
 * Removes spikes from a closed, rounded ring: vertices where the ring runs back along itself
 * (a zero-width needle). Rounding can create them, and polyclip fails on them.
 */
export function dropSpikes(ring: Position[]): Position[] {
  const pts = ring.slice(0, -1).map(([lng, lat]) => [Math.round(lng * factor), Math.round(lat * factor)])
  const keep = ring.slice(0, -1)
  let changed = true
  while (changed && keep.length >= 3) {
    changed = false
    for (let i = 0; i < keep.length && keep.length >= 3; i++) {
      const n = keep.length
      const [a, b, c] = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n]]
      const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])
      const dot = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])
      const repeated = a[0] === c[0] && a[1] === c[1]
      if (cross === 0 && (dot < 0 || repeated)) {
        keep.splice(i, 1)
        pts.splice(i, 1)
        // The previous vertex can now be a spike tip itself.
        i = Math.max(-1, i - 2)
        changed = true
      }
    }
  }
  return keep.length >= 3 ? [...keep, keep[0]] : []
}

/** Rounds coordinates, removes repeated points and spikes, and drops rings that collapsed. */
export function roundPolys(polys: Polys): Polys {
  // A valid ring has at least three distinct points plus the closing one.
  const valid = (r: Position[]) => r.length >= 4
  const round = (r: Position[]) => {
    const line = roundLine(r)
    return valid(line) ? dropSpikes(line) : line
  }
  return polys.flatMap(([outer, ...holes]) => {
    const o = round(outer)
    // Outer ring collapsed: drop the whole polygon, holes included.
    return valid(o) ? [[o, ...holes.map(round).filter(valid)]] : []
  })
}

/** Snaps coordinates to a grid of 1/`f` degrees and drops points that snapping made repeat. */
function snap(polys: Polys, f: number): Polys {
  const ring = (r: Position[]) =>
    r.reduce<Position[]>((out, [lng, lat]) => {
      const q = [Math.round(lng * f) / f, Math.round(lat * f) / f]
      const prev = out[out.length - 1]
      if (!prev || prev[0] !== q[0] || prev[1] !== q[1]) out.push(q)
      return out
    }, [])
  // A ring that collapsed to fewer than three distinct points is dropped (an outer ring with its holes).
  return polys.flatMap(([outer, ...holes]) => {
    const o = ring(outer)
    return o.length >= 4 ? [[o, ...holes.map(ring).filter((h) => h.length >= 4)]] : []
  })
}

/** Grids to snap to when polyclip fails: ~1 m, ~10 m, then ~100 m, which is COORD_DECIMALS itself. */
const SNAP_RETRIES = [1e5, 1e4, 1e3]

/**
 * Runs a polyclip operation. Nearly coincident edges can make polyclip fail ("Unable to complete
 * output ring"); then the inputs are snapped to a grid and the operation is tried again.
 */
function clip(op: (...args: Polys[]) => Polys, ...args: Polys[]): Polys {
  try {
    return op(...args)
  } catch (e) {
    for (const f of SNAP_RETRIES) {
      try {
        return op(...args.map((a) => snap(a, f)))
      } catch {
        // try a coarser grid
      }
    }
    throw e
  }
}

/** Union of all parts. Also repairs self-intersections and merges overlapping parts. */
export function union(polys: Polys): Polys {
  if (polys.length === 0) return []
  return clip((p) => {
    const [first, ...rest] = p as polyclip.Geom[]
    return polyclip.union(first, ...rest) as Polys
  }, polys)
}

const isRounded = (polys: Polys) =>
  polys.every((p) => p.every((r) => r.every(([lng, lat]) => lng === roundNum(lng) && lat === roundNum(lat))))

/** The parts of `polys` that don't lie in `mask`. */
export function difference(polys: Polys, mask: Polys): Polys {
  if (polys.length === 0) return []
  if (mask.length === 0) return polys
  return clip((a, b) => polyclip.difference(a as polyclip.Geom, b as polyclip.Geom) as Polys, polys, mask)
}

/** Buffers areas outward by `km`; the result is merged into one area. */
export function bufferPolys(polys: Polys, km: number): Polys {
  if (polys.length === 0) return []
  const geometry: MultiPolygon = { type: 'MultiPolygon', coordinates: polys }
  const buffered = buffer(geometry, km, { units: 'kilometers', steps: 4 })
  return buffered ? union(polygonsOf(buffered.geometry)) : []
}

/** The parts of `polys` that also lie in `mask`. */
export function intersect(polys: Polys, mask: Polys): Polys {
  if (polys.length === 0 || mask.length === 0) return []
  return clip((a, b) => polyclip.intersection(a as polyclip.Geom, b as polyclip.Geom) as Polys, polys, mask)
}

/**
 * Final pass for every place: round, then repair. The repair adds intersection vertices,
 * and rounding those can create new crossings, so repeat until nothing changes.
 */
export function finalize(polys: Polys): Polys {
  let current = roundPolys(polys)
  for (let i = 0; i < 5; i++) {
    const repaired = union(current)
    if (isRounded(repaired)) return repaired
    current = roundPolys(repaired)
  }
  return current
}

/**
 * Number of invalid segment intersections in the geometry: proper crossings and collinear
 * overlaps. Rings and parts may touch at single points (valid in a MultiPolygon, and common
 * after the union step), so contact at a vertex doesn't count.
 *
 * Sweep over segments sorted by west end. Coordinates are scaled to integers, which keeps
 * the orientation tests exact.
 */
export function crossings(polys: Polys): number {
  type Seg = [number, number, number, number]
  const segs: Seg[] = []
  for (const rings of polys) {
    for (const ring of rings) {
      let ax = Math.round(ring[0][0] * factor)
      let ay = Math.round(ring[0][1] * factor)
      for (let i = 1; i < ring.length; i++) {
        const bx = Math.round(ring[i][0] * factor)
        const by = Math.round(ring[i][1] * factor)
        segs.push(ax <= bx ? [ax, ay, bx, by] : [bx, by, ax, ay])
        ax = bx
        ay = by
      }
    }
  }
  segs.sort((s, t) => s[0] - t[0])

  const orient = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) =>
    Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax))

  let count = 0
  const active: Seg[] = []
  for (const s of segs) {
    // Drop segments that end west of this one, compacting in place.
    let n = 0
    for (const t of active) if (t[2] >= s[0]) active[n++] = t
    active.length = n
    for (const t of active) {
      if (Math.max(s[1], s[3]) < Math.min(t[1], t[3]) || Math.max(t[1], t[3]) < Math.min(s[1], s[3])) continue
      const d1 = orient(s[0], s[1], s[2], s[3], t[0], t[1])
      const d2 = orient(s[0], s[1], s[2], s[3], t[2], t[3])
      const d3 = orient(t[0], t[1], t[2], t[3], s[0], s[1])
      const d4 = orient(t[0], t[1], t[2], t[3], s[2], s[3])
      if (d1 * d2 < 0 && d3 * d4 < 0) {
        count++ // proper crossing
      } else if (d1 === 0 && d2 === 0) {
        // Collinear: compare along x, or along y for vertical segments.
        const i = s[0] !== s[2] || t[0] !== t[2] ? 0 : 1
        const lo = Math.max(Math.min(s[i], s[i + 2]), Math.min(t[i], t[i + 2]))
        const hi = Math.min(Math.max(s[i], s[i + 2]), Math.max(t[i], t[i + 2]))
        if (hi > lo) count++ // overlap longer than a point
      }
    }
    active.push(s)
  }
  return count
}
