import placeFile from '../src/data/places.json'
import { decodePlaces, type PlaceFile } from '../src/data/placeCodec'
import { poolOf } from '../src/game/draw'
import type { RoomContext } from '../src/online/room'

type PlaceData = Omit<RoomContext, 'seed'>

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
