import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { decodePlaces, type PlaceFile } from '../../src/data/placeCodec'
import { loadPlaces } from '../../src/data/places'
import { type Circle, type LngLat, type Place, type PlaceInfo } from '../../src/game/types'
import { circleHits } from '../../src/geo/hitTest'
import { english, englishInfo } from './list/en'
import { placeSources } from './list/index'
import { PLACES_FILE } from './output'
import { formatReport, infoErrors, loadGlobe, makeGlobe, validatePlaces, yearsErrors } from './validate'

const json = readFileSync(PLACES_FILE, 'utf8')
const places = decodePlaces(JSON.parse(json) as PlaceFile)
const byId = new Map(places.map((p) => [p.id, p]))

function place(id: string): Place {
  const p = byId.get(id)
  if (!p) throw new Error(`no place ${id}`)
  return p
}

const hits = (id: string, center: LngLat, radiusKm: number) =>
  circleHits({ center, radiusKm } satisfies Circle, place(id).geometry)

describe('place dataset', () => {
  it('passes validation, including the checks against the globe', () => {
    const report = validatePlaces(places, json, loadGlobe())
    expect(report.errors, formatReport(report)).toEqual([])
  })

  it('rejects a ring that wraps around the antimeridian instead of being cut', () => {
    const wrapped: Place = {
      id: 'wrapped',
      name: { de: 'Kaputt', en: 'Broken' },
      category: 'landmark',
      geometry: { type: 'Polygon', coordinates: [[[179.9, 0], [-179.9, 0], [-179.9, 1], [179.9, 0]]] },
    }
    expect(validatePlaces([wrapped], '').errors).toContain('wrapped: edge across the antimeridian at -179.9,0')
  })

  it('has English names only for places in the list, with qualifiers only where German has one', () => {
    const sources = new Map(placeSources.map((p) => [p.id, p]))
    for (const [id, translation] of Object.entries(english)) {
      const src = sources.get(id)
      expect(src, `english["${id}"] has no place`).toBeDefined()
      expect(typeof translation === 'object', `english["${id}"] qualifier`).toBe(src?.qualifier !== undefined)
    }
  })

  it('requires a name in every language, unambiguous within the category', () => {
    const geometry: Place['geometry'] = { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] }
    const errors = validatePlaces(
      [
        { id: 'a', name: { de: 'Georgia', en: '' }, category: 'country', geometry },
        { id: 'b', name: { de: 'Georgien', en: 'Georgia' }, category: 'country', geometry },
        { id: 'c', name: { de: 'Georgia', en: 'Georgia' }, category: 'country', geometry },
        { id: 'd', name: { de: 'Paris', en: 'Paris' }, qualifier: { de: 'Texas', en: ' ' }, category: 'city', geometry },
      ],
      '',
    ).errors
    expect(errors).toEqual(
      expect.arrayContaining([
        'a: no en name',
        'c: de name "Georgia" is ambiguous in its category; add a qualifier',
        'c: en name "Georgia" is ambiguous in its category; add a qualifier',
        'd: no en qualifier',
      ]),
    )
    expect(errors.filter((e) => e.startsWith('b:') && /name|qualifier/.test(e))).toEqual([])
  })

  describe('place info', () => {
    const geometry: Place['geometry'] = { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] }
    const info = (de: string, en = 'One sentence.', wiki: PlaceInfo['wiki'] = { en: 'Article' }): PlaceInfo => ({
      summary: { de, en },
      wiki,
    })
    const place = (id: string, category: Place['category'], i?: PlaceInfo): Place => ({
      id,
      name: { de: id, en: id },
      category,
      ...(i && { info: i }),
      geometry,
    })

    it('is optional for landscapes and waters, but checked the same', () => {
      for (const category of ['landscape', 'water'] as const) {
        expect(infoErrors(place('a', category))).toEqual([])
        expect(infoErrors(place('a', category, info('Ein Satz.')))).toEqual([])
        expect(infoErrors(place('a', category, info('Ohne Punkt')))).toEqual(['de summary is not one sentence'])
      }
    })

    it('belongs to every landmark and event, and never to a country, city or island', () => {
      expect(infoErrors(place('tower', 'landmark'))).toEqual(['landmark without info'])
      expect(infoErrors(place('paris', 'city', info('Ein Satz.')))).toEqual(['info on a city'])
      expect(infoErrors(place('moon-landing', 'event'))).toEqual(['event without info'])
      expect(infoErrors(place('moon-landing', 'event', info('Ein Satz.')))).toEqual([])
      expect(infoErrors(place('paris', 'city'))).toEqual([])
    })

    it('is one sentence of at most 25 words in every language', () => {
      const long = Array.from({ length: 26 }, () => 'Wort').join(' ') + '.'
      expect(infoErrors(place('a', 'landmark', info(long)))).toEqual(['de summary has 26 words > 25'])
      expect(infoErrors(place('b', 'landmark', info('Zwei Sätze. Das ist zu viel.')))).toEqual(['de summary is not one sentence'])
      expect(infoErrors(place('c', 'landmark', info('Ohne Punkt')))).toEqual(['de summary is not one sentence'])
      expect(infoErrors(place('d', 'landmark', info('Ein Satz.', ' ')))).toEqual(['no en summary'])
    })

    it('allows ordinals, Roman numerals and „St.“ inside the sentence', () => {
      const ok = info('Schloss Ludwigs II. aus dem 19. Jahrhundert.', 'Arch in St. Louis, built in Washington, D.C. style.')
      expect(infoErrors(place('a', 'landmark', ok))).toEqual([])
    })

    it('needs an English article; other languages may have none', () => {
      expect(infoErrors(place('a', 'landmark', info('Ein Satz.', 'A sentence.', { en: '' })))).toEqual([
        'no English Wikipedia article',
      ])
      expect(infoErrors(place('b', 'landmark', info('Ein Satz.', 'A sentence.', { de: ' ', en: 'A' })))).toEqual([
        'empty de Wikipedia article',
      ])
    })

    it('has English text only for places with a German one', () => {
      const withInfo = new Set(placeSources.filter((p) => p.info).map((p) => p.id))
      expect(Object.keys(englishInfo).filter((id) => !withInfo.has(id))).toEqual([])
    })
  })

  describe('event years', () => {
    const errors = (years?: Place['years'], category: Place['category'] = 'event') =>
      yearsErrors({
        id: 'a',
        name: { de: 'a', en: 'a' },
        category,
        ...(years && { years }),
        geometry: { type: 'Polygon', coordinates: [] },
      })

    it('belong to every event and to nothing else', () => {
      expect(errors()).toEqual(['event without years'])
      expect(errors({ from: 1968 })).toEqual([])
      expect(errors({ from: 1968 }, 'landmark')).toEqual(['years on a landmark'])
      expect(errors(undefined, 'landmark')).toEqual([])
    })

    it('are whole years in order, at most 5 apart, without a year 0', () => {
      expect(errors({ from: -44 })).toEqual([])
      expect(errors({ from: 1941, to: 1944 })).toEqual([])
      expect(errors({ from: 0 })).toEqual(['impossible years 0–0'])
      expect(errors({ from: 1968.5 })).toEqual(['impossible years 1968.5–1968.5'])
      expect(errors({ from: 1944, to: 1941 })).toEqual(['years 1944–1941 are not a range'])
      expect(errors({ from: 1914, to: 1920 })).toEqual(['lasts 6 years > 5'])
    })
  })

  describe('visibility on the globe', () => {
    const square = (w: number, s: number, size: number) => [
      [[w, s], [w + size, s], [w + size, s + size], [w, s + size], [w, s]],
    ]
    // One continent from 0° to 10°.
    const globe = makeGlobe([square(0, 0, 10)], ['sea', 'slivers'], ['wreck'])
    const place = (id: string, category: Place['category'], polygons: number[][][][]): Place => ({
      id,
      name: { de: id, en: id },
      category,
      geometry: { type: 'MultiPolygon', coordinates: polygons },
    })
    const errors = (p: Place) =>
      validatePlaces([p], '', globe).errors.filter((e) => !/places, expected|without (info|years)/.test(e))

    it('rejects a land place that does not touch the drawn land', () => {
      expect(errors(place('cape', 'landmark', [square(10.5, 5, 0.2)]))).toEqual([
        'cape: does not touch the land drawn on the globe',
      ])
    })

    it('lets only events marked as at sea lie off the drawn land, and those must', () => {
      expect(errors(place('wreck', 'event', [square(30, 5, 0.2)]))).toEqual([])
      expect(errors(place('wreck', 'event', [square(5, 5, 0.2)]))).toEqual(['wreck: marked as at sea, but touches land'])
      expect(errors(place('lost', 'event', [square(30, 5, 0.2)]))).toEqual(['lost: does not touch the land drawn on the globe'])
    })

    it('accepts a land place that only partly lies on land, or contains a whole island', () => {
      expect(errors(place('coast', 'landmark', [square(9.9, 5, 0.2)]))).toEqual([])
      expect(errors(place('around', 'island', [square(-1, -1, 12)]))).toEqual([])
    })

    it('rejects a sea made of slivers, but not one coherent shape', () => {
      expect(errors(place('slivers', 'water', [square(20, 0, 1), square(22, 0, 1), square(24, 0, 1)]))).toEqual([
        'slivers: fragmented: largest part holds only 33% of the area',
      ])
      expect(errors(place('sea', 'water', [square(20, 0, 3), square(24, 0, 1)]))).toEqual([])
    })

    it('does not require water places to touch land', () => {
      expect(errors(place('lake', 'water', [square(20, 0, 1)]))).toEqual([])
    })
  })

  it('loads through loadPlaces', async () => {
    // The codec round trip itself is covered in placeCodec.test.ts.
    expect((await loadPlaces()).map((p) => p.id)).toEqual(places.map((p) => p.id))
  })
})

