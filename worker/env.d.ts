import type { Room } from './room'

declare global {
  /** The worker's bindings (wrangler.jsonc). */
  interface Env {
    ROOMS: DurableObjectNamespace<Room>
    ASSETS: Fetcher
  }
}
