import { normalizeCode, randomCode } from '../src/online/code'
import { API_ROOMS } from '../src/online/protocol'

export { Room } from './room'

/** Attempts at finding a free code before giving up. */
const CODE_ATTEMPTS = 10

/**
 * The app's server: creates rooms and connects devices to them. Everything else is the static
 * app, served by Workers static assets (the worker only runs for /api/*).
 */
export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url)

    if (pathname === API_ROOMS && request.method === 'POST') {
      for (let i = 0; i < CODE_ATTEMPTS; i++) {
        const code = randomCode()
        if (await env.ROOMS.get(env.ROOMS.idFromName(code)).create(code)) return Response.json({ code })
      }
      return new Response('No free room code', { status: 503 })
    }

    const socket = pathname.match(/^\/api\/rooms\/([^/]+)\/ws$/)
    if (socket) {
      const code = normalizeCode(decodeURIComponent(socket[1]))
      if (!code) return new Response('Unknown room', { status: 404 })
      return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request)
    }

    if (pathname.startsWith('/api/')) return new Response('Not found', { status: 404 })
    return env.ASSETS.fetch(request)
  },
} satisfies ExportedHandler<Env>