describe('hit test on real places', () => {
  it('finds the replacement places', () => {
    expect(hits('times-square', [-73.9855, 40.758], 1)).toBe(true)
    // Between Helsingør and Helsingborg
    expect(hits('oresund', [12.65, 56.04], 1)).toBe(true)
    // The strait off Punta Arenas
    expect(hits('strait-of-magellan', [-70.6, -53.3], 1)).toBe(true)
    // Its outline follows the coast: Tierra del Fuego's interior doesn't count
    expect(hits('strait-of-magellan', [-69, -54], 1)).toBe(false)
  })

  it('counts overseas departments as part of their country', () => {
    // Saint-Denis, Réunion
    expect(hits('france', [55.45, -20.88], 1)).toBe(true)
  })

  it('does not count dependencies with their own status', () => {
    // Nuuk, Greenland: far from any part of Denmark
    expect(hits('denmark', [-51.72, 64.18], 100)).toBe(false)
    expect(hits('greenland', [-51.72, 64.18], 1)).toBe(true)
  })

  it('handles Fiji on both sides of the antimeridian', () => {
    // Taveuni, just either side of 180°
    expect(hits('fiji', [179.96, -16.95], 1)).toBe(true)
    expect(hits('fiji', [-179.9, -16.8], 1)).toBe(true)
    // In the open sea on the seam; only a circle large enough reaches the islands
    expect(hits('fiji', [180, -14.5], 1)).toBe(false)
    expect(hits('fiji', [180, -14.5], 200)).toBe(true)
  })

  it('counts exclaves', () => {
    expect(hits('angola', [12.2, -5.55], 1)).toBe(true) // Cabinda
  })

  it('measures the distance to the nearest border', () => {
    // Basel city centre, about 3 km from the German border
    expect(hits('germany', [7.588, 47.558], 1)).toBe(false)
    expect(hits('germany', [7.588, 47.558], 6)).toBe(true)
  })

  it('finds tiny countries', () => {
    expect(hits('vatican-city', [12.4534, 41.9022], 1)).toBe(true) // St. Peter's
    expect(hits('monaco', [7.42, 43.735], 1)).toBe(true)
  })

  it('uses city boundaries', () => {
    expect(hits('berlin', [13.405, 52.52], 1)).toBe(true)
    expect(hits('berlin', [11.576, 48.137], 100)).toBe(false) // Munich
    // Tokyo without its Pacific islands: Hachijō-jima is far from the city
    expect(hits('tokyo', [139.78, 33.11], 50)).toBe(false)
    // Clipped to land: the Java Sea off Jakarta and the Hauraki Gulf don't count
    expect(hits('jakarta', [106.6, -5.5], 1)).toBe(false)
    expect(hits('auckland', [175.0, -36.5], 1)).toBe(false)
  })

  it('finds the cities and sights added later, not their wider regions', () => {
    expect(hits('kazan', [49.106, 55.797], 1)).toBe(true)
    expect(hits('sarajevo', [18.413, 43.856], 1)).toBe(true)
    expect(hits('anchorage', [-149.9, 61.218], 1)).toBe(true)
    expect(hits('turin', [7.686, 45.07], 1)).toBe(true)
    expect(hits('turin', [7.32, 45.14], 5)).toBe(false) // Susa Valley, in the metropolitan city only
    expect(hits('samarkand', [66.975, 39.655], 1)).toBe(true)
    expect(hits('novosibirsk', [82.92, 55.03], 1)).toBe(true)
    expect(hits('palermo', [13.361, 38.116], 1)).toBe(true)
    expect(hits('palermo', [13.98, 38.02], 5)).toBe(false) // Cefalù area, in the metropolitan city only
    expect(hits('yangon', [96.158, 16.775], 1)).toBe(true) // Sule Pagoda
    expect(hits('guayaquil', [-79.93, -2.19], 1)).toBe(true)
    // Durán, across the river. (Right at the east bank, -79.865, -2.167, the globe draws land that
    // Guayaquil's own OSM boundary covers, so that counts.)
    expect(hits('guayaquil', [-79.84, -2.17], 1)).toBe(false)
    // The old town's island isn't drawn on the globe; the mainland parts are close by
    expect(hits('mombasa', [39.679, -4.062], 3)).toBe(true)
    expect(hits('north-cape', [25.784, 71.17], 1)).toBe(true)
    expect(hits('area-51', [-115.81, 37.235], 1)).toBe(true) // Groom Lake runway
    expect(hits('baikonur', [63.342, 45.92], 1)).toBe(true) // Gagarin's Start
    expect(hits('k2', [86.925, 27.988], 100)).toBe(false) // Mount Everest
  })

  it.each<[string, LngLat]>([
    ['tirana', [19.818, 41.328]],
    ['skopje', [21.431, 41.996]],
    ['chisinau', [28.832, 47.024]],
    ['nicosia', [33.361, 35.17]],
    ['amman', [35.934, 31.953]],
    ['abu-dhabi', [54.37, 24.47]],
    ['muscat', [58.593, 23.613]],
    ['astana', [71.43, 51.128]],
    ['bishkek', [74.604, 42.876]],
    ['vientiane', [102.612, 17.966]],
    ['tripoli', [13.18, 32.89]],
    ['bamako', [-7.99, 12.64]],
    ['abuja', [7.49, 9.057]],
    ['kigali', [30.06, -1.944]],
    ['mogadishu', [45.341, 2.037]],
    ['luanda', [13.235, -8.82]],
    ['windhoek', [17.083, -22.57]],
    ['pretoria', [28.188, -25.746]],
    ['kingston', [-76.793, 17.975]],
    ['port-au-prince', [-72.339, 18.543]],
    ['santo-domingo', [-69.9, 18.475]],
    ['guatemala-city', [-90.513, 14.642]],
    ['san-jose', [-84.08, 9.933]],
    ['asuncion', [-57.63, -25.285]],
    ['podgorica', [19.263, 42.441]],
    ['pristina', [21.165, 42.663]],
    ['sanaa', [44.207, 15.354]],
    ['dushanbe', [68.774, 38.56]],
    ['ashgabat', [58.38, 37.95]],
    ['ouagadougou', [-1.52, 12.371]],
    ['niamey', [2.11, 13.514]],
    ['conakry', [-13.68, 9.54]],
    ['yaounde', [11.517, 3.866]],
    ['ndjamena', [15.05, 12.11]],
    ['brazzaville', [15.28, -4.27]],
    ['gaborone', [25.912, -24.655]],
    ['lusaka', [28.283, -15.416]],
    ['maputo', [32.573, -25.966]],
    ['port-of-spain', [-61.51, 10.655]],
    ['san-salvador', [-89.19, 13.699]],
    ['tegucigalpa', [-87.206, 14.1]],
    ['managua', [-86.27, 12.145]],
    ['georgetown', [-58.16, 6.81]],
    ['paramaribo', [-55.167, 5.825]],
  ])('finds the capital %s at its center', (id, center) => {
    expect(hits(id, center, 1)).toBe(true)
  })

  it.each<[string, LngLat]>([
    ['guadalajara', [-103.349, 20.676]],
    ['monterrey', [-100.31, 25.67]],
    ['cancun', [-86.85, 21.16]],
    ['oaxaca', [-96.725, 17.061]],
    ['antigua-guatemala', [-90.734, 14.557]],
    ['san-juan', [-66.105, 18.466]],
    ['cartagena', [-75.548, 10.423]],
    ['cali', [-76.532, 3.451]],
    ['recife', [-34.877, -8.063]],
    ['manaus', [-60.025, -3.119]],
    ['porto-alegre', [-51.23, -30.033]],
    ['sucre', [-65.26, -19.047]],
    ['arequipa', [-71.537, -16.399]],
    ['valparaiso', [-71.627, -33.046]],
  ])('finds the Latin American city %s at its center', (id, center) => {
    expect(hits(id, center, 1)).toBe(true)
  })

  it('keeps the new Latin American places to their outlines', () => {
    expect(hits('cartagena', [-75.75, 10.18], 3)).toBe(false) // Islas del Rosario
    expect(hits('valparaiso', [-80.08, -26.29], 20)).toBe(false) // San Félix, far offshore
    expect(hits('arequipa', [-71.6, -16.05], 5)).toBe(false) // Yura, in the province only
    expect(hits('arequipa', [-71.565, -16.36], 1)).toBe(true) // Cerro Colorado, a merged district
    expect(hits('torres-del-paine', [-72.97, -50.94], 1)).toBe(true) // the towers
    expect(hits('vinicunca', [-71.3033, -13.8697], 1)).toBe(true)
    expect(hits('copacabana', [-43.1806, -22.9719], 1)).toBe(true)
    expect(hits('rio-de-la-plata', [-57.5, -35.0], 1)).toBe(true)
  })

  it.each<[string, LngLat]>([
    ['sapporo', [141.354, 43.062]],
    ['xian', [108.94, 34.26]],
    ['lhasa', [91.117, 29.658]], // the Potala Palace
    ['ho-chi-minh-city', [106.7, 10.776]],
    ['chennai', [80.27, 13.083]],
    ['kuwait-city', [47.978, 29.376]],
    ['male', [73.509, 4.175]],
    ['abidjan', [-4.017, 5.32]],
    ['freetown', [-13.23, 8.484]],
    ['nouakchott', [-15.978, 18.086]],
    ['djibouti-city', [43.145, 11.588]],
    ['durban', [31.022, -29.859]],
    ['atlanta', [-84.388, 33.749]],
    ['honolulu', [-157.858, 21.307]],
    ['calgary', [-114.07, 51.045]],
    ['nuuk', [-51.694, 64.181]],
    ['nassau', [-77.345, 25.06]],
    ['iquitos', [-73.25, -3.749]],
    ['salvador', [-38.51, -12.971]],
    ['perth', [115.861, -31.952]],
    ['christchurch', [172.636, -43.532]],
    ['port-moresby', [147.18, -9.444]],
    ['port-louis', [57.502, -20.162]],
    ['liverpool', [-2.983, 53.408]],
    ['glasgow', [-4.251, 55.861]],
    ['cardiff', [-3.179, 51.481]],
    ['belfast', [-5.93, 54.597]],
    ['the-hague', [4.3, 52.08]],
    ['antwerp', [4.402, 51.219]],
    ['bruges', [3.225, 51.209]],
    ['toulouse', [1.444, 43.604]],
    ['nice', [7.262, 43.703]],
    ['strasbourg', [7.75, 48.584]],
    ['granada', [-3.599, 37.177]],
    ['malaga', [-4.421, 36.721]],
    ['genoa', [8.934, 44.407]],
    ['bologna', [11.343, 44.494]],
    ['bergen', [5.324, 60.393]],
    ['gothenburg', [11.967, 57.707]],
    ['wroclaw', [17.032, 51.11]],
    ['split', [16.44, 43.508]],
    ['kharkiv', [36.231, 49.993]],
    ['sochi', [39.723, 43.585]],
    ['san-diego', [-117.161, 32.716]],
    ['detroit', [-83.046, 42.331]],
    ['orlando', [-81.379, 28.538]],
    ['phoenix', [-112.074, 33.448]],
    ['nashville', [-86.781, 36.163]],
    ['tijuana', [-117.038, 32.515]],
    ['acapulco', [-99.886, 16.853]],
    ['yokohama', [139.638, 35.444]],
    ['hiroshima', [132.455, 34.385]],
    ['nagasaki', [129.873, 32.75]],
    ['wuhan', [114.305, 30.593]],
    ['chengdu', [104.066, 30.573]],
    ['macau', [113.543, 22.199]],
    ['shenzhen', [114.058, 22.543]],
    ['guangzhou', [113.264, 23.129]],
    ['hyderabad', [78.474, 17.385]],
    ['jaipur', [75.787, 26.912]],
    ['luxor', [32.64, 25.687]],
    ['zanzibar-city', [39.19, -6.162]],
    ['puerto-vallarta', [-105.23, 20.653]],
  ])('finds the city %s at its center', (id, center) => {
    expect(hits(id, center, 1)).toBe(true)
  })

  it('keeps the new cities to their outlines', () => {
    expect(hits('ho-chi-minh-city', [106.606, 8.69], 5)).toBe(false) // Côn Sơn, far offshore
    expect(hits('kuwait-city', [48.33, 29.44], 3)).toBe(false) // Failaka
    expect(hits('honolulu', [-177.37, 28.21], 20)).toBe(false) // Midway, Northwestern Hawaiian Islands
    expect(hits('perth', [115.75, -32.055], 1)).toBe(true) // Fremantle, a merged LGA
    expect(hits('perth', [115.72, -32.53], 2)).toBe(false) // Mandurah, outside the metro area
    expect(hits('abidjan', [-4.0, 5.27], 1)).toBe(true) // Treichville and Marcory
    expect(hits('xian', [108.94, 34.07], 3)).toBe(false) // Chang’an, outside the central districts
    expect(hits('tijuana', [-117.245, 32.405], 2)).toBe(false) // Coronado Islands
  })

  describe('fitted to the coast drawn on the globe', () => {
    // Points on drawn land that OSM calls sea: the globe's coast lies further out than OSM's.
    it('fills the strip between OSM coast and drawn coast', () => {
      expect(hits('valparaiso', [-71.6935, -33.093], 0.1)).toBe(true)
      expect(hits('cartagena', [-75.56, 10.424], 0.1)).toBe(true)
    })

    it('gives that strip to the neighbour it lies in front of', () => {
      // Santa Monica's beach: nearer to Santa Monica than to Los Angeles on either side
      expect(hits('los-angeles', [-118.508, 34.016], 0.5)).toBe(false)
    })

    it('keeps land OSM gives to someone else out, unincorporated land too', () => {
      expect(hits('vancouver', [-123.234, 49.266], 0.1)).toBe(false) // the UBC lands
    })

    it('keeps islands of its own that simplifying dropped', () => {
      expect(hits('luanda', [13.228, -8.79], 0.05)).toBe(true) // Ilha de Luanda
    })

    it('makes Montreal the whole island, towns that left the city included', () => {
      expect(hits('montreal', [-73.598, 45.484], 0.1)).toBe(true) // Westmount
      expect(hits('montreal', [-73.83, 45.47], 0.1)).toBe(true) // Pointe-Claire
    })
  })

  it('keeps capitals apart from their provinces', () => {
    expect(hits('nicosia', [33.364, 35.2], 1)).toBe(true) // the northern half of the divided city
    expect(hits('abu-dhabi', [55.76, 24.21], 50)).toBe(false) // Al Ain, in the emirate only
    expect(hits('muscat', [58.92, 23.26], 5)).toBe(false) // Qurayyat, in the governorate only
    expect(hits('vientiane', [102.45, 18.5], 20)).toBe(false) // Vientiane Province
    expect(hits('abuja', [7.08, 8.94], 1)).toBe(false) // Gwagwalada, in the capital territory only
    expect(hits('luanda', [13.37, -8.9], 1)).toBe(false) // Viana, in the province only
    expect(hits('maputo', [32.94, -26.02], 10)).toBe(false) // Inhaca, an island offshore
    expect(hits('sanaa', [43.89, 15.17], 5)).toBe(false) // western Sanaa Governorate
    expect(hits('san-salvador', [-89.1, 13.95], 5)).toBe(false) // northern San Salvador department
  })

  it('buffers rivers', () => {
    // Cologne Cathedral, ~400 m from the Rhine
    expect(hits('rhine', [6.9583, 50.9413], 1)).toBe(true)
    expect(hits('nile', [31.2357, 30.0444], 1)).toBe(true) // Cairo
    // Canals come from the same Natural Earth layer
    expect(hits('panama-canal', [-79.9205, 9.2717], 1)).toBe(true) // Gatún Locks
    expect(hits('panama-canal', [-79.5913, 9.0168], 1)).toBe(true) // Miraflores Locks
  })

  it('gives natural areas their real outline instead of a circle', () => {
    expect(hits('salar-de-uyuni', [-67.49, -20.13], 1)).toBe(true)
    expect(hits('salar-de-uyuni', [-68.05, -20.3], 1)).toBe(true) // the western salt flat, ~60 km from the middle
    expect(hits('salar-de-uyuni', [-66.82, -20.46], 1)).toBe(false) // the town of Uyuni, ~20 km off the salt
    expect(hits('perito-moreno', [-73.2, -50.57], 1)).toBe(true) // up the glacier
    expect(hits('perito-moreno', [-72.27, -50.34], 20)).toBe(false) // El Calafate
    expect(hits('ngorongoro', [35.588, -3.1618], 1)).toBe(true) // the crater floor
    expect(hits('ngorongoro', [35.35, -2.99], 5)).toBe(false) // Olduvai Gorge, in the conservation area only
  })

  it('buffers landmarks', () => {
    // The Louvre is ~3.2 km from the Eiffel Tower, whose buffer is 1 km
    expect(hits('eiffel-tower', [2.3376, 48.8606], 1.5)).toBe(false)
    expect(hits('eiffel-tower', [2.3376, 48.8606], 3)).toBe(true)
  })

  it('merges several Natural Earth features into one place', () => {
    // The Adriatic belongs to the Mediterranean
    expect(hits('mediterranean-sea', [15, 43], 1)).toBe(true)
    expect(hits('baltic-sea', [21, 63], 1)).toBe(true) // Gulf of Bothnia
  })

  it('uses Natural Earth outlines for fuzzy places', () => {
    expect(hits('sahara', [10, 25], 1)).toBe(true)
    expect(hits('sahara', [10, 50], 500)).toBe(false)
    // Island groups include their outliers (Darwin Island, Galápagos)
    expect(hits('galapagos', [-92.0, 1.67], 2)).toBe(true)
  })
})
