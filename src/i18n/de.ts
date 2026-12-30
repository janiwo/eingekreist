import { MAX_PLAYERS, MAX_RADIUS_KM, MIN_PLAYERS, MIN_RADIUS_KM, type Category, type EventYears } from '../game/types'
import type { Locale } from './locale'

const kmFormat = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
const listFormat = new Intl.ListFormat('de', { type: 'conjunction' })
const points = (n: number) => `${n} ${n === 1 ? 'Punkt' : 'Punkte'}`
/** „1968“, „1941–1944“, „44 v. Chr.“, „9 n. Chr.“ (a bare 9 wouldn't read as a year). */
const formatYears = ({ from, to }: EventYears): string => {
  const year = (y: number) => (y < 0 ? `${-y} v. Chr.` : y < 100 ? `${y} n. Chr.` : `${y}`)
  if (to === undefined) return year(from)
  if (from < 0 && to < 0) return `${-from}–${year(to)}`
  return `${year(from)}–${year(to)}`
}
const formatKm = (km: number) => `${kmFormat.format(km)} km`
// Shared by the turn buttons and the instructions that name them.
const submit = 'Abgeben'

export const de = {
  appName: 'Eingekreist',
  /** Accessible name of the language switch. */
  language: 'Sprache',
  showBorders: 'Ländergrenzen anzeigen',
  setup: {
    players: 'Spieler',
    playerName: (n: number) => `Name von Spieler ${n}`,
    addPlayer: '+ Spieler hinzufügen',
    removePlayer: (name: string) => `${name || 'Spieler'} entfernen`,
    chooseColor: (name: string) => `Farbe von ${name || 'Spieler'} ändern`,
    /** Names of the player colors, in palette order (PLAYER_COLORS). */
    colorNames: ['Rot', 'Orange', 'Gelb', 'Grün', 'Türkis', 'Lila', 'Pink', 'Schwarz'],
    settings: 'Einstellungen',
    targetScore: 'Punkte zum Sieg',
    decrease: 'Weniger',
    decreaseSymbol: '−',
    increase: 'Mehr',
    increaseSymbol: '+',
    removeSymbol: '✕',
    timer: 'Zeit pro Zug',
    timerOff: 'Ohne Zeitlimit',
    seconds: (n: number) => `${n} Sekunden`,
    categories: 'Kategorien',
    atLeastOneCategory: 'Mindestens eine Kategorie muss aktiv sein.',
    start: 'Spiel starten',
    loading: 'Orte werden geladen …',
    loadError: 'Die Orte konnten nicht geladen werden. Bitte versuche es noch einmal.',
    problems: {
      duplicateName: 'Die Namen müssen verschieden sein.',
    },
  },
  game: {
    round: (n: number) => `Runde ${n}`,
    targetScore: (n: number) => `Ziel: ${points(n)}`,
    /** The game bar's menu: how to play, language and the way out. */
    menu: 'Menü',
    newGame: 'Neues Spiel',
    confirmNewGame: 'Das laufende Spiel wird beendet.',
    confirm: 'Neues Spiel starten',
    cancel: 'Weiterspielen',
    placeLoading: '…',
    loadError: 'Der Ort konnte nicht geladen werden.',
    retry: 'Erneut versuchen',
    onTurn: (name: string) => `${name} ist dran`,
    handOver: 'Gib das Gerät an',
    tapToStart: 'Tippen zum Starten',
    submit,
    timeLeft: 'Verbleibende Zeit',
    seconds: (n: number) => `${n} s`,
    outcomes: {
      submitted: 'Kreis abgegeben',
      timedOut: 'Zeit abgelaufen',
    },
  },
  reveal: {
    title: (n: number) => `Auflösung Runde ${n}`,
    evaluating: 'Auswertung …',
    winners: (names: string[]) =>
      `🏆 ${names.length === 1 ? `${names[0]} holt den Punkt` : `${listFormat.format(names)} holen je einen Punkt`}`,
    noWinner: 'Niemand hat getroffen – kein Punkt in dieser Runde',
    player: 'Spieler',
    circle: 'Kreis',
    result: 'Ergebnis',
    score: 'Punkte',
    hit: '✓ Treffer',
    miss: '✗ Daneben',
    /** In place of the radius for a player knocked out in sudden death. */
    out: 'Ausgeschieden',
    /** Tooltip of a player's name: the globe flies to their circle. */
    toCircle: (name: string) => `Zum Kreis von ${name}`,
    /** The button back to the place, after looking at circles or moving the globe. */
    toPlace: (name: string) => `Zum Ziel: ${name}`,
    toPlaceSymbol: '📍',
    /** The toggle that folds the result card into a slim bar, so the map shows in full. */
    collapse: 'Ergebnisse einklappen',
    collapseSymbol: '▾',
    expand: 'Ergebnisse anzeigen',
    expandSymbol: '▴',
    /** The ⓘ after a landmark's or event's name in the header: unfolds what it is. */
    about: 'Was ist das?',
    aboutSymbol: 'i',
    /** The link below the summary; `lang` is the language of the article. */
    wikipedia: (lang: Locale): string => (lang === 'de' ? 'Mehr auf Wikipedia' : 'Mehr auf Wikipedia (englisch)'),
    externalSymbol: '↗',
    newTab: '(öffnet in neuem Tab)',
    /** Badge next to the score of a round winner. */
    pointGained: '+1',
    suddenDeath: (names: string[], n: number) =>
      `Gleichstand bei ${points(n)}: Stechen! Nur ${listFormat.format(names)} spielen weiter, bis einer allein vorne liegt.`,
    nextRound: 'Nächste Runde',
    toResults: 'Zum Ergebnis',
  },
  end: {
    title: 'Spielende',
    winner: (name: string) => `🏆 ${name} gewinnt!`,
    /** Only when the places ran out with several players on top. */
    draw: (names: string[]) => `Unentschieden: ${listFormat.format(names)}`,
    rounds: (n: number) => `nach ${n} ${n === 1 ? 'Runde' : 'Runden'}`,
    rank: (n: number) => `${n}.`,
    points,
    playAgain: 'Nochmal spielen',
    playAgainHint: 'Gleiche Spieler, gleiche Einstellungen',
    newGame: 'Neues Spiel',
  },
  online: {
    /** The switch between the two modes on the start screen. */
    mode: 'Spielmodus',
    modeLocal: 'Ein Gerät',
    modeOnline: 'Online',
    intro: 'Jede Person spielt auf ihrem eigenen Gerät. Alle zeichnen gleichzeitig.',
    yourName: 'Dein Name',
    chooseColor: 'Deine Farbe ändern',
    create: 'Raum erstellen',
    createFailed: 'Der Raum konnte nicht erstellt werden. Bitte versuche es noch einmal.',
    or: 'oder',
    joinTitle: 'Raum beitreten',
    code: 'Raumcode',
    codePlaceholder: 'CODE',
    join: 'Beitreten',
    /** The name step before the room: on to creating or joining it. */
    next: 'Weiter',
    joinHint: 'Den Code bekommst du vom Host. Über einen geteilten Link oder QR-Code kommst du direkt in den Raum.',
    invalidCode: (length: number) => `Ein Raumcode hat ${length} Zeichen.`,
    /** Why this device isn't (or is no longer) in the room. */
    errors: {
      notFound: 'Diesen Raum gibt es nicht (mehr).',
      started: 'In diesem Raum läuft schon ein Spiel. Beitreten geht nur vor dem Start.',
      full: `Der Raum ist voll (${MAX_PLAYERS} Spieler).`,
      nameTaken: 'Diesen Namen gibt es im Raum schon. Wähle einen anderen.',
      removed: 'Du warst zu lange offline und bist nicht mehr im Raum.',
      replaced: 'Du bist dem Raum in einem anderen Tab beigetreten.',
    },
    connecting: 'Verbinde mit dem Raum …',
    reconnecting: 'Verbindung unterbrochen – verbinde neu …',
    backToStart: 'Zurück zum Start',
    // Lobby
    roomCode: 'Raumcode',
    share: 'Link teilen',
    copied: 'Link kopiert',
    shareText: (code: string) => `Spiel mit mir Eingekreist! Raumcode: ${code}`,
    qr: 'QR-Code',
    qrLabel: (code: string) => `QR-Code zum Beitreten in Raum ${code}`,
    qrHint: 'Mit der Kamera scannen oder den Code unter „Raum beitreten“ eingeben.',
    close: 'Schließen',
    players: (n: number) => `Spieler (${n}/${MAX_PLAYERS})`,
    host: 'Host',
    you: 'Du',
    offline: 'Verbindung weg …',
    hostOnly: 'Nur der Host kann die Einstellungen ändern.',
    on: 'An',
    off: 'Aus',
    needMore: 'Warte auf mindestens eine weitere Person.',
    waitingForHost: (name: string) => `Warte, bis ${name} das Spiel startet …`,
    leave: 'Raum verlassen',
    confirmLeave: 'Du verlässt den Raum. Einem laufenden Spiel kannst du danach nicht wieder beitreten.',
    confirmLeaveButton: 'Verlassen',
    stay: 'Bleiben',
    // Round
    waitingFor: (names: string[]) => `Warte auf ${listFormat.format(names)} …`,
    submitted: 'Dein Kreis ist abgegeben.',
    out: 'Du bist ausgeschieden und schaust zu.',
    hasSubmitted: 'abgegeben',
    drawing: 'zeichnet noch',
    // Reveal and end
    ready: 'Bereit',
    isReady: 'bereit',
    waitingForOthers: 'Warte auf die anderen …',
    watching: 'Du schaust zu',
    backToLobby: 'Neues Spiel',
    backToLobbyHint: 'Zurück in die Lobby, um die Einstellungen zu ändern',
    hostDecides: (name: string) => `${name} entscheidet, wie es weitergeht.`,
  },
  circle: {
    placeHint: 'Tippe auf den Globus, um deinen Kreis zu setzen',
    radius: 'Radius',
    moveCenter: 'Mittelpunkt verschieben',
    changeRadius: 'Radius ändern',
    /** The button that shrinks the circle to the minimum radius. */
    minRadius: `Kleinster Kreis (${formatKm(MIN_RADIUS_KM)})`,
    /** Badge next to the radius at the minimum and maximum. */
    atMin: 'min',
    atMax: 'max',
    /** Accessible descriptions of the handles' keys. */
    moveCenterKeys: 'Pfeiltasten verschieben den Kreis, mit Umschalt in großen Schritten.',
    changeRadiusKeys: 'Pfeil hoch oder rechts vergrößert, runter oder links verkleinert, mit Umschalt in großen Schritten.',
    /** The globe's accessible name during a turn. */
    globeLabel:
      'Globus. Pfeiltasten drehen ihn, Plus und Minus zoomen, die Eingabetaste setzt den Kreis in die Mitte.',
  },
  howToPlay: {
    title: 'So wird gespielt',
    close: 'Schließen',
    closeSymbol: '✕',
    done: 'Verstanden',
    goal: {
      title: 'Ziel',
      text: [
        'Jede Runde wird ein Ort genannt. Zeichne auf dem Globus einen Kreis, der ihn überlappt – je kleiner, desto besser. Der kleinste Kreis, der trifft, holt den Punkt.',
      ],
    },
    round: {
      title: 'Eine Runde',
      text: [
        'Ihr spielt reihum auf einem Gerät.',
        'Tippe auf den Globus, um den Mittelpunkt deines Kreises zu setzen.',
        `Mit den Griffen verschiebst du den Kreis oder änderst den Radius. Drücke auf „${submit}“, wenn du mit deinem Kreis zufrieden bist. Ist ein Zeitlimit eingestellt, wird dein Kreis automatisch abgegeben, sobald die Zeit abläuft.`,
        'Sobald alle Kreise abgegeben sind, wird ausgewertet.',
      ],
    },
    scoring: {
      title: 'Wertung',
      text: [
        'Es gewinnt der kleinste Kreis, der den Ort überlappt. Sind die kleinsten Treffer gleich groß, bekommen alle einen Punkt.',
      ],
    },
    tip: `Tipp: Kreise sind zwischen ${formatKm(MIN_RADIUS_KM)} und ${formatKm(MAX_RADIUS_KM)} groß. Bist du dir sicher, schrumpft das Zielscheiben-Symbol deinen Kreis auf die kleinste Größe.`,
    online: {
      title: 'Online',
      text: [
        'Online spielt jede Person auf ihrem eigenen Gerät. Wer den Raum erstellt, ist Host: legt die Einstellungen fest und startet das Spiel. Alle zeichnen gleichzeitig. Nach der Auflösung geht es weiter, sobald alle auf „Bereit“ getippt haben.',
      ],
    },
    end: {
      title: 'Spielende',
      text: [
        'Wer zuerst die Zielpunktzahl erreicht, gewinnt. Bei Gleichstand geht es ins Stechen, bis nur noch eine Person übrig bleibt.',
      ],
    },
    /** The scoring illustration. */
    figure: {
      label: 'Beispiel: Drei Kreise um einen Ort',
      winner: 'Kleinster Treffer – holt den Punkt',
      bigger: 'Trifft auch, ist aber größer',
      miss: 'Noch kleiner, aber daneben',
      trophy: '🏆',
    },
  },
  formatKm,
  formatYears,
  /** Map data credits (src/map/dataSources.ts): on the map and, as the map's collapses on phones, the start screen. */
  credits: {
    label: 'Kartendaten:',
    naturalEarth: 'Natural Earth',
    osm: '© OpenStreetMap-Mitwirkende',
  },
  /** MapLibre's own UI strings (only those of the controls and handlers in use). */
  mapLocale: {
    'Map.Title': 'Globus. Pfeiltasten drehen ihn, Plus und Minus zoomen.',
    'Marker.Title': 'Markierung',
    'AttributionControl.ToggleAttribution': 'Quellenangaben ein- oder ausblenden',
    'AttributionControl.MapFeedback': 'Feedback zur Karte',
  },
  /** Dev-only place inspector (`?debug=places`). */
  debugPlaces: {
    search: 'Ort (Name oder ID)',
    loading: 'Orte werden geladen …',
    notFound: 'Kein Ort gefunden',
    count: (n: number) => `${n} Orte`,
    vertices: (n: number) => `${n} Punkte`,
  },
  /**
   * How the page presents itself to search engines, link previews and browsers without JavaScript
   * (src/meta/html.ts writes it into index.html; the share image takes the tagline). English is
   * the language search engines see.
   */
  meta: {
    title: 'Eingekreist – das Geografiespiel, bei dem der kleinste Kreis gewinnt',
    description:
      'Zu klein, und du triffst nicht. Zu groß, und jemand Mutigeres gewinnt. Kreise Orte auf dem Globus ein, gegen deine Freunde. Kostenlos, ohne Anmeldung.',
    /** None in German yet. */
    tagline: null as string | null,
    /** The share image's line under the tagline (the image is English for now). */
    imageCaption: `Kostenloses Geografiespiel · ${MIN_PLAYERS}–${MAX_PLAYERS} Spieler`,
    imageAlt: 'Vier Kreise um Dänemark auf dem Globus, einer verfehlt',
    noscript: 'Eingekreist braucht JavaScript.',
  },
  categories: {
    country: { label: 'Land', plural: 'Länder' },
    city: { label: 'Stadt', plural: 'Städte' },
    island: { label: 'Insel', plural: 'Inseln' },
    landscape: { label: 'Landschaft', plural: 'Landschaften' },
    water: { label: 'Gewässer', plural: 'Gewässer' },
    landmark: { label: 'Sehenswürdigkeit', plural: 'Sehenswürdigkeiten' },
    event: { label: 'Ereignis', plural: 'Ereignisse' },
  } satisfies Record<Category, { label: string; plural: string }>,
}

export type Strings = typeof de
