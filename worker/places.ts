import type { MultiPolygon, Polygon } from 'geojson'
import placeFile from '../src/data/places.json'
import { decodePlaces, type PlaceFile } from '../src/data/placeCodec'
import { poolOf, type PlacePool } from '../src/game/draw'

interface PlaceData {
  pool: PlacePool
  geometry: (placeId: string) => Polygon | MultiPolygon | undefined
}

let data: PlaceData | undefined

/** The place dataset, decoded on first use and kept for the life of the isolate. */
export function placeData(): PlaceData {
  if (!data) {
    const places = decodePlaces(placeFile as PlaceFile)
    const byId = new Map(places.map((p) => [p.id, p.geometry]))
    data = { pool: poolOf(places), geometry: (id) => byId.get(id) }
  }
  return data
}
