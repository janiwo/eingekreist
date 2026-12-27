import { useCallback, useEffect, useRef, useState } from 'react'
import { CLOSE, isFinalClose, roomSocketPath, type ClientMessage, type RoomError, type ServerMessage } from './protocol'
import type { RoomView } from './room'
import { deviceToken, type Profile } from './session'

/** Waits before reconnecting: quickly at first, then every few seconds. */
const RETRY_MS = [500, 1000, 2000, 4000]

/** Why this device is out of the room for good. */
export type RoomEnd = RoomError | 'removed' | 'replaced'

export interface RoomConnection {
  /** The room as this device sees it; `null` until the first state arrives. */
  view: RoomView | null
  /** Whether the connection is up (otherwise it is being (re)established). */
  connected: boolean
  /** Set once the device is out of the room for good; the connection stays closed. */
  ended: RoomEnd | null
  /** Server clock minus this device's clock, in ms: turns the server's deadlines into local time. */
  clockOffset: number
  /** Sends to the room; `false` if the connection is down and the message was dropped. */
  send: (msg: ClientMessage) => boolean
}

/**
 * Keeps this device in the room `code`: connects, joins (or rejoins: the device token keeps its
 * seat), follows the room's state and reconnects after a drop.
 */
export function useRoom(code: string, profile: Profile): RoomConnection {
  const [view, setView] = useState<RoomView | null>(null)
  const [connected, setConnected] = useState(false)
  const [ended, setEnded] = useState<RoomEnd | null>(null)
  const [clockOffset, setClockOffset] = useState(0)
  const socketRef = useRef<WebSocket | null>(null)
  // Joining needs the profile only once per connection; it doesn't restart the connection.
  const profileRef = useRef(profile)
  useEffect(() => {
    profileRef.current = profile
  }, [profile])

  useEffect(() => {
    let stopped = false
    let attempt = 0
    let retry: ReturnType<typeof setTimeout> | undefined

    const connect = () => {
      const scheme = location.protocol === 'https:' ? 'wss' : 'ws'
      const ws = new WebSocket(`${scheme}://${location.host}${roomSocketPath(code)}`)
      socketRef.current = ws
      // Every message took a while, so each sample underestimates the offset: the largest is closest.
      let offset = -Infinity
      ws.onopen = () => {
        attempt = 0
        const { name, color } = profileRef.current
        ws.send(JSON.stringify({ type: 'join', token: deviceToken(), name, color } satisfies ClientMessage))
      }
      ws.onmessage = (e: MessageEvent<string>) => {
        const msg = JSON.parse(e.data) as ServerMessage
        if (msg.type === 'state') {
          setView(msg.view)
          offset = Math.max(offset, msg.now - Date.now())
          setClockOffset(offset)
          setConnected(true)
        } else {
          stopped = true
          setEnded(msg.type === 'error' ? msg.error : 'removed')
        }
      }
      ws.onclose = (e) => {
        if (socketRef.current === ws) socketRef.current = null
        setConnected(false)
        if (e.code === CLOSE.replaced) setEnded('replaced')
        if (stopped || isFinalClose(e.code)) return
        retry = setTimeout(connect, RETRY_MS[Math.min(attempt++, RETRY_MS.length - 1)])
      }
    }

    connect()
    return () => {
      stopped = true
      clearTimeout(retry)
      socketRef.current?.close(1000)
      socketRef.current = null
    }
  }, [code])

  const send = useCallback((msg: ClientMessage) => {
    const ws = socketRef.current
    if (ws?.readyState !== WebSocket.OPEN) return false
    ws.send(JSON.stringify(msg))
    return true
  }, [])

  return { view, connected, ended, clockOffset, send }
}
