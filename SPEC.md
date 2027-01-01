# Eingekreist – Specification (version 1)

Last updated: 2026-12-27

## 1. Game concept

- 2–8 players play either on **one device**, taking turns (hotseat), or **online**, each on their own device (§1.1).
- Each player enters a name at the start and is automatically assigned a color (changeable).
- Each round names a place. Every player **secretly** places a circle of any size on a 3D globe.
- The point goes to whoever overlaps the place's outline with the **smallest circle**.
  - **Any overlap counts**, even a minimal touch of the edge.
  - For places made of several parts, overlapping **any part** counts (e.g. France via Réunion). The dataset defines per place which parts belong to it.
  - Minimum radius: **1 km**. Maximum radius: **4000 km**, so a player has to know roughly where the place is.
  - Tie: all tied players get a point.
  - If no circle overlaps the place, nobody gets a point.
- The game runs to a configurable target score (default: **5**).
  - If several players reach the target score in the same round, play continues in **sudden death** until one player leads alone.
    - Only the players tied on top play in sudden death; everyone else is out.
    - After each sudden-death round, whoever is no longer tied on top is out as well (e.g. three tied, two hit with the same radius, one misses → only those two play on).

### 1.1 Online

The start screen has a switch „Ein Gerät | Online“ / "One device | Online" under the title. „Ein Gerät“ shows the hotseat setup as before.

- **Online tab**: „Raum erstellen“; below a divider „oder“, „Raum beitreten“ with a code field and „Beitreten“. No name here.
- **Name step**: „Raum erstellen“, „Beitreten“ and a shared link all lead to the same screen: the heading „Dein Name“ / "Your name", the color dot and the name field, then „Weiter“ / "Next" and „Zurück zum Start“. Name and color are remembered on the device and filled in next time. An empty name becomes the first free „Player N“. The room is only created on „Weiter“.
- **Room**: whoever creates it is the **host**. Others join with the **room code** (4 characters, case-insensitive, no lookalikes such as 0/O or 1/I) or a shared link / QR code (`?room=CODE`). A link to the room the device is already in goes straight back there. If the name is taken, the name step asks again; other errors go to the start screen's online tab.
  - No accounts, no matchmaking. Joining is only possible in the lobby, up to 8 players, one per device, under a name nobody in the room has.
  - A room is deleted once nobody is in it, or 30 minutes after it was created if nobody ever joined. There is no game history.
- **Lobby**: the room code large at the top, with „Link teilen“ (system share sheet, else copy) and „QR-Code“ (a dialog). Below: the players with „Host“ and „Du“ badges and an offline hint; then the settings (§3) and „Spiel starten“.
  - Only the host changes the settings, and they apply to everyone, country borders included. Others see them read-only. The language stays per device.
  - „Spiel starten“ needs at least two players. Guests see „Warte, bis <Host> das Spiel startet …“.
  - Players change their color by tapping their own dot (only free colors).
- **Round**: everyone draws **at the same time**, with a shared timer that starts with the round. There is no handover screen and no turn order.
  - After submitting, a card over the globe shows „Dein Kreis ist abgegeben.“, „Warte auf Anna, Ben …“ and per player ✓ „abgegeben“ or „zeichnet noch“, never their circles. A submit is final.
  - The placed circle stays on the device (a reload keeps it) and goes to the room only on „Abgeben“ or when the device's time runs out: then it counts as submitted, as in hotseat. A device that is offline at that moment doesn't submit; the room scores 1 s after the deadline, so a circle still on its way counts.
  - The round ends when everyone has submitted or the timer runs out.
