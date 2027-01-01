import type { Entry, InfoEntry } from '../types.ts'
import { at } from './point.ts'

/**
 * Landscapes: Natural Earth geography region polygons, by their NE `NAME`. These outlines
 * are generalized by nature (where exactly do the Alps end?); the NE outline counts.
 *
 * Single mountains are a point plus a buffer; natural areas that NE lacks use an OSM outline where
 * there is a good one. Each has an info like the landmarks
 * (see `landmarks.ts`).
 */
const region = (id: string, name: string, neName: string, info: InfoEntry): Entry => ({
  id,
  name,
  source: { kind: 'region', names: [neName] },
  info,
})

export const landscapes: Entry[] = [
  // Deserts
  region('sahara', 'Sahara', 'SAHARA', {
    summary: 'Größte heiße Wüste der Erde, die sich mit rund neun Millionen Quadratkilometern quer durch Nordafrika zieht.',
    wiki: 'Sahara',
  }),
  region('gobi', 'Gobi', 'GOBI DESERT', {
    summary: 'Kalte Wüste in der Mongolei und im Norden Chinas, in der Forscher in den 1920er-Jahren Nester mit Dinosauriereiern entdeckten.',
    wiki: 'Gobi',
  }),
  region('kalahari', 'Kalahari', 'KALAHARI DESERT', {
    summary: 'Rötliche Sandsavanne in Botswana, Namibia und Südafrika, in der das Volk der San seit Jahrtausenden lebt.',
    wiki: 'Kalahari',
  }),
  region('namib', 'Namib', 'NAMIB DESERT', {
    summary: 'Küstenwüste am Atlantik im Südwesten Afrikas, die als älteste Wüste der Erde gilt und für ihre hohen Sanddünen bekannt ist.',
    wiki: 'Namib',
  }),
  region('atacama', 'Atacama', 'DESIERTO DE ATACAMA', {
    summary: 'Trockenste Wüste der Erde außerhalb der Polargebiete, im Norden Chiles, wo der klare Himmel viele Großteleskope angezogen hat.',
    wiki: 'Atacama-Wüste',
  }),
  region('rub-al-khali', 'Rub al-Chali', 'RUB’ AL KHALI', {
    summary: 'Größte zusammenhängende Sandwüste der Erde im Süden der Arabischen Halbinsel, deren Name „leeres Viertel“ bedeutet.',
    wiki: 'Rub al-Chali',
  }),
  region('taklamakan', 'Taklamakan', 'TAKLIMAKAN DESERT', {
    summary: 'Sandwüste in Xinjiang im Westen Chinas, an deren Nord- und Südrand die Routen der Seidenstraße entlangführten.',
    wiki: 'Taklamakan',
  }),
  region('great-victoria-desert', 'Große Victoria-Wüste', 'GREAT VICTORIA DESERT', {
    summary: 'Größte Wüste Australiens mit Sanddünen, Grasland und Salzseen in den Bundesstaaten Western Australia und South Australia.',
    wiki: 'Große Victoria-Wüste',
  }),
  region('sonoran-desert', 'Sonora-Wüste', 'SONORAN DESERT', {
    summary: 'Heiße Wüste im Südwesten der USA und Nordwesten Mexikos, Heimat des riesigen Saguaro-Kaktus.',
    wiki: 'Sonora-Wüste',
  }),
  region('thar', 'Thar', 'THAR DESERT', {
    summary: 'Wüste im Grenzgebiet von Indien und Pakistan, größtenteils in Rajasthan und eine der am dichtesten besiedelten der Erde.',
    wiki: 'Thar',
  }),
  region('karakum', 'Karakum', 'GARAGUM DESERT', {
    summary: 'Sandwüste, die den größten Teil Turkmenistans bedeckt und in der seit Jahrzehnten der Gaskrater von Derweze brennt.',
    wiki: 'Karakum',
  }),
  // Mountain ranges
  region('alps', 'Alpen', 'ALPS', {
    summary: 'Höchstes Gebirge im Inneren Europas, das sich über rund 1200 Kilometer und acht Staaten von Frankreich bis Slowenien erstreckt.',
    wiki: 'Alpen',
  }),
  region('pyrenees', 'Pyrenäen', 'PYRENEES', {
    summary: 'Gebirge zwischen Atlantik und Mittelmeer, das Frankreich von Spanien trennt und in dem der Kleinstaat Andorra liegt.',
    wiki: 'Pyrenäen',
  }),
  region('carpathians', 'Karpaten', 'CARPATHIAN MOUNTAINS', {
    summary: 'Gebirgsbogen in Mittel- und Osteuropa, der bis nach Rumänien reicht und viele Braunbären, Wölfe und Luchse beherbergt.',
    wiki: 'Karpaten',
  }),
  region('apennines', 'Apennin', 'APPENNINI', {
    summary: 'Gebirgszug, der Italien der Länge nach durchzieht und mit dem Corno Grande 2912 Meter Höhe erreicht.',
    wiki: 'Apennin',
  }),
  region('caucasus', 'Kaukasus', 'CAUCASUS MTS.', {
    summary: 'Hochgebirge zwischen dem Schwarzen und dem Kaspischen Meer, in dem auf engem Raum Dutzende Sprachen gesprochen werden.',
    wiki: 'Kaukasus',
  }),
  region('ural', 'Ural', 'URAL MOUNTAINS', {
    summary: 'Über 2000 Kilometer langer Gebirgszug, größtenteils in Russland, der als Grenze zwischen Europa und Asien gilt und reich an Bodenschätzen ist.',
    wiki: 'Ural',
  }),
  region('scandinavian-mountains', 'Skandinavisches Gebirge', 'KJØLEN MOUNTAINS', {
    summary: 'Gebirge entlang der Grenze von Norwegen und Schweden, dessen Westseite steil in die norwegischen Fjorde abfällt.',
    wiki: 'Skandinavisches Gebirge',
  }),
  region('harz', 'Harz', 'Harz', {
    summary: 'Höchstes Gebirge Norddeutschlands mit dem 1141 Meter hohen Brocken, auf dem sich der Sage nach in der Walpurgisnacht die Hexen treffen.',
    wiki: 'Harz (Mittelgebirge)',
  }),
  region('ore-mountains', 'Erzgebirge', 'Erzgebirge', {
    summary: 'Mittelgebirge an der Grenze von Sachsen und Tschechien, durch Silberbergbau reich geworden und für seine Holzkunst bekannt.',
    wiki: 'Erzgebirge',
  }),
  region('vosges', 'Vogesen', 'Vosges', {
    summary: 'Mittelgebirge im Osten Frankreichs, das dem Schwarzwald am Rhein gegenüberliegt und an dessen Fuß der Elsässer Wein wächst.',
    wiki: 'Vogesen',
  }),
  region('ardennes', 'Ardennen', 'Ardennes', {
    summary: 'Waldreiches Mittelgebirge in Belgien, Luxemburg und Frankreich, Schauplatz der letzten großen deutschen Offensive im Westen im Winter 1944/45.',
    wiki: 'Ardennen',
  }),
  region('tatra', 'Tatra', 'Tatra Mts.', {
    summary: 'Höchster Teil der Karpaten an der Grenze von Polen und der Slowakei, mit der 2655 Meter hohen Gerlsdorfer Spitze.',
    wiki: 'Tatra (Gebirge)',
  }),
  region('himalayas', 'Himalaya', 'HIMALAYAS', {
    summary: 'Höchstes Gebirge der Erde zwischen Indien und dem Hochland von Tibet, mit zehn der vierzehn Achttausender.',
    wiki: 'Himalaya',
  }),
  region('hindu-kush', 'Hindukusch', 'HINDU KUSH', {
    summary: 'Hochgebirge in Afghanistan und Pakistan, dessen höchster Gipfel, der Tirich Mir, 7708 Meter erreicht.',
    wiki: 'Hindukusch',
  }),
  region('karakoram', 'Karakorum', 'KARAKORAM RA.', {
    summary: 'Hochgebirge in Pakistan, Indien und China mit vier Achttausendern, darunter der K2, und einigen der längsten Gletscher außerhalb der Polargebiete.',
    wiki: 'Karakorum (Gebirge)',
  }),
  region('pamir', 'Pamir', 'PAMIRS', {
    summary: 'Hochgebirge in Zentralasien, zum größten Teil in Tadschikistan, das oft als „Dach der Welt“ bezeichnet wird.',
    wiki: 'Pamir (Gebirge)',
  }),
  region('tian-shan', 'Tian Shan', 'TIAN SHAN', {
    summary: 'Hochgebirge in Zentralasien zwischen Kirgisistan, Kasachstan und China, dessen chinesischer Name „Himmelsgebirge“ bedeutet.',
    wiki: 'Tian Shan',
  }),
  region('altai', 'Altai', 'ALTAY MOUNTAINS', {
    summary: 'Gebirge im Grenzgebiet von Russland, Kasachstan, China und der Mongolei, in dem die Flüsse Ob und Irtysch entspringen.',
    wiki: 'Altai',
  }),
  region('andes', 'Anden', 'ANDES', {
    summary: 'Längste Gebirgskette der Erde über dem Meeresspiegel, die sich durch sieben Länder entlang der Westküste Südamerikas zieht.',
    wiki: 'Anden',
  }),
  region('rocky-mountains', 'Rocky Mountains', 'ROCKY MOUNTAINS', {
    summary: 'Gebirge im Westen Nordamerikas, das sich vom kanadischen British Columbia bis nach New Mexico in den USA zieht.',
    wiki: 'Rocky Mountains',
  }),
  region('appalachians', 'Appalachen', 'APPALACHIAN MTS.', {
    summary: 'Altes, bewaldetes Gebirge im Osten Nordamerikas, durch das der rund 3500 Kilometer lange Appalachian Trail führt.',
    wiki: 'Appalachen',
  }),
  region('atlas', 'Atlas', 'ATLAS MOUNTAINS', {
    summary: 'Gebirge in Marokko, Algerien und Tunesien, das die Mittelmeerküste von der Sahara trennt.',
    wiki: 'Atlas (Gebirge)',
  }),
  region('drakensberg', 'Drakensberge', 'DRAKENSBERG', {
    summary: 'Höchstes Gebirge im südlichen Afrika, an der Grenze von Südafrika und Lesotho, mit Tausenden Felsmalereien der San.',
    wiki: 'Drakensberge',
  }),
  region('great-dividing-range', 'Great Dividing Range', 'GREAT DIVIDING RANGE', {
    summary: 'Rund 3500 Kilometer langes Gebirge entlang der Ostküste Australiens, das die feuchte Küste vom trockenen Landesinneren trennt.',
    wiki: 'Great Dividing Range',
  }),
  region('southern-alps', 'Neuseeländische Alpen', 'SOUTHERN ALPS', {
    summary: 'Gebirge, das die Südinsel Neuseelands durchzieht, mit dem 3724 Meter hohen Aoraki/Mount Cook als höchstem Gipfel.',
    wiki: 'Neuseeländische Alpen',
  }),
  // Plains, plateaus, basins, wetlands
  region('tibetan-plateau', 'Hochland von Tibet', 'PLATEAU OF TIBET', {
    summary: 'Größtes und höchstes Plateau der Erde, im Schnitt über 4500 Meter hoch und Ursprung vieler großer Flüsse Asiens.',
    wiki: 'Hochland von Tibet',
  }),
  region('deccan', 'Dekkan', 'DECCAN PLATEAU', {
    summary: 'Hochland, das den größten Teil Südindiens einnimmt und im Nordwesten aus gewaltigen Lavadecken der späten Kreidezeit besteht.',
    wiki: 'Dekkan',
  }),
  region('amazon-basin', 'Amazonasbecken', 'AMAZON BASIN', {
    summary: 'Einzugsgebiet des Amazonas im Norden Südamerikas, größtenteils vom größten tropischen Regenwald der Erde bedeckt.',
    wiki: 'Amazonasbecken',
  }),
  region('congo-basin', 'Kongobecken', 'CONGO BASIN', {
    summary: 'Einzugsgebiet des Kongo in Zentralafrika mit dem zweitgrößten tropischen Regenwald der Erde, Heimat von Gorillas und Bonobos.',
    wiki: 'Kongobecken',
  }),
  region('great-plains', 'Great Plains', 'GREAT PLAINS', {
    summary: 'Weites Grasland östlich der Rocky Mountains in den USA und Kanada, durch das einst Millionen Bisons zogen.',
    wiki: 'Great Plains',
  }),
  region('pampas', 'Pampa', 'PAMPAS', {
    summary: 'Fruchtbare Grasebene in Argentinien, Uruguay und Südbrasilien, bekannt für Rinderzucht und die Gauchos.',
    wiki: 'Pampa',
  }),
  region('gran-chaco', 'Gran Chaco', 'GRAN CHACO', {
    summary: 'Heiße, dünn besiedelte Ebene mit Trockenwäldern und Dornbuschsavannen in Argentinien, Paraguay und Bolivien.',
    wiki: 'Gran Chaco',
  }),
  region('pantanal', 'Pantanal', 'PANTANAL', {
    summary: 'Eines der größten Feuchtgebiete der Erde, überwiegend in Brasilien, mit vielen Jaguaren, Kaimanen und Hyazinth-Aras.',
    wiki: 'Pantanal',
  }),
  // Natural Earth has no outline for it; the national park's OSM boundary
  {
    id: 'torres-del-paine',
    name: 'Torres del Paine',
    source: { kind: 'osm', relations: [2622290] },
    info: {
      summary: 'Nationalpark im chilenischen Patagonien, benannt nach drei steilen Granitnadeln, mit Gletschern, Seen und Guanakos.',
      wiki: 'Nationalpark Torres del Paine',
    },
  },
  region('sahel', 'Sahel', 'SAHEL', {
    summary: 'Halbtrockene Übergangszone zwischen der Sahara und den Savannen im Süden, die sich vom Atlantik bis zum Roten Meer erstreckt.',
    wiki: 'Sahelzone',
  }),
  region('serengeti', 'Serengeti', 'Serengeti Plains', {
    summary: 'Savanne in Tansania und Kenia, durch die jedes Jahr über eine Million Gnus auf der Suche nach frischem Gras ziehen.',
    wiki: 'Serengeti',
  }),
  region('great-rift-valley', 'Großer Afrikanischer Grabenbruch', 'GREAT RIFT VALLEY', {
    summary: 'Tausende Kilometer langes Grabensystem von Vorderasien bis Mosambik, an dem die Afrikanische Platte langsam auseinanderbricht.',
    wiki: 'Großer Afrikanischer Grabenbruch',
  }),
  region('grand-canyon', 'Grand Canyon', 'Grand Canyon', {
    summary: 'Bis zu rund 1800 Meter tiefe Schlucht in Arizona, die der Colorado River in Jahrmillionen in das Gestein geschnitten hat.',
    wiki: 'Grand Canyon',
  }),
  // Regions and peninsulas
  region('siberia', 'Sibirien', 'SIBERIA', {
    summary: 'Riesige, dünn besiedelte Region Russlands zwischen Ural und Pazifik, bekannt für Taiga, Dauerfrost und extreme Winterkälte.',
    wiki: 'Sibirien',
  }),
  region('patagonia', 'Patagonien', 'PATAGONIA', {
    summary: 'Südspitze Südamerikas in Argentinien und Chile mit windigen Steppen, Gletschern und den Gipfeln der südlichen Anden.',
    wiki: 'Patagonien',
  }),
  region('lapland', 'Lappland', 'LAPLAND', {
    summary: 'Region im Norden von Norwegen, Schweden, Finnland und Russland, Heimat der Sami, die traditionell Rentiere halten.',
    wiki: 'Sápmi',
  }),
  region('anatolia', 'Anatolien', 'ANATOLIA', {
    summary: 'Halbinsel zwischen Schwarzem Meer und Mittelmeer, die den größten Teil der Türkei bildet und einst Kernland der Hethiter war.',
    wiki: 'Kleinasien',
  }),
  region('mesopotamia', 'Mesopotamien', 'Mesopotamia', {
    summary: 'Land zwischen Euphrat und Tigris, vor allem im heutigen Irak, wo einige der ersten Städte und die Keilschrift entstanden.',
    wiki: 'Mesopotamien',
  }),
  region('scandinavia', 'Skandinavien', 'SCANDINAVIA', {
    summary: 'Region in Nordeuropa um Norwegen, Schweden und Dänemark, von der aus die Wikinger im Mittelalter weite Teile Europas erreichten.',
    wiki: 'Skandinavien',
  }),
  region('iberian-peninsula', 'Iberische Halbinsel', 'PENÍNSULA IBÉRICA', {
    summary: 'Halbinsel im Südwesten Europas mit Spanien und Portugal, durch die Pyrenäen vom übrigen Kontinent getrennt.',
    wiki: 'Iberische Halbinsel',
  }),
  region('balkan-peninsula', 'Balkanhalbinsel', 'BALKAN PEN.', {
    summary: 'Halbinsel in Südosteuropa zwischen Adria, Ägäis und Schwarzem Meer, jahrhundertelang vom Osmanischen Reich geprägt.',
    wiki: 'Balkanhalbinsel',
  }),
  region('arabian-peninsula', 'Arabische Halbinsel', 'ARABIAN PENINSULA', {
    summary: 'Größte Halbinsel der Erde zwischen Rotem Meer und Persischem Golf, Ursprung des Islam und reich an Erdöl.',
    wiki: 'Arabische Halbinsel',
  }),
  region('jutland', 'Jütland', 'JUTLAND', {
    summary: 'Halbinsel zwischen Nord- und Ostsee, die das Festland Dänemarks und den Norden Schleswig-Holsteins umfasst.',
    wiki: 'Jütland',
  }),
  region('crimea', 'Krim', 'CRIMEA', {
    summary: 'Halbinsel im Schwarzen Meer, die 2014 von Russland annektiert wurde und völkerrechtlich zur Ukraine gehört.',
    wiki: 'Krim',
  }),
  region('kamchatka', 'Kamtschatka', 'KAMCHATKA PENINSULA', {
    summary: 'Vulkanische Halbinsel im äußersten Osten Russlands mit rund 30 aktiven Vulkanen, Geysiren und vielen Braunbären.',
    wiki: 'Kamtschatka',
  }),
  region('yucatan', 'Yucatán', 'PEN. DE YUCATÁN', {
    summary: 'Halbinsel zwischen dem Golf von Mexiko und der Karibik mit vielen Maya-Ruinen und wassergefüllten Karsthöhlen, den Cenotes.',
    wiki: 'Yucatán (Halbinsel)',
  }),
  region('baja-california', 'Niederkalifornien', 'BAJA CALIFORNIA', {
    summary: 'Lange, schmale Halbinsel im Nordwesten Mexikos, an deren Pazifikküste Grauwale im Winter ihre Jungen zur Welt bringen.',
    wiki: 'Niederkalifornien',
  }),
  region('brittany', 'Bretagne', 'Bretagne', {
    summary: 'Halbinsel und Region im Nordwesten Frankreichs mit eigener keltischer Sprache und den Steinreihen von Carnac.',
    wiki: 'Bretagne',
  }),
  region('massif-central', 'Zentralmassiv', 'Massif Central', {
    summary: 'Gebirge in der Mitte Südfrankreichs mit der Vulkankette der Puys, in dem die Loire entspringt.',
    wiki: 'Zentralmassiv',
  }),
  // Deltas
  region('nile-delta', 'Nildelta', 'Nile Delta', {
    summary: 'Fruchtbares Mündungsgebiet des Nils in Nordägypten, seit der Antike Kornkammer und heute eines der am dichtesten besiedelten Gebiete Afrikas.',
    wiki: 'Nildelta',
  }),
  region('danube-delta', 'Donaudelta', 'Danube Delta', {
    summary: 'Mündung der Donau ins Schwarze Meer in Rumänien und der Ukraine, mit riesigen Schilfflächen und über 300 Vogelarten.',
    wiki: 'Donaudelta',
  }),
  region('mekong-delta', 'Mekongdelta', 'Mekong Delta', {
    summary: 'Weit verzweigtes Mündungsgebiet im Süden Vietnams, das als Reiskammer des Landes gilt und für schwimmende Märkte bekannt ist.',
    wiki: 'Mekongdelta',
  }),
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
