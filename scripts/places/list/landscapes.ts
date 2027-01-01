import type { Entry } from '../types.ts'
import { at } from './point.ts'

/**
 * Landscapes: Natural Earth geography region polygons, by their NE `NAME`. These outlines
 * are generalized by nature (where exactly do the Alps end?); the NE outline counts.
 *
 * Single mountains are a point plus a buffer; natural areas that NE lacks use an OSM outline where
 * there is a good one. Some have an info like the landmarks (see `landmarks.ts`), the others don't yet (#61).
 */
const region = (id: string, name: string, ...names: string[]): Entry => ({
  id,
  name,
  source: { kind: 'region', names },
})

export const landscapes: Entry[] = [
  // Deserts
  region('sahara', 'Sahara', 'SAHARA'),
  region('gobi', 'Gobi', 'GOBI DESERT'),
  region('kalahari', 'Kalahari', 'KALAHARI DESERT'),
  region('namib', 'Namib', 'NAMIB DESERT'),
  region('atacama', 'Atacama', 'DESIERTO DE ATACAMA'),
  region('rub-al-khali', 'Rub al-Chali', 'RUB’ AL KHALI'),
  region('taklamakan', 'Taklamakan', 'TAKLIMAKAN DESERT'),
  region('great-victoria-desert', 'Große Victoria-Wüste', 'GREAT VICTORIA DESERT'),
  region('sonoran-desert', 'Sonora-Wüste', 'SONORAN DESERT'),
  region('thar', 'Thar', 'THAR DESERT'),
  region('karakum', 'Karakum', 'GARAGUM DESERT'),
  // Mountain ranges
  region('alps', 'Alpen', 'ALPS'),
  region('pyrenees', 'Pyrenäen', 'PYRENEES'),
  region('carpathians', 'Karpaten', 'CARPATHIAN MOUNTAINS'),
  region('apennines', 'Apennin', 'APPENNINI'),
  region('caucasus', 'Kaukasus', 'CAUCASUS MTS.'),
  region('ural', 'Ural', 'URAL MOUNTAINS'),
  region('scandinavian-mountains', 'Skandinavisches Gebirge', 'KJØLEN MOUNTAINS'),
  region('harz', 'Harz', 'Harz'),
  region('ore-mountains', 'Erzgebirge', 'Erzgebirge'),
  region('vosges', 'Vogesen', 'Vosges'),
  region('ardennes', 'Ardennen', 'Ardennes'),
  region('tatra', 'Tatra', 'Tatra Mts.'),
  region('himalayas', 'Himalaya', 'HIMALAYAS'),
  region('hindu-kush', 'Hindukusch', 'HINDU KUSH'),
  region('karakoram', 'Karakorum', 'KARAKORAM RA.'),
  region('pamir', 'Pamir', 'PAMIRS'),
  region('tian-shan', 'Tian Shan', 'TIAN SHAN'),
  region('altai', 'Altai', 'ALTAY MOUNTAINS'),
  region('andes', 'Anden', 'ANDES'),
  region('rocky-mountains', 'Rocky Mountains', 'ROCKY MOUNTAINS'),
  region('appalachians', 'Appalachen', 'APPALACHIAN MTS.'),
  region('atlas', 'Atlas', 'ATLAS MOUNTAINS'),
  region('drakensberg', 'Drakensberge', 'DRAKENSBERG'),
  region('great-dividing-range', 'Great Dividing Range', 'GREAT DIVIDING RANGE'),
  region('southern-alps', 'Neuseeländische Alpen', 'SOUTHERN ALPS'),
  // Plains, plateaus, basins, wetlands
  region('tibetan-plateau', 'Hochland von Tibet', 'PLATEAU OF TIBET'),
  region('deccan', 'Dekkan', 'DECCAN PLATEAU'),
  region('amazon-basin', 'Amazonasbecken', 'AMAZON BASIN'),
  region('congo-basin', 'Kongobecken', 'CONGO BASIN'),
  region('great-plains', 'Great Plains', 'GREAT PLAINS'),
  region('pampas', 'Pampa', 'PAMPAS'),
  region('gran-chaco', 'Gran Chaco', 'GRAN CHACO'),
  region('pantanal', 'Pantanal', 'PANTANAL'),
  // Natural Earth has no outline for it; the national park's OSM boundary
  { id: 'torres-del-paine', name: 'Torres del Paine', source: { kind: 'osm', relations: [2622290] } },
  region('sahel', 'Sahel', 'SAHEL'),
  region('serengeti', 'Serengeti', 'Serengeti Plains'),
  region('great-rift-valley', 'Großer Afrikanischer Grabenbruch', 'GREAT RIFT VALLEY'),
  region('grand-canyon', 'Grand Canyon', 'Grand Canyon'),
  // Regions and peninsulas
  region('siberia', 'Sibirien', 'SIBERIA'),
  region('patagonia', 'Patagonien', 'PATAGONIA'),
  region('lapland', 'Lappland', 'LAPLAND'),
  region('anatolia', 'Anatolien', 'ANATOLIA'),
  region('mesopotamia', 'Mesopotamien', 'Mesopotamia'),
  region('scandinavia', 'Skandinavien', 'SCANDINAVIA'),
  region('iberian-peninsula', 'Iberische Halbinsel', 'PENÍNSULA IBÉRICA'),
  region('balkan-peninsula', 'Balkanhalbinsel', 'BALKAN PEN.'),
  region('arabian-peninsula', 'Arabische Halbinsel', 'ARABIAN PENINSULA'),
  region('jutland', 'Jütland', 'JUTLAND'),
  region('crimea', 'Krim', 'CRIMEA'),
  region('kamchatka', 'Kamtschatka', 'KAMCHATKA PENINSULA'),
  region('yucatan', 'Yucatán', 'PEN. DE YUCATÁN'),
  region('baja-california', 'Niederkalifornien', 'BAJA CALIFORNIA'),
  region('brittany', 'Bretagne', 'Bretagne'),
  region('massif-central', 'Zentralmassiv', 'Massif Central'),
  // Deltas
  region('nile-delta', 'Nildelta', 'Nile Delta'),
  region('danube-delta', 'Donaudelta', 'Danube Delta'),
  region('mekong-delta', 'Mekongdelta', 'Mekong Delta'),
  // Mountains and rocks: the peak plus a buffer
  at('zugspitze', 'Zugspitze', [10.9863, 47.4211], {
    summary: 'Mit 2962 Metern der höchste Berg Deutschlands, an der Grenze zu Österreich im Wettersteingebirge.',
    wiki: 'Zugspitze',
  }, 2),
  at('matterhorn', 'Matterhorn', [7.6586, 45.9763], {
    summary: 'Fast pyramidenförmiger, 4478 Meter hoher Gipfel an der Grenze zwischen der Schweiz und Italien, 1865 erstmals bestiegen.',
    wiki: 'Matterhorn',
  }, 2),
  at('mont-blanc', 'Mont Blanc', [6.8652, 45.8326], {
    summary: 'Mit rund 4800 Metern der höchste Berg der Alpen, an der Grenze zwischen Frankreich und Italien.',
    wiki: 'Mont Blanc',
  }, 2),
  at('vesuvius', 'Vesuv', [14.426, 40.821], {
    summary: 'Aktiver Vulkan über dem Golf von Neapel, dessen Ausbruch im Jahr 79 Pompeji und Herculaneum verschüttete.',
    wiki: 'Vesuv',
  }, 2),
  at('etna', 'Ätna', [14.9934, 37.751], {
    summary: 'Größter aktiver Vulkan Europas auf Sizilien, rund 3300 Meter hoch und einer der aktivsten Vulkane der Welt.',
    wiki: 'Ätna',
  }, 3),
  at('mount-olympus', 'Olymp', [22.3583, 40.0856], {
    summary: 'Mit 2918 Metern der höchste Berg Griechenlands, in der Mythologie Sitz der Götter um Zeus.',
    wiki: 'Olymp',
  }, 3),
  at('elbrus', 'Elbrus', [42.4396, 43.3499], {
    summary: 'Erloschener Vulkan im Kaukasus und mit 5642 Metern der höchste Berg Europas.',
    wiki: 'Elbrus',
  }, 3),
  at('rock-of-gibraltar', 'Felsen von Gibraltar', [-5.3415, 36.144], {
    summary: 'Kalksteinfelsen an der Südspitze der Iberischen Halbinsel, britisches Überseegebiet und Heimat freilebender Berberaffen.',
    wiki: 'Felsen von Gibraltar',
  }),
  at('mount-ararat', 'Ararat', [44.2983, 39.7016], {
    summary: 'Schneebedeckter Vulkan im Osten der Türkei, 5137 Meter hoch, nach der Bibel Landeplatz der Arche Noah.',
    wiki: 'Ararat',
  }, 5),
  at('mount-everest', 'Mount Everest', [86.925, 27.9881], {
    summary: 'Mit 8849 Metern der höchste Berg der Erde, im Himalaya an der Grenze zwischen Nepal und China, 1953 erstbestiegen.',
    wiki: 'Mount Everest',
  }, 3),
  at('k2', 'K2', [76.5133, 35.8808], {
    summary: 'Mit 8611 Metern der zweithöchste Berg der Erde, im Karakorum zwischen Pakistan und China und gefürchtet schwer zu besteigen.',
    wiki: 'K2',
  }, 3),
  at('mount-fuji', 'Fuji', [138.7274, 35.3606], {
    summary: 'Ebenmäßiger Vulkankegel und mit 3776 Metern höchster Berg Japans, heiliger Berg und Motiv unzähliger Kunstwerke.',
    wiki: 'Fuji (Vulkan)',
  }, 3),
  at('puncak-jaya', 'Puncak Jaya', [137.1583, -4.0789], {
    summary: 'Mit 4884 Metern höchster Berg Ozeaniens und der höchste Inselberg der Erde, auf Neuguinea in Indonesien.',
    wiki: 'Puncak Jaya',
  }, 3),
  at('kilimanjaro', 'Kilimandscharo', [37.3556, -3.0674], {
    summary: 'Freistehendes Vulkanmassiv in Tansania mit Gletschern nahe dem Äquator, mit 5895 Metern der höchste Berg Afrikas.',
    wiki: 'Kilimandscharo',
  }, 8),
  at('table-mountain', 'Tafelberg', [18.4039, -33.9628], {
    summary: 'Flacher Tafelberg über Kapstadt, über den oft eine Wolkendecke als Tischtuch fließt.',
    wiki: 'Tafelberg (Südafrika)',
  }, 2),
  at('denali', 'Denali', [-151.0074, 63.0692], {
    summary: 'Mit 6190 Metern der höchste Berg Nordamerikas, in Alaska.',
    wiki: 'Denali',
  }, 5),
  at('half-dome', 'Half Dome', [-119.5332, 37.746], {
    summary: 'Granitkuppel im Yosemite-Nationalpark, deren eine Seite als fast senkrechte Wand abbricht, Ziel für Kletterer.',
    wiki: 'Half Dome',
  }, 2),
  at('popocatepetl', 'Popocatépetl', [-98.6234, 19.0234], {
    summary: 'Aktiver Vulkan rund 70 Kilometer südöstlich von Mexiko-Stadt, mit 5426 Metern der zweithöchste Berg Mexikos.',
    wiki: 'Popocatépetl',
  }, 3),
  at('aconcagua', 'Aconcagua', [-70.0109, -32.6532], {
    summary: 'Mit 6961 Metern der höchste Berg Amerikas, in den argentinischen Anden.',
    wiki: 'Aconcagua',
  }, 3),
  at('sugarloaf-mountain', 'Zuckerhut', [-43.1566, -22.9486], {
    summary: 'Granitkegel an der Einfahrt der Guanabara-Bucht in Rio de Janeiro, per Seilbahn erreichbar.',
    wiki: 'Zuckerhut (Felsen)',
  }),
  at('vinicunca', 'Vinicunca', [-71.3033, -13.8697], {
    summary: 'Regenbogenberg in den Anden Perus, dessen Hänge durch Mineralien in Streifen von Rot bis Türkis gefärbt sind.',
    wiki: 'Vinicunca',
  }, 2),
  at('uluru', 'Uluru', [131.0369, -25.3444], {
    summary: 'Gewaltiger Sandsteinmonolith im Herzen Australiens, heiliger Ort der Anangu, der bei Sonnenuntergang rot leuchtet.',
    wiki: 'Uluru',
  }, 3),
  at('kosciuszko', 'Mount Kosciuszko', [148.2636, -36.4559], {
    summary: 'Mit 2228 Metern der höchste Berg des australischen Festlands, in den Snowy Mountains.',
    wiki: 'Mount Kosciuszko',
  }, 3),
  at('mount-vinson', 'Mount Vinson', [-85.6172, -78.5254], {
    summary: 'Mit 4892 Metern der höchste Berg der Antarktis, im Ellsworthgebirge, erst 1966 erstbestiegen.',
    wiki: 'Vinson-Massiv',
  }, 3),
  // Single natural areas
  {
    id: 'salar-de-uyuni',
    name: 'Salar de Uyuni',
    source: { kind: 'osm', relations: [1769713] },
    info: {
      summary: 'Größte Salzpfanne der Erde im Hochland Boliviens, die nach Regen zum riesigen Spiegel wird.',
      wiki: 'Salar de Uyuni',
    },
  },
  {
    id: 'perito-moreno',
    name: 'Perito-Moreno-Gletscher',
    source: { kind: 'osm', relations: [5944197] },
    info: {
      summary: 'Gletscher in Patagonien, dessen bis zu 70 Meter hohe Abbruchkante regelmäßig Eisberge in den Lago Argentino kalbt.',
      wiki: 'Perito-Moreno-Gletscher',
    },
  },
  // The crater rim
  {
    id: 'ngorongoro',
    name: 'Ngorongoro-Krater',
    source: { kind: 'osm', relations: [], ways: [43196959] },
    info: {
      summary: 'Riesiger Einbruchkrater eines Vulkans in Tansania, in dessen Grund Löwen, Elefanten und Nashörner leben.',
      wiki: 'Ngorongoro',
    },
  },
  at('cappadocia', 'Kappadokien', [34.8289, 38.6431], {
    summary: 'Landschaft in Zentralanatolien mit Feenkaminen aus Tuffstein, Höhlenkirchen und Heißluftballons.',
    wiki: 'Kappadokien',
  }, 10),
  at('monument-valley', 'Monument Valley', [-110.1098, 36.998], {
    summary: 'Tal im Navajo-Gebiet an der Grenze von Utah und Arizona mit roten Tafelbergen, bekannt aus Westernfilmen.',
    wiki: 'Monument Valley',
  }, 10),
]