- **Reveal**: as in §2, on every device independently. „Nächste Runde“ becomes **„Bereit“**: a ✓ marks every player who is ready, and the next round (or the end screen) comes when the last connected player is ready. „Bereit“ can't be taken back.
- **Sudden death**: players who are out keep watching (prompt, others' progress, reveal) but don't draw and aren't part of the ready check.
- **Connections**: a reload or a dropped connection returns the player to their seat (the device keeps a token), score intact.
  - After **60 seconds** offline a player is removed for good: their score goes, and they can't rejoin the running game. With fewer than 2 players left, the game ends with the current standings.
  - If the host is offline for 30 seconds, the host role passes to the next connected player in join order. A host who leaves hands it on at once.
- **End screen**: the host chooses „Nochmal spielen“ (same room and players, scores reset) or „Neues Spiel“ (back to the lobby, where others can join). Everyone else sees „<Host> entscheidet, wie es weitergeht.“ Anyone can leave the room („Raum verlassen“, also in the game bar's menu, with a confirmation).
- **Trust**: friends are trusted. Circles and the next place stay on the server until the reveal; there is no further protection against cheating.

## 2. Round flow

The round flow of a hotseat game. Online, everyone draws at once instead (§1.1).

1. **Prompt**: show the place with its category (e.g. „🏙️ Stadt: Luxemburg“). An event always shows its year after the name (e.g. „📜 Ereignis: Ermordung von Martin Luther King (1968)“).
2. **Turns**: players go one after another. The starting player is **the same** every round.
   - Before each turn a **handover screen** appears („Gib das Gerät an Anna – Tippen zum Starten“).
   - The globe is reset to the **start view** for every player: whole globe, centered on 20° N / 10° E.
   - The timer starts when the player taps "Start".
3. **Placing the circle**:
   - Tapping or clicking sets the center.
   - Center and radius can be adjusted via handles.
   - The current radius is shown live in km.
   - At 1 km and at 4000 km the radius turns gold, with a small „min“ or „max“ badge next to it. Dragging further keeps the radius at the limit; the handle stays on the circle's edge.
   - When the radius reaches 4000 km (by handle or keys), the circle's outline pulses once. Not with reduced motion.
   - A button with a target icon next to the radius shrinks the circle to the minimum radius, keeping its center. The globe then zooms in on the center (never out) until the two handles are clearly apart. The button is disabled without a circle and at the minimum radius.
   - "Submit" confirms the circle. There is no "Pass": every player gives their best guess.
4. **Timer**: default 60 seconds per player and turn, configurable and can be disabled.
   - If time runs out and a circle is placed, it is submitted automatically.
   - Without a circle, the turn counts as "not submitted".
5. **Reveal**, after all players have had their turn:
   - All circles appear at once in player colors.
   - The place's outline is shown, and the globe flies to the place.
   - **Place view**: centred on the place, in the free area above the result card. It fits the place itself (zoom 7 at most, so it never zooms in closer) and zooms out further until every circle fits. It stops when the free area's shorter side spans 1000 km, or 1.5 times the place's own view, whichever is wider. Circles beyond that are cut off; their row still flies to them.
   - **Pin**: while the place is smaller than 16 px across on screen, a red 📍-style pin marks it. The needle's tip sits on the place's centre (for a landmark, its point). The pin fades out as the place grows and is gone at 28 px, when the outline shows it. It is only shown in the reveal, and it can't be clicked.
   - Each player's radius in km is shown, plus the round winner.
   - Then the standings and "Next round".
   - Clicking a player's row in the results flies the globe to their circle, as large as fits above the card (zoom 14 at most, so even 1 km circles show clearly). Rows without a circle are not clickable. Nothing on the globe is highlighted or dimmed.
   - Once the globe has left the place's view (a row was clicked, or the globe was moved by hand), a „📍 <place>“ button appears above the results. It flies back to the place's view (the same view as above) and disappears. Its space is always reserved, so the card never shifts.
   - These flights take as long as the zoom of the minimum-radius button (1 s) and interrupt any running flight.
   - A chevron button (▾) collapses the card into a slim bar, so the whole map shows. It is in the card's top right corner, or next to the „📍“ button on short landscape screens. The bar shows the winner line, the „📍 <place>“ button (when the globe has left the place's view), "Next round" and a ▴ button. Tapping anywhere on the bar except its buttons expands the card again. This works on every screen size, and every reveal starts expanded.
   - Collapsing and expanding never move the globe. Flights always keep clear of the expanded card, whether it is open or not, so they land on the same view either way.
   - **Sight info**: for a landmark, an event, and those landscapes and waters that have one, an ⓘ button follows the name in the prompt card. Tapping it unfolds, inside the card, one sentence on what the place is and why it matters, or on what happened and where, plus a link „Mehr auf Wikipedia ↗“ / "More on Wikipedia ↗". The link goes to the article in the UI language and opens in a new tab. Where German Wikipedia has no article, it links to the English one, labelled „Mehr auf Wikipedia (englisch) ↗“.
     - Only in the reveal and only for places with an info: never during a turn, on the handover screen or on the end screen. Every landmark and event has one, landscapes and waters only some so far. Countries, cities and islands have no ⓘ.
     - Every reveal starts folded. Tapping ⓘ again or pressing Escape folds it. Tapping the globe doesn't.
     - The unfolded text lies over the globe and moves nothing: the globe, the result card and later flights ignore it. The prompt card keeps clear of the menu button beside it, and on wide screens the text wraps at about 40 characters.

### 2.1 Instructions

- A „So wird gespielt“ dialog explains the game, briefly: goal, a round, scoring (with an illustration, and the 1 km minimum and 4000 km maximum radius and the minimum's button as a tip), end of the game and sudden death, and playing online.
- The text is fixed: it doesn't change with the settings (target score, timer).
- It opens from the start screen, the lobby and the game bar's menu on the handover, waiting and reveal screens. It is not available during a turn (the timer runs) or on the end screen.

### 2.2 Game bar

- Beside the prompt card, the game bar has one button, a menu („Menü“ / "Menu"). It holds „So wird gespielt“ (not during a turn, see 2.1), the language switch (also during a turn) and the way out: „Neues Spiel“ on one device, „Raum verlassen“ online. Both ask for confirmation first.
- It never opens by itself.

## 3. Settings

| Setting | Default |
|---|---|
| Players (name, color) | 2–8 players |
| Target score | 5 |
| Timer per turn | 60 s, can be disabled |
| Show country borders | on |
| Active categories | all |

Online, the host sets them in the lobby for the whole room (§1.1).

## 4. Content

### 4.1 Categories

| Category | Approx. count | Geometry source |
|---|---|---|
| Countries | ~195: all except Canada, Russia and the United States | Natural Earth |
| Cities | ~300 (capitals and major cities) | OSM administrative boundaries |
| Islands | ~50 | Natural Earth |
| Landscapes (deserts, mountain ranges, single mountains, plains …) | ~100 | Natural Earth (geography regions), OSM outline or point + buffer |
| Waters (seas, bays, reefs, lakes, rivers) | ~70 | Natural Earth; Ha Long Bay: point + buffer |
| Landmarks | ~120 | point + buffer |
| Events | ~150 | point + buffer |

- Provinces and states are **not** part of version 1.
- Selection principle: a generally educated person should have heard of every place.
- Left out because they are too easy to find and their outlines are very large: Canada, Russia, the United States and the Great Wall of China.
- There are **no difficulty levels**.
- **Landscape or landmark**: mountains, single rocks and natural areas (Mount Everest, Uluru, Salar de Uyuni) are landscapes. Buildings, ruins and single spots to visit are landmarks, natural ones included (waterfalls, cliffs, capes, geysers).
- **Events** are historical events from all eras and continents; the target is the place where they happened.
  - Every event has a known spot, buffered like a landmark. A whole city is not a target. The one exception is the Varusschlacht: its site is disputed, so its area (50 km radius) covers the main candidates.
  - Events spread over a region, or lasting longer than about 5 years, are left out.
  - Every event's spot must be verifiable online: one source says the event happened there, and one gives the coordinates of that place. Events whose spot can't be verified are left out.
  - An event may share its location with a landmark or a city; both can come up in one game.

### 4.2 Drawing places

- Two-stage: first one of the active categories is drawn, then a place from that category uniformly.
- A category's probability is proportional to the **square root of its number of places**. Small categories come up less often than large ones, but more often than their size alone would give.
  - The weight uses the category's full size in the dataset, not the number of places still unused, so the mix stays stable during a game.
  - Only active categories that still have unused places take part; their weights are normalized among themselves.
  - Weights are computed from the place data, not hard-coded.
- Each place appears at most once per game.

### 4.3 Geometry rules

- **Cities**: OSM administrative boundary. Outliers with absurd extent (e.g. Chongqing) are excluded.
- **Coasts**: places from OSM boundaries follow the coast drawn on the globe. They are cut to the drawn land. Drawn land that OSM calls sea (the globe's coast is coarser than OSM's) goes to whatever is nearer within 5 km: the place, or other land in OSM's coastline data (a neighbouring town, unincorporated land). Land that OSM gives to someone else never joins a place, and a place always keeps its own OSM area, islands included.
- **Points and lines** (landmarks, mountains, rivers): get a **buffer zone** whose size is set per place in the dataset.
- **Fuzzy places** (Sahara, Alps, Mediterranean …): the Natural Earth outline counts as the truth. It is shown during the reveal.
- **Disputed territories**: Natural Earth's de facto view.
- **Overseas territories** with their own status (e.g. Greenland for Denmark) don't count toward the mother country.
- **Simplification**: tolerance ~500 m.

### 4.4 Naming

- Languages: German and English, for the UI and the place names (e.g. „Elfenbeinküste“ / "Ivory Coast", „Mailand“ / "Milan"). English names are the most common English name, with the English Wikipedia title as the fallback.
  - The app starts in German if the browser's preferred language is German (`de`, `de-AT` …), otherwise in English.
  - A "DE | EN" switch on the start screen, in the lobby and in the game bar's menu changes it. The choice is remembered on the device.
  - The app name stays „Eingekreist“, distances stay in km, and default player names are "Player 1", "Player 2" … in both languages.
  - The place pool is the same in both languages.
- The prompt always shows the category. If a name is ambiguous within a category, a suffix is added.
- Event names are noun phrases and never name the place. Where the usual name does (Battle of Waterloo), a paraphrase is used if it is still unambiguous and recognisable; otherwise the event is left out.
- Years of events: „(1968)“, ranges „(1941–1944)“, ancient events „(44 v. Chr.)“ / "(44 BC)"; years before 100 AD name the era too, „(9 n. Chr.)“ / "(AD 9)".

### 4.5 Dataset

- Curated, **static** dataset shipped with the app. No external services are queried at runtime (the Wikipedia link of the sight info only opens in a new tab).
- Stored per place:
  - ID
  - name in every language (German, English)
  - optional name suffix
  - category
  - events only: the year, or the first and last year
  - landmarks and events, and some landscapes and waters: a summary in every language (one factual sentence of at most 25 words on what the place is and why it matters, or what happened and where; a place renamed since is given by today's name with the old one in brackets) and the Wikipedia article title per language (German may be missing, English is required)
  - geometry (simplified, buffer already applied)
- The curated list stores per place the source reference (Natural Earth feature, OSM relation, coordinate), the optional buffer size and excluded parts; the build script applies them.
- A **build script** fetches the geometries from Natural Earth and OSM and generates the dataset.
- A separate check script (`npm run check:wiki`, not part of the build) confirms that all Wikipedia articles of the place infos exist and are neither redirects nor disambiguation pages.
- The initial list is proposed by Claude and maintained manually afterwards.
- Every place must be **visible on the globe**: the globe is drawn from the same Natural Earth 1:10m data and simplification as the places. A place on land must touch drawn land (events in the open sea, such as wrecks, are marked as such); a sea or strait must be one coherent shape, not slivers. Entries whose source data fails this are **left out**, not patched by hand.

## 5. Presentation

- **3D globe** with a plain, self-rendered style from Natural Earth data: land, sea, optional country borders. **No labels.**
- The globe style is the same for all categories, so it gives no hints.
- **Category theme**: only the prompt card gets the category's icon and accent color (e.g. 🌊 waters in blue, 🏜️ landscapes in sand).
- Responsive for desktop, tablet and smartphone, with full touch support.
- Playable with the keyboard: Enter on the focused globe places the circle at the center of the view, the arrow keys move the center handle or change the radius on the radius handle.
- The map data credits (Natural Earth, „© OpenStreetMap-Mitwirkende“ / "© OpenStreetMap contributors") are shown on the map and on the start screen.

## 6. Technology

- Web app: TypeScript, React (Vite), MapLibre GL JS in globe mode, Turf.js. Hotseat games need no server.
- **Room server** for online play: a Cloudflare Worker with one Durable Object per room (`worker/`). The room's rules are a pure state machine (`src/online/room.ts`) shared with the client's types. Devices talk to their room over a WebSocket (`/api/rooms/<code>/ws`); `POST /api/rooms` creates a room. The server holds the place data, draws the places and scores the rounds.
- **Hosting**: Cloudflare Workers (static assets plus the room server) on the free `workers.dev` address, deployed by Cloudflare's Git integration on every push to the production branch. The old GitHub Pages address (https://janiwo.github.io/eingekreist/) redirects there. The address lives in `src/meta/site.ts`.
- **Search and link previews**: search engines see the page in English. `index.html` carries the English title and description, Open Graph and Twitter card tags with a share image, structured data (schema.org `WebApplication`) and, for browsers without JavaScript, a short note in English and German. No visible text sits in the page before the app starts, so nothing flashes before the start screen. All these texts live in the i18n files (`meta`), and every place that uses the tagline reads it from there; German has no tagline yet. The share image (`public/og-image.jpg`) shows a real round around Denmark. No sitemap and no Search Console for now.
- **Analytics**: cookieless visitor statistics with GoatCounter (https://eingekreist.goatcounter.com/), on the live site only. Besides page views it counts two events, `game-started` and `game-finished`, without further details; online games count as `game-started/online` and `game-finished/online`, once per device. Every game counts, even several in one visit. Player names reach the room server only for the room's lifetime and are never logged. No consent banner and no privacy note yet; both may come later.
- **Circle size**: true radius on the Earth's surface in km. The circle is rendered as a geodesic circle.
- **Hit test**: a circle hits if and only if
  - the center lies inside the place **or**
  - the geodesic distance from the center to the nearest point of the outline is ≤ the radius.
- **Persistence**: the hotseat game state is stored in `localStorage`. After a reload, the running game continues. Online, the device stores its token, name, color and current room, and rejoins after a reload; the room's state lives in its Durable Object.

## 7. Not in version 1

- Provinces and states
- Satellite map
- Difficulty levels
- Showing the "required" radius during the reveal
- Accounts and monetization
- Languages other than German and English
