# Online games: how devices and the room server talk

How an online game (spec [§1.1](../SPEC.md#11-online)) runs between the players' devices and the room server. The code:

- **Device**: `src/online/useRoom.ts` (connection, rejoin, reconnect), `src/online/session.ts` (what the device stores), `src/ui/online/` (screens)
- **Worker**: `worker/index.ts` (creates rooms, routes WebSockets to them)
- **Room**: `worker/room.ts`, one Durable Object per room code. It feeds every message and its alarm (the clock) into the rules in `src/online/room.ts`, stores the new state and sends each member their own `roomView()`.
- **Messages**: `src/online/protocol.ts`

## The principle

Devices never change the game themselves. They send **intents** (`start`, `submit`, `ready` …). The room checks each one against the rules: one that isn't allowed right now, or is from the wrong member, changes nothing. After every change, the room sends **every** connected member a fresh `state` with its own view. Secrets stay out of the views: tokens, other players' circles before the reveal, the next place.

```mermaid
flowchart LR
  D1["Device A"] -- "intent (JSON)" --> R
  D2["Device B"] -- "intent (JSON)" --> R
  A(["alarm: the clock"]) -- "tick" --> R
  R["Room (Durable Object)<br/>parseClientMessage → reduceRoom → storage"]
  R -- "state: roomView(A) + server time" --> D1
  R -- "state: roomView(B) + server time" --> D2
```

## Phases of a room

```mermaid
stateDiagram-v2
  direction LR
  [*] --> lobby: POST /api/rooms
  lobby --> playing: start (host, ≥ 2 players)
  state playing {
    direction LR
    [*] --> drawing
    drawing --> reveal: everyone submitted, or deadline + 1 s
    reveal --> drawing: everyone connected is ready (next round)
  }
  playing --> finished: target score reached, places used up, or < 2 players left
  finished --> playing: playAgain (host, scores reset)
  finished --> lobby: toLobby (host, others can join)
  lobby --> [*]: last member gone, or nobody joined in 30 min
  playing --> [*]: last member gone
  finished --> [*]: last member gone
```

## The whole game, message by message

Two devices: the host and one guest. Every `state` goes to every connected member, each with their own view. The diagram shows only the ones that matter at that point.

```mermaid
sequenceDiagram
  autonumber
  participant H as Host device
  participant G as Guest device
  participant W as Worker (/api)
  participant R as Room (Durable Object)

  rect rgba(120, 160, 255, 0.12)
  Note over H,R: 1 · Setting up the room
  H->>W: POST /api/rooms
  W->>R: create(random code), retry if the code is taken
  R-->>R: store empty room, alarm in 30 min (deleted if nobody joins)
  W-->>H: { code: "K7QX" }
  H->>W: WebSocket /api/rooms/K7QX/ws
  W->>R: forward the upgrade
  H->>R: join { token, name, color }
  R-->>R: first member p1 becomes host
  R-->>H: state (phase lobby, you p1, host p1)
  Note over H: device stores token, name, color and room code (reload rejoins)
  end

  rect rgba(120, 200, 140, 0.12)
  Note over H,R: 2 · Lobby
  Note over G: opens the link ?room=K7QX or types the code
  G->>W: WebSocket /api/rooms/K7QX/ws
  W->>R: forward the upgrade
  G->>R: join { token, name, color }
  alt game running, room full (8) or name taken
    R-->>G: error started / full / nameTaken, close 4002
  else allowed
    R-->>H: state (members p1, p2)
    R-->>G: state (members p1, p2, you p2)
  end
  G->>R: setColor { color } (only a free one)
  H->>R: updateSettings / toggleCategory (host only)
  R-->>H: state (new settings)
  R-->>G: state (new settings, read-only for guests)
  H->>R: start (host, at least 2 players)
  R-->>R: draw place, round 1, deadline = now + time limit, alarm at deadline + 1 s
  R-->>H: state (phase playing, round 1: place, deadline)
  R-->>G: state (phase playing, round 1: place, deadline)
  end

  rect rgba(255, 190, 100, 0.12)
  Note over H,R: 3 · Round: everyone draws at the same time
  Note over H,G: timer = deadline − (server time − device time)
  Note over H,G: the placed circle stays on the device (localStorage) until it is sent
  G->>R: submit { circle } (final)
  R-->>H: state (submittedIds [p2], no circle)
  R-->>G: state (submittedIds [p2], mySubmission)
  alt host submits too
    H->>R: submit { circle }
  else host's timer runs out
    H->>R: draft { circle } (counts as submitted)
    R-->>R: alarm at deadline + 1 s → tick
  end
  end

  rect rgba(230, 120, 160, 0.12)
  Note over H,R: 4 · Reveal
  R-->>R: score the round: hit test, smallest circle wins, game over?
  R-->>H: state (round.result: all circles, hits, winners, scores)
  R-->>G: state (round.result: all circles, hits, winners, scores)
  Note over H,G: each device animates the reveal on its own
  G->>R: ready
  R-->>H: state (readyIds [p2])
  R-->>G: state (readyIds [p2])
  H->>R: ready
  alt not over: last connected player of the next round is ready
    R-->>R: draw next place, new deadline (sudden death: only those tied on top draw)
    R-->>H: state (round 2)
    R-->>G: state (round 2)
    Note over H,R: … back to 3 · Round
  else game over
    R-->>H: state (phase finished, final scores)
    R-->>G: state (phase finished, final scores)
  end
  end

  rect rgba(170, 140, 230, 0.12)
  Note over H,R: 5 · Starting a new game (host decides)
  alt Play again: same players
    H->>R: playAgain
    R-->>R: scores reset, draw place, round 1
    R-->>H: state (phase playing, round 1)
    R-->>G: state (phase playing, round 1)
  else New game: back to the lobby
    H->>R: toLobby
    R-->>H: state (phase lobby, game none)
    R-->>G: state (phase lobby, game none)
    Note over H,R: … back to 2 · Lobby (new players can join)
  end
  G->>R: leave (any player, any time)
  R-->>G: removed, close 4000
  R-->>H: state (members p1)
  end
```

## Connections, reloads and the clock

Things that can happen at any point in the game above:

```mermaid
sequenceDiagram
  participant D as Device
  participant R as Room (Durable Object)
  participant D2 as Same device, new tab

  Note over D,R: Connection drops (or reload)
  D--xR: WebSocket closes
  R-->>R: disconnect → member offline since now, alarms at +30 s and +60 s
  Note over R: ready check no longer waits for the offline player
  D->>R: reconnect after 0.5 / 1 / 2 / 4 s, join { same token }
  R-->>D: state (same seat, score intact)

  Note over D,R: Offline too long (alarm ticks)
  R-->>R: host offline 30 s → host role to the next connected member
  R-->>R: offline 60 s → removed for good, < 2 players left ends the game

  Note over D,D2: Second tab or reload with the same token
  D2->>R: join { same token }
  R-->>D: close 4001 (replaced)
  R-->>D2: state (takes over the seat)

  Note over D,R: Leave while offline
  D->>D: Raum verlassen
  D->>R: own connection when reachable: join { token } + leave, retried up to 60 s
  R-->>D: removed, close 4000

  Note over R: last member gone → room deleted, code free again
```

- **Final close codes** (`CLOSE` in `protocol.ts`): `4000` removed, `4001` replaced by another connection, `4002` refused (`notFound`, `started`, `full`, `nameTaken`). After these the device doesn't reconnect.
- **The clock**: every `state` carries the server's `now`. The device keeps the largest `now − Date.now()` it has seen as its clock offset and turns the room's `deadline` into local time with it. The room scores 1 s after the deadline (`DEADLINE_GRACE_MS`), so a `draft` sent when the device's own timer ends still arrives in time.
- **Alarms**: the room sets one Durable Object alarm for the next thing due (`nextTick`): a deadline, a host handover, a removal. It fires as a `tick` into the rules. Between messages and alarms the room hibernates.
