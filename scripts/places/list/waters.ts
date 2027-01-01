import type { BBox, Entry, InfoEntry } from '../types.ts'
import { at } from './point.ts'

/** Waters: Natural Earth marine polygons, lakes and river centerlines, by their NE `name`. */
const sea = (id: string, name: string, names: string | string[], info: InfoEntry): Entry => ({
  id,
  name,
  source: { kind: 'marine', names: [names].flat() },
  info,
})

const lake = (id: string, name: string, names: string | string[], info: InfoEntry): Entry => ({
  id,
  name,
  source: { kind: 'lake', names: [names].flat() },
  info,
})

/** Rivers get a buffer, so a circle on the river bank counts. */
const RIVER_BUFFER_KM = 5

const river = (id: string, name: string, names: string[], bbox: BBox, info: InfoEntry): Entry => ({
  id,
  name,
  source: { kind: 'river', names, bbox, bufferKm: RIVER_BUFFER_KM },
  info,
})

export const waters: Entry[] = [
  // Seas, gulfs, straits
  sea('mediterranean-sea', 'Mittelmeer', ['Mediterranean Sea', 'Tyrrhenian Sea', 'Adriatic Sea', 'Ionian Sea', 'Aegean Sea', 'Balearic Sea', 'Ligurian Sea', 'Alboran Sea', 'Sea of Crete', 'Golfe du Lion', 'Gulf of Gabès', 'Gulf of Sidra'], {
    summary: 'Meer zwischen Europa, Afrika und Asien, an dessen Küsten die Kulturen der Ägypter, Griechen und Römer blühten.',
    wiki: 'Mittelmeer',
  }),
  sea('north-sea', 'Nordsee', 'North Sea', {
    summary: 'Flaches Randmeer des Atlantiks zwischen Großbritannien und dem europäischen Festland, mit starkem Schiffsverkehr, Ölfeldern und Windparks.',
    wiki: 'Nordsee',
  }),
  sea('baltic-sea', 'Ostsee', ['Baltic Sea', 'Gulf of Bothnia', 'Gulf of Finland', 'Gulf of Riga', 'Mecklenburger Bucht'], {
    summary: 'Fast ganz von Land umschlossenes Meer in Nordeuropa und eines der größten Brackwassergebiete der Erde.',
    wiki: 'Ostsee',
  }),
  sea('oresund', 'Öresund', 'Øresund', {
    summary: 'Meerenge zwischen Dänemark und Schweden, über die seit 2000 eine Brücke Kopenhagen und Malmö verbindet.',
    wiki: 'Öresund',
  }),
  sea('black-sea', 'Schwarzes Meer', 'Black Sea', {
    summary: 'Binnenmeer zwischen Südosteuropa und Kleinasien, dessen sauerstofffreie Tiefe antike Schiffswracks außergewöhnlich gut erhalten hat.',
    wiki: 'Schwarzes Meer',
  }),
  sea('caspian-sea', 'Kaspisches Meer', 'Caspian Sea', {
    summary: 'Größter See der Erde, salzhaltig und ohne Abfluss zum Ozean, zwischen Russland, Iran und Zentralasien.',
    wiki: 'Kaspisches Meer',
  }),
  sea('red-sea', 'Rotes Meer', 'Red Sea', {
    summary: 'Schmales Meer zwischen Nordostafrika und der Arabischen Halbinsel, bekannt für Korallenriffe und als Schifffahrtsweg zum Suezkanal.',
    wiki: 'Rotes Meer',
  }),
  sea('adriatic-sea', 'Adria', 'Adriatic Sea', {
    summary: 'Arm des Mittelmeers zwischen Italien und der Balkanhalbinsel, an dessen Nordende Venedig liegt.',
    wiki: 'Adriatisches Meer',
  }),
  sea('aegean-sea', 'Ägäis', 'Aegean Sea', {
    summary: 'Teil des Mittelmeers zwischen Griechenland und der Türkei mit Hunderten Inseln, darunter Santorin, Lesbos und Rhodos.',
    wiki: 'Ägäisches Meer',
  }),
  sea('tyrrhenian-sea', 'Tyrrhenisches Meer', 'Tyrrhenian Sea', {
    summary: 'Teil des Mittelmeers zwischen der Westküste Italiens, Sardinien, Korsika und Sizilien, benannt nach den Etruskern.',
    wiki: 'Tyrrhenisches Meer',
  }),
  sea('english-channel', 'Ärmelkanal', 'English Channel', {
    summary: 'Meeresarm zwischen England und Frankreich, an der engsten Stelle gut 30 Kilometer breit und seit 1994 untertunnelt.',
    wiki: 'Ärmelkanal',
  }),
  sea('bay-of-biscay', 'Golf von Biskaya', 'Bay of Biscay', {
    summary: 'Bucht des Atlantiks zwischen der Westküste Frankreichs und der Nordküste Spaniens, bei Seeleuten für schwere Stürme gefürchtet.',
    wiki: 'Biskaya',
  }),
  sea('irish-sea', 'Irische See', 'Irish Sea', {
    summary: 'Meer zwischen Großbritannien und Irland, in dessen Mitte die Isle of Man liegt.',
    wiki: 'Irische See',
  }),
  sea('bosphorus', 'Bosporus', 'Bosporus', {
    summary: 'Meerenge zwischen Europa und Asien mitten in Istanbul, die das Schwarze Meer mit dem Marmarameer verbindet.',
    wiki: 'Bosporus',
  }),
  sea('sea-of-azov', 'Asowsches Meer', 'Sea of Azov', {
    summary: 'Flachstes Meer der Erde, höchstens rund 15 Meter tief, durch die Straße von Kertsch mit dem Schwarzen Meer verbunden.',
    wiki: 'Asowsches Meer',
  }),
  sea('white-sea', 'Weißes Meer', 'White Sea', {
    summary: 'Nebenmeer der Barentssee im Nordwesten Russlands, im Winter meist zugefroren, mit dem Kloster auf den Solowezki-Inseln.',
    wiki: 'Weißes Meer',
  }),
  sea('barents-sea', 'Barentssee', 'Barents Sea', {
    summary: 'Randmeer des Arktischen Ozeans nördlich von Norwegen und Russland, benannt nach dem niederländischen Seefahrer Willem Barents.',
    wiki: 'Barentssee',
  }),
  sea('caribbean-sea', 'Karibisches Meer', 'Caribbean Sea', {
    summary: 'Tropisches Meer zwischen den Antillen, Mittelamerika und Südamerika, im 17. Jahrhundert Revier berühmter Piraten.',
    wiki: 'Karibisches Meer',
  }),
  sea('gulf-of-mexico', 'Golf von Mexiko', 'Gulf of Mexico', {
    summary: 'Meeresbucht zwischen den USA, Mexiko und Kuba, reich an Erdöl und Schauplatz der Ölpest nach der Explosion der Deepwater Horizon 2010.',
    wiki: 'Golf von Mexiko',
  }),
  sea('hudson-bay', 'Hudson Bay', 'Hudson Bay', {
    summary: 'Große Bucht im Nordosten Kanadas, den größten Teil des Jahres vereist, an deren Westküste sich im Herbst Eisbären sammeln.',
    wiki: 'Hudson Bay',
  }),
  sea('gulf-of-california', 'Golf von Kalifornien', 'Golfo de California', {
    summary: 'Meeresarm zwischen Niederkalifornien und dem mexikanischen Festland, einziger Lebensraum des fast ausgestorbenen Schweinswals Vaquita.',
    wiki: 'Golf von Kalifornien',
  }),
  sea('persian-gulf', 'Persischer Golf', 'Persian Gulf', {
    summary: 'Flaches Binnenmeer zwischen Iran und der Arabischen Halbinsel, von riesigen Öl- und Gasvorkommen umgeben.',
    wiki: 'Persischer Golf',
  }),
  sea('gulf-of-aden', 'Golf von Aden', 'Gulf of Aden', {
    summary: 'Meeresbucht zwischen dem Jemen und Somalia auf der Route zum Suezkanal, um 2010 ein Brennpunkt der Piraterie.',
    wiki: 'Golf von Aden',
  }),
  sea('arabian-sea', 'Arabisches Meer', 'Arabian Sea', {
    summary: 'Teil des Indischen Ozeans zwischen der Arabischen Halbinsel und Indien, seit der Antike mit dem Monsun befahrene Handelsroute.',
    wiki: 'Arabisches Meer',
  }),
  sea('bay-of-bengal', 'Golf von Bengalen', 'Bay of Bengal', {
    summary: 'Größte Bucht der Erde im Nordosten des Indischen Ozeans, in der oft verheerende Zyklone entstehen.',
    wiki: 'Golf von Bengalen',
  }),
  sea('strait-of-malacca', 'Straße von Malakka', 'Strait of Malacca', {
    summary: 'Meerenge zwischen der Malaiischen Halbinsel und Sumatra und eine der meistbefahrenen Schifffahrtsstraßen der Erde.',
    wiki: 'Straße von Malakka',
  }),
  sea('south-china-sea', 'Südchinesisches Meer', 'South China Sea', {
    summary: 'Wichtiges Handelsmeer zwischen China, Vietnam, Borneo und den Philippinen, um dessen Inseln mehrere Staaten streiten.',
    wiki: 'Südchinesisches Meer',
  }),
  sea('east-china-sea', 'Ostchinesisches Meer', 'East China Sea', {
    summary: 'Randmeer des Pazifiks zwischen China, Südkorea, den japanischen Ryūkyū-Inseln und Taiwan, in das der Jangtsekiang mündet.',
    wiki: 'Ostchinesisches Meer',
  }),
  sea('yellow-sea', 'Gelbes Meer', 'Yellow Sea', {
    summary: 'Flaches Meer zwischen China und Korea, benannt nach den gelblichen Sedimenten, die der Gelbe Fluss hineinspült.',
    wiki: 'Gelbes Meer',
  }),
  sea('sea-of-japan', 'Japanisches Meer', 'Sea of Japan', {
    summary: 'Meer zwischen Japan, Korea und Russland, dessen Name umstritten ist: in Korea heißt es Ostmeer.',
    wiki: 'Japanisches Meer',
  }),
  sea('sea-of-okhotsk', 'Ochotskisches Meer', 'Sea of Okhotsk', {
    summary: 'Fischreiches Randmeer des Pazifiks zwischen Kamtschatka, den Kurilen und Sibirien, das im Winter großenteils zufriert.',
    wiki: 'Ochotskisches Meer',
  }),
  sea('bering-sea', 'Beringmeer', 'Bering Sea', {
    summary: 'Meer zwischen Alaska und Sibirien, benannt nach Vitus Bering, der es im 18. Jahrhundert für Russland erforschte.',
    wiki: 'Beringmeer',
  }),
  sea('tasman-sea', 'Tasmansee', 'Tasman Sea', {
    summary: 'Teil des Pazifiks zwischen Australien und Neuseeland, benannt nach dem niederländischen Seefahrer Abel Tasman.',
    wiki: 'Tasmansee',
  }),
  sea('coral-sea', 'Korallenmeer', 'Coral Sea', {
    summary: 'Meer nordöstlich von Australien mit dem Great Barrier Reef, 1942 Schauplatz der ersten Schlacht zwischen Flugzeugträgern.',
    wiki: 'Korallenmeer',
  }),
  sea('strait-of-magellan', 'Magellanstraße', 'Estrecho de Magellanes', {
    summary: 'Meeresstraße zwischen dem südamerikanischen Festland und Feuerland, die Ferdinand Magellan 1520 als erster Europäer durchfuhr.',
    wiki: 'Magellanstraße',
  }),
  sea('rio-de-la-plata', 'Río de la Plata', 'Río de la Plata', {
    summary: 'Trichterförmige Mündung der Flüsse Paraná und Uruguay, an der Buenos Aires und Montevideo liegen.',
    wiki: 'Río de la Plata',
  }),
  // Lakes
  lake('lake-constance', 'Bodensee', 'Bodensee', {
    summary: 'Vom Rhein durchflossener See im Alpenvorland, an dem Deutschland, Österreich und die Schweiz liegen.',
    wiki: 'Bodensee',
  }),
  lake('lake-geneva', 'Genfersee', 'Lake Geneva', {
    summary: 'Von der Rhone durchflossener See zwischen der Schweiz und Frankreich, an dem Genf, Lausanne und Montreux liegen.',
    wiki: 'Genfersee',
  }),
  lake('lake-garda', 'Gardasee', 'Lago di Garda', {
    summary: 'Größter See Italiens, am Südrand der Alpen, bei Urlaubern und Windsurfern beliebt.',
    wiki: 'Gardasee',
  }),
  lake('lake-balaton', 'Plattensee', 'Lake Balaton', {
    summary: 'Flacher See in Westungarn, größter Mitteleuropas und beliebtes Badeziel, zu Zeiten der DDR auch Treffpunkt getrennter deutscher Familien.',
    wiki: 'Balaton',
  }),
  lake('loch-ness', 'Loch Ness', 'Loch Ness', {
    summary: 'Langer, tiefer See in den schottischen Highlands, weltberühmt durch das angebliche Ungeheuer Nessie.',
    wiki: 'Loch Ness',
  }),
  lake('lake-ladoga', 'Ladogasee', 'Lake Ladoga', {
    summary: 'Größter See Europas, nahe Sankt Petersburg, über dessen Eis im Zweiten Weltkrieg das belagerte Leningrad versorgt wurde.',
    wiki: 'Ladogasee',
  }),
  lake('lake-baikal', 'Baikalsee', 'Lake Baikal', {
    summary: 'Tiefster und ältester See der Erde in Sibirien, der rund ein Fünftel des flüssigen Süßwassers der Erdoberfläche enthält.',
    wiki: 'Baikalsee',
  }),
  lake('dead-sea', 'Totes Meer', 'Dead Sea', {
    summary: 'Extrem salziger See zwischen Jordanien, Israel und dem Westjordanland, dessen Ufer der tiefste Landpunkt der Erde ist.',
    wiki: 'Totes Meer',
  }),
  lake('aral-sea', 'Aralsee', ['North Aral Sea', 'South Aral Sea'], {
    summary: 'Einst einer der größten Seen der Erde, in Kasachstan und Usbekistan, seit den 1960er-Jahren durch Bewässerung fast ausgetrocknet.',
    wiki: 'Aralsee',
  }),
  lake('lake-victoria', 'Victoriasee', 'Lake Victoria', {
    summary: 'Größter See Afrikas, zwischen Tansania, Uganda und Kenia, aus dem der Weiße Nil abfließt.',
    wiki: 'Victoriasee',
  }),
  lake('lake-tanganyika', 'Tanganjikasee', 'Lake Tanganyika', {
    summary: 'Längster Süßwassersee der Erde, im Ostafrikanischen Graben, und nach dem Baikalsee der zweittiefste.',
    wiki: 'Tanganjikasee',
  }),
  lake('lake-malawi', 'Malawisee', 'Lake Malawi', {
    summary: 'See zwischen Malawi, Mosambik und Tansania, in dem mehr Fischarten leben als in jedem anderen See der Erde.',
    wiki: 'Malawisee',
  }),
  lake('lake-chad', 'Tschadsee', 'Lake Chad', {
    summary: 'Flacher See in der Sahelzone zwischen Tschad, Kamerun, Niger und Nigeria, der seit den 1960er-Jahren stark geschrumpft ist.',
    wiki: 'Tschadsee',
  }),
  lake('lake-nasser', 'Nassersee', 'Lake Nasser', {
    summary: 'Stausee des Nils in Ägypten und dem Sudan, durch den Assuan-Hochdamm entstanden, für den die Tempel von Abu Simbel versetzt wurden.',
    wiki: 'Nassersee',
  }),
  lake('lake-titicaca', 'Titicacasee', 'Lago Titicaca', {
    summary: 'Größter See Südamerikas nach Wasservolumen, auf rund 3800 Metern Höhe zwischen Peru und Bolivien, mit schwimmenden Schilfinseln der Uros.',
    wiki: 'Titicacasee',
  }),
  lake('lake-superior', 'Oberer See', 'Lake Superior', {
    summary: 'Größter Süßwassersee der Erde nach Fläche und der nördlichste der Großen Seen zwischen Kanada und den USA.',
    wiki: 'Oberer See',
  }),
  lake('lake-michigan', 'Michigansee', 'Lake Michigan', {
    summary: 'Einziger der Großen Seen, der ganz in den USA liegt, mit den Städten Chicago und Milwaukee am Ufer.',
    wiki: 'Michigansee',
  }),
  lake('lake-ontario', 'Ontariosee', 'Lake Ontario', {
    summary: 'Kleinster der Großen Seen nach Fläche, von den Niagarafällen gespeist, mit der Millionenstadt Toronto am Nordufer.',
    wiki: 'Ontariosee',
  }),
  lake('great-salt-lake', 'Großer Salzsee', 'Great Salt Lake', {
    summary: 'Größter Salzsee der westlichen Hemisphäre, in Utah, Rest eines viel größeren Sees aus der Eiszeit.',
    wiki: 'Großer Salzsee',
  }),
  // Rivers
  river('rhine', 'Rhein', ['Rhine', 'Rhein', 'Rhin'], [3, 46, 12, 53], {
    summary: 'Fluss von den Schweizer Alpen zur Nordsee und eine der meistbefahrenen Wasserstraßen der Erde.',
    wiki: 'Rhein',
  }),
  river('danube', 'Donau', ['Danube', 'Donau'], [8, 42, 30, 50], {
    summary: 'Zweitlängster Fluss Europas, der vom Schwarzwald durch zehn Länder zum Schwarzen Meer fließt.',
    wiki: 'Donau',
  }),
  river('elbe', 'Elbe', ['Elbe'], [8, 49, 16, 54.5], {
    summary: 'Fluss vom tschechischen Riesengebirge durch Dresden und Hamburg zur Nordsee, einst Teil der innerdeutschen Grenze.',
    wiki: 'Elbe',
  }),
  river('thames', 'Themse', ['Thames'], [-3, 51, 1.5, 52], {
    summary: 'Längster Fluss, der ganz in England liegt, und Lebensader Londons, bevor er in die Nordsee mündet.',
    wiki: 'Themse',
  }),
  river('seine', 'Seine', ['Seine'], [-1, 47, 5, 50], {
    summary: 'Fluss in Nordfrankreich, der durch Paris fließt und bei Le Havre in den Ärmelkanal mündet.',
    wiki: 'Seine',
  }),
  river('volga', 'Wolga', ['Volga'], [30, 44, 55, 60], {
    summary: 'Längster Fluss Europas, der durch Westrussland zum Kaspischen Meer fließt und in Russland als „Mütterchen Wolga“ gilt.',
    wiki: 'Wolga',
  }),
  river('nile', 'Nil', ['Nile', 'El Bahr el Abyad', 'Bahr el Jebel', 'Albert Nile', 'Victoria Nile', 'Rosetta Branch', 'Damietta Branch'], [25, -5, 40, 32], {
    summary: 'Strom durch Nordostafrika, meist als längster Fluss der Erde angesehen und Lebensgrundlage des alten Ägypten.',
    wiki: 'Nil',
  }),
  river('congo', 'Kongo', ['Congo', 'Lualaba'], [10, -15, 35, 5], {
    summary: 'Wasserreichster Fluss Afrikas und mit über 200 Metern der tiefste der Erde, der zweimal den Äquator überquert.',
    wiki: 'Kongo (Fluss)',
  }),
  river('amazon', 'Amazonas', ['Amazonas'], [-80, -10, -48, 3], {
    summary: 'Wasserreichster Fluss der Erde, der von den Anden durch Peru und Brasilien zum Atlantik fließt.',
    wiki: 'Amazonas',
  }),
  river('mississippi', 'Mississippi', ['Mississippi'], [-100, 28, -85, 49], {
    summary: 'Strom, der die USA von Minnesota bis zum Golf von Mexiko durchquert, bekannt durch Schaufelraddampfer und Mark Twains Romane.',
    wiki: 'Mississippi River',
  }),
  river('yangtze', 'Jangtsekiang', ['Yangtze', 'Chang Jiang', 'Jinsha', 'Tongtian'], [90, 24, 123, 36], {
    summary: 'Längster Fluss Asiens, der bei Shanghai mündet und an der Drei-Schluchten-Talsperre das größte Wasserkraftwerk der Erde antreibt.',
    wiki: 'Jangtsekiang',
  }),
  river('ganges', 'Ganges', ['Ganges'], [77, 21, 92, 32], {
    summary: 'Heiliger Fluss der Hindus, der vom Himalaya durch Nordindien nach Bangladesch fließt und in dem Pilger rituell baden.',
    wiki: 'Ganges',
  }),
  river('mekong', 'Mekong', ['Mekong', 'Lancang'], [93, 8, 110, 34], {
    summary: 'Strom in Südostasien, der vom Hochland von Tibet durch sechs Länder fließt und Millionen Menschen mit Fisch versorgt.',
    wiki: 'Mekong',
  }),
  river('yellow-river', 'Gelber Fluss', ['Huang'], [94, 32, 120, 42], {
    summary: 'Zweitlängster Fluss Chinas, vom Löss gelb gefärbt, an dessen Ufern frühe chinesische Hochkulturen entstanden.',
    wiki: 'Gelber Fluss',
  }),
  river('panama-canal', 'Panamakanal', ['Panama Canal'], [-80.5, 8.5, -79, 9.6], {
    summary: 'Rund 80 Kilometer lange Wasserstraße zwischen Atlantik und Pazifik, 1914 eröffnet, die Schiffen den Weg um Kap Hoorn erspart.',
    wiki: 'Panamakanal',
  }),
  // Reefs and bays
  {
    id: 'great-barrier-reef',
    name: 'Great Barrier Reef',
    source: { kind: 'marine', names: ['Great Barrier Reef'] },
    info: {
      summary: 'Größtes Korallenriffsystem der Erde vor der Küste von Queensland, über 2300 Kilometer lang und vom Weltall aus sichtbar.',
      wiki: 'Great Barrier Reef',
    },
  },
  at('ha-long-bay', 'Halong-Bucht', [107.08, 20.91], {
    summary: 'Bucht in Nordvietnam mit fast 2000 Kalksteininseln, die steil aus dem smaragdgrünen Wasser ragen.',
    wiki: 'Halong-Bucht',
  }, 15),
]
