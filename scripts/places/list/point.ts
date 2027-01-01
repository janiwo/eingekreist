import type { Entry, InfoEntry, LngLat } from '../types.ts'

/** A place given by a coordinate plus a buffer, with its German info (the English one lives in `en.ts`). */
export const at = (id: string, name: string, point: LngLat, info: InfoEntry, bufferKm = 1): Entry => ({
  id,
  name,
  source: { kind: 'point', at: point, bufferKm },
  info,
})
