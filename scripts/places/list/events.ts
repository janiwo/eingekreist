import type { LngLat } from '../../../src/game/types.ts'
import type { Entry, InfoEntry } from '../types.ts'

/**
 * Historical events: the place to find is the spot where the event happened (spec §4.1), a
 * coordinate plus a buffer on the landmarks' scale. Never name the place in the event's name
 * (spec §4.4).
 *
 * Each has its years (BC negative) and, like the landmarks, a German summary for the reveal: one
 * factual sentence of at most 25 words on what happened and where, plus the German Wikipedia
 * article (`null` if there is none) on the event or on whoever it is about. The English ones live
 * in `en.ts`.
 */
const at = (
  id: string,
  name: string,
  years: number | [number, number],
  point: LngLat,
  info: InfoEntry,
  { bufferKm = 1, atSea = false } = {},
): Entry => ({
  id,
  name,
  years: typeof years === 'number' ? { from: years } : { from: years[0], to: years[1] },
  source: { kind: 'point', at: point, bufferKm },
  info,
  ...(atSea && { atSea }),
})

export const events: Entry[] = [
  // Before 1500
  at('leonidas-last-stand', 'Letzter Kampf des Leonidas', -480, [22.5369, 38.7958], {
    summary: 'An den Thermopylen in Griechenland fielen Spartas König Leonidas und seine Kämpfer, als sie das persische Heer des Xerxes aufhielten.',
    wiki: 'Schlacht bei den Thermopylen (Perserkriege)',
  }, { bufferKm: 2 }),
  at('alexander-death', 'Tod Alexanders des Großen', -323, [44.4211, 32.5425], {
    summary: 'Der makedonische Eroberer eines Weltreichs starb mit 32 Jahren nach kurzer Krankheit im Palast von Babylon im heutigen Irak.',
    wiki: 'Tod Alexanders des Großen',
  }, { bufferKm: 2 }),
  at('caesar-assassination', 'Ermordung Julius Caesars', -44, [12.4769, 41.8955], {
    summary: 'Senatoren um Brutus und Cassius erstachen den Diktator an den Iden des März in der Kurie des Pompeius in Rom.',
    wiki: 'Caesarmörder',
  }),
  // The site is disputed: the area covers both Kalkriese and the traditional one near Detmold.
  at('varus-battle', 'Varusschlacht', 9, [8.48, 52.16], {
    summary: 'Germanen unter Arminius vernichteten drei römische Legionen im Teutoburger Wald, vermutlich bei Kalkriese; der genaue Ort ist bis heute umstritten.',
    wiki: 'Varusschlacht',
  }, { bufferKm: 50 }),
  at('constantine-victory', 'Kaiser Konstantins Sieg im Zeichen des Kreuzes', 312, [12.4669, 41.9355], {
    summary: 'An der Milvischen Brücke in Rom schlug er seinen Rivalen Maxentius und förderte danach das Christentum.',
    wiki: 'Schlacht an der Milvischen Brücke',
  }),
  at('charlemagne-coronation', 'Kaiserkrönung Karls des Großen', 800, [12.4534, 41.9022], {
    summary: 'Papst Leo III. krönte den Frankenkönig am Weihnachtstag in der alten Peterskirche in Rom zum Kaiser.',
    wiki: 'Karl der Große',
  }),
  at('norman-conquest-battle', 'Sieg Wilhelms des Eroberers über König Harald', 1066, [0.4869, 50.9144], {
    summary: 'Der Herzog der Normandie besiegte bei Hastings den englischen König, der in der Schlacht fiel, und eroberte danach England.',
    wiki: 'Schlacht bei Hastings',
  }),
  at('henry-iv-penance', 'Bußgang Heinrichs IV. zum Papst', 1077, [10.4561, 44.5764], {
    summary: 'Der gebannte König harrte im Winter tagelang vor der Burg Canossa in Italien aus, bis Papst Gregor VII. ihn wieder aufnahm.',
    wiki: 'Gang nach Canossa',
  }),
  at('magna-carta', 'Besiegelung der Magna Carta', 1215, [-0.5653, 51.4447], {
    summary: 'König Johann Ohneland gewährte aufständischen Baronen auf der Wiese von Runnymede an der Themse verbriefte Rechte gegenüber der Krone.',
    wiki: 'Magna Carta',
  }),
  at('joan-of-arc-execution', 'Hinrichtung der Jeanne d’Arc', 1431, [1.0883, 49.4432], {
    summary: 'Die französische Heerführerin wurde nach einem Ketzerprozess auf dem Alten Markt von Rouen verbrannt, das damals die Engländer beherrschten.',
    wiki: 'Jeanne d’Arc',
  }),
  at('brunelleschi-dome', 'Vollendung von Brunelleschis Domkuppel', 1436, [11.256, 43.7731], {
    summary: 'Ohne tragendes Gerüst mauerte er über dem Dom von Florenz die bis heute größte gemauerte Kuppel der Welt.',
    wiki: 'Dom zu Florenz',
  }),
  // 1500 to 1799
  at('michelangelo-david', 'Enthüllung von Michelangelos David', 1504, [11.2556, 43.7697], {
    summary: 'Die über fünf Meter hohe Marmorstatue wurde vor dem Rathaus von Florenz aufgestellt, wo heute eine Kopie steht.',
    wiki: 'David (Michelangelo)',
  }),
  at('luther-theses', 'Luthers Thesenanschlag', 1517, [12.6378, 51.8662], {
    summary: 'Martin Luther soll seine 95 Thesen gegen den Ablasshandel an die Tür der Schlosskirche in Wittenberg geschlagen haben, der Beginn der Reformation.',
    wiki: '95 Thesen',
  }),
  at('moctezuma-death', 'Tod Moctezumas II.', 1520, [-99.1332, 19.4326], {
    summary: 'Der Aztekenherrscher starb als Gefangener der Spanier unter Hernán Cortés in seiner Hauptstadt im heutigen Mexiko-Stadt (damals Tenochtitlan).',
    wiki: 'Moctezuma II.',
  }),
  at('magellan-death', 'Tod Ferdinand Magellans', 1521, [124.0153, 10.3107], {
    summary: 'Der Seefahrer fiel auf der philippinischen Insel Mactan im Kampf gegen Krieger Lapu-Lapus; seine Flotte vollendete die Weltumsegelung ohne ihn.',
    wiki: 'Ferdinand Magellan',
  }, { bufferKm: 2 }),
  at('first-circumnavigation', 'Vollendung der ersten Weltumsegelung', 1522, [-6.35, 36.7667], {
    summary: 'Juan Sebastián Elcano erreichte mit der Victoria und 18 Überlebenden Sanlúcar de Barrameda in Spanien, drei Jahre nach dem Aufbruch.',
    wiki: 'Juan Sebastián Elcano',
  }),
  at('atahualpa-capture', 'Gefangennahme des Inka-Herrschers Atahualpa', 1532, [-78.5175, -7.1567], {
    summary: 'Francisco Pizarro lockte den Inka-Herrscher auf dem Hauptplatz von Cajamarca in Peru in einen Hinterhalt und nahm ihn gefangen.',
    wiki: 'Schlacht von Cajamarca',
  }),
  at('thirty-years-war-defenestration', 'Fenstersturz, der den Dreißigjährigen Krieg auslöste', 1618, [14.4019, 50.0901], {
    summary: 'Protestantische Adlige warfen zwei kaiserliche Statthalter und einen Sekretär aus einem Fenster der Prager Burg; alle drei überlebten.',
    wiki: 'Zweiter Prager Fenstersturz',
  }),
  at('vasa-sinking', 'Untergang der Vasa', 1628, [18.0935, 59.3215], {
    summary: 'Das schwedische Kriegsschiff sank auf seiner Jungfernfahrt noch im Hafen von Stockholm und wurde 1961 fast vollständig erhalten gehoben.',
    wiki: 'Vasa',
  }),
  at('galileo-trial', 'Prozess gegen Galileo Galilei', 1633, [12.4783, 41.898], {
    summary: 'Die Inquisition zwang den Gelehrten im Kloster Santa Maria sopra Minerva in Rom, der Lehre von der bewegten Erde abzuschwören.',
    wiki: 'Galileo Galilei',
  }),
  at('newton-apple', 'Isaac Newtons Idee mit dem fallenden Apfel', 1666, [-0.6308, 52.809], {
    summary: 'Während der Pest kehrte er auf den Familienhof in Woolsthorpe in England zurück, wo ihn ein fallender Apfel zum Nachdenken über die Schwerkraft brachte.',
    wiki: 'Isaac Newton',
  }),
  at('catherine-great-coronation', 'Kaiserkrönung Katharinas der Großen', 1762, [37.6171, 55.7509], {
    summary: 'Wenige Monate nach dem Sturz ihres Mannes Peter III. ließ sie sich in einer Kathedrale im Moskauer Kreml zur Zarin krönen.',
    wiki: 'Katharina II.',
  }),
  at('us-declaration-of-independence', 'Annahme der amerikanischen Unabhängigkeitserklärung', 1776, [-75.15, 39.9489], {
    summary: 'Der Kontinentalkongress erklärte in der heutigen Independence Hall in Philadelphia die Loslösung der dreizehn Kolonien von Großbritannien.',
    wiki: 'Unabhängigkeitserklärung der Vereinigten Staaten',
  }),
  at('cook-death', 'Tod James Cooks', 1779, [-155.9331, 19.4811], {
    summary: 'Der britische Entdecker wurde auf seiner dritten Südseereise bei einem Streit mit Einheimischen in der Kealakekua-Bucht auf Hawaii getötet.',
    wiki: 'James Cook',
  }),
  at('first-manned-balloon-flight', 'Erster bemannter Ballonflug', 1783, [2.2695, 48.8617], {
    summary: 'Pilâtre de Rozier und der Marquis d’Arlandes stiegen in einem Heißluftballon der Brüder Montgolfier am Schloss La Muette in Paris auf.',
    wiki: 'Gebrüder Montgolfier',
  }),
  at('marie-antoinette-execution', 'Hinrichtung Marie-Antoinettes', 1793, [2.3212, 48.8656], {
    summary: 'Die gestürzte Königin Frankreichs starb neun Monate nach ihrem Mann unter der Guillotine auf der heutigen Place de la Concorde in Paris.',
    wiki: 'Marie-Antoinette von Österreich-Lothringen',
  }),
  at('first-smallpox-vaccination', 'Erste Pockenimpfung durch Edward Jenner', 1796, [-2.4572, 51.6897], {
    summary: 'Der Landarzt impfte in Berkeley in England einen Jungen mit Kuhpocken; heute sind die Pocken weltweit ausgerottet.',
    wiki: 'Edward Jenner',
  }),
  // 1800 to 1899
  at('napoleon-coronation', 'Kaiserkrönung Napoleons', 1804, [2.3499, 48.853], {
    summary: 'Napoleon Bonaparte setzte sich in der Kathedrale Notre-Dame in Paris in Anwesenheit des Papstes selbst die Kaiserkrone auf.',
    wiki: 'Kaiserkrönung Napoleons I.',
  }),
  at('hidalgo-independence-call', 'Miguel Hidalgos Ruf zur Unabhängigkeit', 1810, [-100.9333, 21.1575], {
    summary: 'Vor seiner Kirche in Dolores rief der Priester zum Aufstand gegen die spanische Herrschaft auf, womit Mexikos Unabhängigkeitskrieg begann.',
    wiki: 'Grito de Dolores',
  }),
  at('ichthyosaur-discovery', 'Mary Annings Fund des ersten Ichthyosaurier-Skeletts', [1811, 1812], [-2.915, 50.731], {
    summary: 'Die Zwölfjährige und ihr Bruder legten in den Klippen von Lyme Regis in England das Skelett eines Meeresreptils frei.',
    wiki: 'Mary Anning',
  }, { bufferKm: 2 }),
  at('battle-of-the-nations', 'Völkerschlacht', 1813, [12.4131, 51.3124], {
    summary: 'Russland, Preußen, Österreich und Schweden besiegten Napoleon bei Leipzig in der bis dahin größten Schlacht Europas.',
    wiki: 'Völkerschlacht bei Leipzig',
  }, { bufferKm: 3 }),
  at('napoleon-last-battle', 'Napoleons letzte Schlacht', 1815, [4.4047, 50.6783], {
    summary: 'Britische und preußische Truppen unter Wellington und Blücher schlugen den Kaiser südlich von Waterloo im heutigen Belgien endgültig.',
    wiki: 'Schlacht bei Waterloo',
  }, { bufferKm: 2 }),
  at('napoleon-death', 'Tod Napoleons', 1821, [-5.6833, -15.95], {
    summary: 'Der verbannte Kaiser starb im Longwood House auf der britischen Insel St. Helena, weit draußen im Südatlantik.',
    wiki: 'Napoleon Bonaparte',
  }),
  at('hieroglyphs-deciphered', 'Entzifferung der Hieroglyphen durch Champollion', 1822, [2.3373, 48.8551], {
    summary: 'Der Sprachforscher fand in Paris mithilfe des Steins von Rosetta den Schlüssel zur Schrift der alten Ägypter.',
    wiki: 'Jean-François Champollion',
  }),
  at('beethoven-ninth-premiere', 'Uraufführung von Beethovens 9. Sinfonie', 1824, [16.3694, 48.2039], {
    summary: 'Der fast völlig taube Komponist stand bei der umjubelten Premiere im Theater am Kärntnertor in Wien selbst mit auf der Bühne.',
    wiki: '9. Sinfonie (Beethoven)',
  }),
  at('bolivar-death', 'Tod Simón Bolívars', 1830, [-74.1756, 11.2281], {
    summary: 'Der Befreier großer Teile Südamerikas von der spanischen Herrschaft starb auf einem Landgut bei Santa Marta in Kolumbien.',
    wiki: 'Simón Bolívar',
  }),
  at('adler-locomotive', 'Erste Fahrt der Lokomotive „Adler“', 1835, [11.0649, 49.4489], {
    summary: 'Mit der Fahrt von Nürnberg nach Fürth begann das Eisenbahnzeitalter in Deutschland; die Strecke war sechs Kilometer lang.',
    wiki: 'LEG – Adler und Pfeil',
  }),
  at('womens-rights-convention', 'Erster Frauenrechtskongress der USA', 1848, [-76.8003, 42.9107], {
    summary: 'In einer Kapelle in Seneca Falls im Staat New York forderten rund 300 Teilnehmende gleiche Rechte und das Wahlrecht für Frauen.',
    wiki: 'Seneca Falls Convention',
  }),
  at('first-world-fair', 'Erste Weltausstellung', 1851, [-0.1723, 51.503], {
    summary: 'Im eigens gebauten Kristallpalast im Londoner Hyde Park bestaunten rund sechs Millionen Menschen Technik und Waren aus aller Welt.',
    wiki: 'Great Exhibition',
  }),
  at('perry-black-ships', 'Ankunft von Commodore Perrys Schwarzen Schiffen', 1853, [139.7119, 35.2243], {
    summary: 'Der US-Offizier landete in Kurihama, heute ein Teil von Yokosuka, und zwang Japan, sich nach über 200 Jahren zu öffnen.',
    wiki: 'Matthew Calbraith Perry',
  }),
  at('lincoln-assassination', 'Ermordung Abraham Lincolns', 1865, [-77.0258, 38.8967], {
    summary: 'Der Schauspieler John Wilkes Booth erschoss den US-Präsidenten während einer Vorstellung in Ford’s Theatre in Washington.',
    wiki: 'Attentat auf Abraham Lincoln',
  }),
  at('mendel-heredity', 'Gregor Mendels Vorstellung seiner Vererbungsregeln', 1865, [16.6116, 49.1949], {
    summary: 'Der Mönch berichtete in Brünn (heute Brno in Tschechien) über seine Kreuzungsversuche mit Erbsen, die Grundlage der Genetik.',
    wiki: 'Gregor Mendel',
  }),
  at('transcontinental-railroad', 'Vollendung der ersten transkontinentalen Eisenbahn', 1869, [-112.5516, 41.618], {
    summary: 'Am Promontory Summit in Utah verband ein goldener Nagel die Gleise, die von Osten und Westen durch die USA gebaut wurden.',
    wiki: 'First Transcontinental Railroad',
  }),
  at('german-empire-proclamation', 'Proklamation des Deutschen Kaiserreichs', 1871, [2.1204, 48.8049], {
    summary: 'Noch während des Krieges gegen Frankreich wurde der preußische König Wilhelm I. im Spiegelsaal von Schloss Versailles zum Kaiser ausgerufen.',
    wiki: 'Deutsche Reichsgründung',
  }),
  at('stanley-meets-livingstone', 'Treffen von Stanley und Livingstone', 1871, [29.6744, -4.9133], {
    summary: 'Der Reporter Henry Morton Stanley fand den verschollenen Forscher David Livingstone in Ujiji am Tanganjikasee im heutigen Tansania.',
    wiki: 'David Livingstone',
  }, { bufferKm: 2 }),
  at('first-telephone-call', 'Erstes Telefongespräch', 1876, [-71.061, 42.352], {
    summary: 'Alexander Graham Bell rief in seinem Labor in Boston über einen Draht seinen Assistenten Thomas Watson aus dem Nebenzimmer herbei.',
    wiki: 'Alexander Graham Bell',
  }),
  at('edison-light-bulb', 'Vorführung von Thomas Edisons Glühlampe', 1879, [-74.3396, 40.5637], {
    summary: 'An Silvester ließ der Erfinder sein Labor in Menlo Park in New Jersey vor staunendem Publikum elektrisch erstrahlen.',
    wiki: 'Thomas Alva Edison',
  }),
  at('bertha-benz-drive', 'Start von Bertha Benz zur ersten Fernfahrt mit dem Auto', 1888, [8.4745, 49.4885], {
    summary: 'Ohne Wissen ihres Mannes fuhr sie mit zwei Söhnen im Motorwagen von Mannheim nach Pforzheim, gut 100 Kilometer weit.',
    wiki: 'Bertha Benz',
  }),
  at('golden-law', 'Abschaffung der Sklaverei durch das „Goldene Gesetz“', 1888, [-43.1741, -22.9037], {
    summary: 'Prinzessin Isabel unterzeichnete das Gesetz im Stadtpalast von Rio de Janeiro; Brasilien gab die Sklaverei als letztes Land Amerikas auf.',
    wiki: 'Lei Áurea',
  }),
  at('womens-suffrage-law', 'Einführung des ersten landesweiten Frauenwahlrechts', 1893, [174.7767, -41.2784], {
    summary: 'Nach jahrelangem Einsatz von Kate Sheppard erlaubte ein in Wellington verabschiedetes Gesetz den Frauen Neuseelands, das Parlament zu wählen.',
    wiki: 'Kate Sheppard',
  }),
  at('x-ray-discovery', 'Entdeckung der Röntgenstrahlen', 1895, [9.9309, 49.8], {
    summary: 'Wilhelm Conrad Röntgen stieß im Physikalischen Institut der Universität Würzburg auf unbekannte Strahlen und erhielt dafür den ersten Physiknobelpreis.',
    wiki: 'Wilhelm Conrad Röntgen',
  }),
  at('first-film-screening', 'Erste öffentliche Filmvorführung der Brüder Lumière', 1895, [2.3295, 48.8703], {
    summary: 'Die Brüder Lumière zeigten zahlendem Publikum im Grand Café in Paris zehn kurze Filme, die als Beginn des Kinos gelten.',
    wiki: 'Brüder Lumière',
  }),
  at('first-modern-olympics', 'Erste Olympische Spiele der Neuzeit', 1896, [23.7411, 37.9683], {
    summary: 'Rund 240 Athleten aus etwa 14 Ländern traten in Athen an, vor allem im wiederaufgebauten antiken Panathinaiko-Stadion.',
    wiki: 'Olympische Sommerspiele 1896',
  }),
  at('radium-discovery', 'Marie Curies Entdeckung des Radiums', 1898, [2.3474, 48.8413], {
    summary: 'Mit ihrem Mann Pierre wies sie in einem einfachen Labor in Paris das stark strahlende Element nach; später erhielt sie zwei Nobelpreise.',
    wiki: 'Marie Curie',
  }),
  // 1900 to 1945
  at('marconi-transatlantic-signal', 'Marconis erstes Funksignal über den Atlantik', 1901, [-52.6836, 47.5736], {
    summary: 'Auf dem Signal Hill in St. John’s in Neufundland empfing er den Morsebuchstaben S, gesendet aus dem englischen Cornwall.',
    wiki: 'Guglielmo Marconi',
  }),
  at('wright-first-flight', 'Erster Motorflug der Brüder Wright', 1903, [-75.6679, 36.0143], {
    summary: 'Orville Wright flog bei Kill Devil Hills in North Carolina zwölf Sekunden lang in einem gesteuerten Flugzeug mit Motor.',
    wiki: 'Brüder Wright',
  }),
  at('special-relativity', 'Albert Einsteins Spezielle Relativitätstheorie', 1905, [7.4499, 46.9479], {
    summary: 'Als Angestellter des Patentamts in Bern veröffentlichte er in seinem „Wunderjahr“ die Theorie, die Raum und Zeit neu verstand.',
    wiki: 'Spezielle Relativitätstheorie',
  }),
  at('titanic-sinking', 'Untergang der Titanic', 1912, [-49.9469, 41.7256], {
    summary: 'Das größte Schiff seiner Zeit rammte auf der Jungfernfahrt im Nordatlantik einen Eisberg; rund 1500 Menschen starben.',
    wiki: 'Titanic (Schiff)',
  }, { atSea: true }),
  at('nefertiti-bust-discovery', 'Fund der Büste der Nofretete', 1912, [30.8967, 27.645], {
    summary: 'Ein deutsches Grabungsteam unter Ludwig Borchardt fand sie im ägyptischen Amarna in der Werkstatt des Bildhauers Thutmosis.',
    wiki: 'Büste der Nofretete',
  }, { bufferKm: 2 }),
  at('franz-ferdinand-assassination', 'Ermordung Franz Ferdinands', 1914, [18.429, 43.8579], {
    summary: 'Gavrilo Princip erschoss den österreichischen Thronfolger und seine Frau an der Lateinerbrücke in Sarajevo, was den Ersten Weltkrieg auslöste.',
    wiki: 'Attentat von Sarajevo',
  }),
  at('endurance-sinking', 'Untergang von Shackletons Endurance', 1915, [-52.3297, -68.7392], {
    summary: 'Packeis zerdrückte das Expeditionsschiff im antarktischen Weddellmeer; die gesamte Mannschaft überlebte, das Wrack wurde 2022 gefunden.',
    wiki: 'Endurance',
  }, { bufferKm: 2, atSea: true }),
  at('october-revolution', 'Oktoberrevolution', 1917, [30.3139, 59.9404], {
    summary: 'Die Bolschewiki stürzten die Regierung im Winterpalast in Sankt Petersburg (damals Petrograd) und übernahmen unter Lenin die Macht in Russland.',
    wiki: 'Oktoberrevolution',
  }),
  at('romanov-murder', 'Ermordung der Zarenfamilie', 1918, [60.6091, 56.8443], {
    summary: 'Bolschewiki erschossen den abgesetzten Zaren Nikolaus II., seine Frau und ihre fünf Kinder im Keller des Ipatjew-Hauses in Jekaterinburg.',
    wiki: 'Ermordung der Zarenfamilie',
  }),
  at('ww1-armistice', 'Waffenstillstand am Ende des Ersten Weltkriegs', 1918, [2.9064, 49.4273], {
    summary: 'Deutschland und die Alliierten unterzeichneten ihn am 11. November in einem Eisenbahnwagen auf einer Waldlichtung bei Compiègne in Frankreich.',
    wiki: 'Waffenstillstand von Compiègne (1918)',
  }),
  at('tutankhamun-tomb', 'Entdeckung des Grabs von Tutanchamun', 1922, [32.6014, 25.7403], {
    summary: 'Der Archäologe Howard Carter stieß im ägyptischen Tal der Könige auf die fast unversehrte Grabkammer des jungen Pharaos.',
    wiki: 'KV62',
  }),
  at('agatha-christie-reappearance', 'Wiederauftauchen der verschwundenen Agatha Christie', 1926, [-1.5479, 53.9957], {
    summary: 'Elf Tage lang suchte ganz England nach der Krimiautorin, bis man sie unter falschem Namen in einem Hotel in Harrogate entdeckte.',
    wiki: 'Agatha Christie',
  }),
  at('lindbergh-landing', 'Landung Charles Lindberghs nach dem Atlantikflug', 1927, [2.435, 48.96], {
    summary: 'Der Amerikaner landete nach über 33 Stunden allein und nonstop aus New York auf dem Flugfeld Le Bourget bei Paris.',
    wiki: 'Charles Lindbergh',
  }),
  at('penicillin-discovery', 'Entdeckung des Penicillins', 1928, [-0.1737, 51.5173], {
    summary: 'Alexander Fleming bemerkte im St Mary’s Hospital in London, dass ein Schimmelpilz in einer vergessenen Kulturschale Bakterien abtötete.',
    wiki: 'Penicilline',
  }),
  at('first-pacific-flight', 'Landung nach dem ersten Flug über den Pazifik', 1928, [153.085, -27.425], {
    summary: 'Charles Kingsford Smith und seine Crew landeten in Brisbane, neun Tage nach dem Start in Kalifornien und mit zwei Zwischenstopps.',
    wiki: 'Charles Kingsford Smith',
  }, { bufferKm: 2 }),
  at('first-academy-awards', 'Erste Oscarverleihung', 1929, [-118.3419, 34.1011], {
    summary: 'Die Feier im Roosevelt Hotel in Hollywood dauerte nur rund 15 Minuten; die Gewinner standen schon Monate vorher fest.',
    wiki: 'Oscarverleihung 1929',
  }),
  at('first-world-cup-final', 'Finale der ersten Fußball-Weltmeisterschaft', 1930, [-56.1528, -34.8945], {
    summary: 'Gastgeber Uruguay besiegte Argentinien im neu gebauten Estadio Centenario in Montevideo mit 4:2.',
    wiki: 'Fußball-Weltmeisterschaft 1930',
  }),
  at('haile-selassie-coronation', 'Kaiserkrönung Haile Selassies', 1930, [38.7517, 9.0378], {
    summary: 'In der Georgskathedrale in Addis Abeba wurde er zum Kaiser von Äthiopien gekrönt; die Rastafari verehren ihn bis heute.',
    wiki: 'Haile Selassie',
  }),
  at('earhart-atlantic-landing', 'Landung Amelia Earharts nach ihrem Alleinflug über den Atlantik', 1932, [-7.302, 55.035], {
    summary: 'Als erste Frau überquerte sie den Ozean allein im Flugzeug und landete nach 15 Stunden auf einer Weide bei Derry in Nordirland.',
    wiki: 'Amelia Earhart',
  }, { bufferKm: 2 }),
  at('hindenburg-fire', 'Brand des Luftschiffs Hindenburg', 1937, [-74.3257, 40.0304], {
    summary: 'Der deutsche Zeppelin ging bei der Landung in Lakehurst in New Jersey in Flammen auf; 36 Menschen starben.',
    wiki: 'LZ 129',
  }),
  at('nuclear-fission-discovery', 'Entdeckung der Kernspaltung', 1938, [13.2843, 52.448], {
    summary: 'Otto Hahn und Fritz Straßmann spalteten im Kaiser-Wilhelm-Institut für Chemie in Berlin-Dahlem Uran; Lise Meitner lieferte die Erklärung.',
    wiki: 'Entdeckung der Kernspaltung',
  }),
  at('ataturk-death', 'Tod Mustafa Kemal Atatürks', 1938, [29.0003, 41.0392], {
    summary: 'Der Gründer der Republik Türkei starb im Dolmabahçe-Palast in Istanbul, wo viele Uhren lange auf seine Todeszeit 9:05 Uhr gestellt blieben.',
    wiki: 'Mustafa Kemal Atatürk',
  }),
  at('trotsky-assassination', 'Ermordung Leo Trotzkis', 1940, [-99.1596, 19.3578], {
    summary: 'Stalins Agent Ramón Mercader erschlug den verbannten Revolutionär in dessen Haus in Coyoacán in Mexiko-Stadt mit einem Eispickel.',
    wiki: 'Leo Trotzki',
  }),
  at('us-pacific-fleet-attack', 'Japanischer Angriff auf die US-Pazifikflotte', 1941, [-157.95, 21.3649], {
    summary: 'Der Überraschungsangriff auf den Stützpunkt Pearl Harbor auf Hawaii brachte die USA in den Zweiten Weltkrieg.',
    wiki: 'Angriff auf Pearl Harbor',
  }, { bufferKm: 2 }),
  at('scholl-arrest', 'Verhaftung der Geschwister Scholl', 1943, [11.5805, 48.1508], {
    summary: 'Sophie und Hans Scholl von der Weißen Rose wurden beim Verteilen von Flugblättern gegen Hitler in der Universität München ertappt.',
    wiki: 'Geschwister Scholl',
  }),
  at('july-20-plot', 'Attentat vom 20. Juli auf Hitler', 1944, [21.4935, 54.0793], {
    summary: 'Stauffenbergs Bombe verfehlte ihr Ziel im Hauptquartier Wolfsschanze bei Kętrzyn (damals Rastenburg) im heutigen Polen.',
    wiki: 'Attentat vom 20. Juli 1944',
  }),
  at('anne-frank-arrest', 'Verhaftung Anne Franks', 1944, [4.884, 52.3752], {
    summary: 'Nach gut zwei Jahren im Versteck wurden das jüdische Mädchen und seine Familie im Hinterhaus der Prinsengracht 263 in Amsterdam entdeckt.',
    wiki: 'Anne Frank',
  }),
  at('first-atomic-test', 'Erster Atombombentest', 1945, [-106.4754, 33.6773], {
    summary: 'Die USA zündeten die Trinity-Bombe des Manhattan-Projekts in der Wüste von New Mexico, drei Wochen vor dem Abwurf auf Hiroshima.',
    wiki: 'Trinity-Test',
  }),
  at('hitler-suicide', 'Suizid Adolf Hitlers', 1945, [13.3815, 52.5125], {
    summary: 'Der Diktator erschoss sich im Führerbunker unter der Reichskanzlei in Berlin, als sowjetische Truppen schon in der Stadt kämpften.',
    wiki: 'Adolf Hitler',
  }),
  at('little-boy-bombing', 'Abwurf der Atombombe „Little Boy“', 1945, [132.4546, 34.3948], {
    summary: 'Der erste Einsatz einer Atombombe im Krieg zerstörte die japanische Stadt Hiroshima und tötete Zehntausende Menschen sofort.',
    wiki: 'Little Boy',
  }),
  at('un-charter-signing', 'Unterzeichnung der UN-Charta', 1945, [-122.4209, 37.7796], {
    summary: 'Vertreter von 50 Staaten gründeten im Veterans Building in San Francisco die Vereinten Nationen.',
    wiki: 'Charta der Vereinten Nationen',
  }),
  // 1946 to 1989
  at('nehru-independence-speech', 'Nehrus Rede zur Unabhängigkeit', 1947, [77.2081, 28.6172], {
    summary: 'Kurz vor Mitternacht verkündete der erste Premierminister Indiens im Parlament in Neu-Delhi das Ende der britischen Kolonialherrschaft.',
    wiki: 'Jawaharlal Nehru',
  }),
  at('gandhi-assassination', 'Ermordung Mahatma Gandhis', 1948, [77.2143, 28.6017], {
    summary: 'Ein Hindu-Nationalist erschoss den Führer der indischen Unabhängigkeitsbewegung auf dem Weg zum Gebet im Garten des Birla House in Neu-Delhi.',
    wiki: 'Mohandas Karamchand Gandhi',
  }),
  at('declaration-of-human-rights', 'Allgemeine Erklärung der Menschenrechte', 1948, [2.2884, 48.8622], {
    summary: 'Die Vereinten Nationen verabschiedeten sie im Palais de Chaillot in Paris; Eleanor Roosevelt hatte die Arbeit daran geleitet.',
    wiki: 'Allgemeine Erklärung der Menschenrechte',
  }),
  at('photo-51', 'Rosalind Franklins DNA-Aufnahme „Foto 51“', 1952, [-0.1161, 51.5119], {
    summary: 'Das Röntgenbild aus ihrem Labor am King’s College in London lieferte den entscheidenden Hinweis auf die Doppelhelix.',
    wiki: 'Foto 51',
  }),
  at('mother-teresa-hospice', 'Eröffnung von Mutter Teresas erstem Sterbehospiz', 1952, [88.3415, 22.5203], {
    summary: 'Neben dem Kali-Tempel in Kolkata (damals Kalkutta) pflegte die Ordensfrau Sterbende, die sonst auf der Straße geblieben wären.',
    wiki: 'Mutter Teresa',
  }),
  at('evita-death', 'Tod Evita Peróns', 1952, [-58.3981, -34.5844], {
    summary: 'Argentiniens First Lady starb mit 33 Jahren in der Präsidentenresidenz in Buenos Aires, an deren Stelle heute die Nationalbibliothek steht.',
    wiki: 'Eva Perón',
  }),
  at('elizabeth-ii-coronation', 'Krönung Elisabeths II.', 1953, [-0.1274, 51.4994], {
    summary: 'Die 27-jährige Königin wurde in der Westminster Abbey in London gekrönt, erstmals live im Fernsehen vor Millionen Zuschauern.',
    wiki: 'Krönung von Elisabeth II.',
  }),
  at('four-minute-mile', 'Erste Meile unter vier Minuten', 1954, [-1.2431, 51.7459], {
    summary: 'Der Medizinstudent Roger Bannister lief auf der Bahn an der Iffley Road in Oxford 3:59,4 Minuten.',
    wiki: 'Roger Bannister',
  }),
  at('rosa-parks-arrest', 'Verhaftung von Rosa Parks', 1955, [-86.3115, 32.377], {
    summary: 'Sie weigerte sich in Montgomery in Alabama, ihren Sitzplatz im Bus einem Weißen zu überlassen, was einen einjährigen Busboykott auslöste.',
    wiki: 'Rosa Parks',
  }),
  at('nkrumah-independence', 'Kwame Nkrumahs Ausrufung der Unabhängigkeit', 1957, [-0.2027, 5.5446], {
    summary: 'In Accra erklärte er Ghana von britischer Herrschaft frei, ein Vorbild für viele andere Kolonien in Afrika.',
    wiki: 'Kwame Nkrumah',
  }),
  at('eichmann-capture', 'Entführung Adolf Eichmanns', 1960, [-58.597, -34.4737], {
    summary: 'Israelische Agenten ergriffen den Organisator des Holocaust nahe seinem Haus in San Fernando bei Buenos Aires und brachten ihn vor Gericht.',
    wiki: 'Adolf Eichmann',
  }, { bufferKm: 2 }),
  at('bikila-marathon', 'Abebe Bikilas Marathonsieg barfuß', 1960, [12.4906, 41.8898], {
    summary: 'Der Äthiopier lief in Rom ohne Schuhe zu olympischem Gold; das Ziel lag nachts im Fackelschein am Konstantinsbogen.',
    wiki: 'Abebe Bikila',
  }),
  at('first-human-in-space', 'Start des ersten Menschen ins All', 1961, [63.3422, 45.9203], {
    summary: 'Juri Gagarin hob vom Kosmodrom Baikonur im heutigen Kasachstan ab und umrundete in 108 Minuten einmal die Erde.',
    wiki: 'Wostok 1',
  }),
  at('jfk-assassination', 'Ermordung John F. Kennedys', 1963, [-96.8084, 32.7788], {
    summary: 'Der US-Präsident wurde bei der Fahrt im offenen Wagen über die Dealey Plaza in Dallas erschossen.',
    wiki: 'Attentat auf John F. Kennedy',
  }),
  at('i-have-a-dream', 'Rede „I Have a Dream“', 1963, [-77.0502, 38.8893], {
    summary: 'Martin Luther King forderte vor rund 250.000 Menschen am Lincoln Memorial in Washington gleiche Rechte für Schwarze.',
    wiki: 'I Have a Dream',
  }),
  at('first-woman-in-space', 'Start der ersten Frau ins All', 1963, [63.3422, 45.9203], {
    summary: 'Walentina Tereschkowa hob vom Kosmodrom Baikonur im heutigen Kasachstan ab und umrundete in fast drei Tagen 48-mal die Erde.',
    wiki: 'Wostok 6',
  }),
  at('che-guevara-execution', 'Erschießung Che Guevaras', 1967, [-64.1983, -18.7956], {
    summary: 'Bolivianische Soldaten töteten den gefangenen Guerillaführer in der Dorfschule von La Higuera in Bolivien.',
    wiki: 'Che Guevara',
  }),
  at('first-heart-transplant', 'Erste Herztransplantation', 1967, [18.4631, -33.9411], {
    summary: 'Christiaan Barnard setzte im Groote-Schuur-Krankenhaus in Kapstadt einem Patienten ein fremdes Herz ein, mit dem dieser 18 Tage lebte.',
    wiki: 'Herztransplantation',
  }),
  at('first-pulsar', 'Jocelyn Bells Entdeckung des ersten Pulsars', 1967, [0.0326, 52.1674], {
    summary: 'Die Doktorandin bemerkte am Mullard-Observatorium bei Cambridge regelmäßige Radiosignale; den Nobelpreis dafür erhielt ihr Betreuer.',
    wiki: 'Jocelyn Bell Burnell',
  }),
  at('mlk-assassination', 'Ermordung von Martin Luther King', 1968, [-90.0576, 35.1345], {
    summary: 'Der Bürgerrechtler wurde auf dem Balkon des Lorraine Motels in Memphis erschossen, wo er streikende Müllarbeiter unterstützte.',
    wiki: 'Attentat auf Martin Luther King',
  }),
  at('black-power-salute', 'Black-Power-Gruß bei der olympischen Siegerehrung', 1968, [-99.1922, 19.3319], {
    summary: 'Die US-Sprinter Tommie Smith und John Carlos reckten im Olympiastadion von Mexiko-Stadt aus Protest gegen Rassismus die Faust.',
    wiki: 'Black-Power-Protest bei den Olympischen Spielen 1968',
  }),
  at('apollo-11-launch', 'Start von Apollo 11 zum Mond', 1969, [-80.6041, 28.6083], {
    summary: 'Neil Armstrong, Buzz Aldrin und Michael Collins hoben vom Kennedy Space Center in Florida zur ersten bemannten Mondlandung ab.',
    wiki: 'Apollo 11',
  }),
  at('beatles-rooftop-concert', 'Letztes Konzert der Beatles auf dem Dach', 1969, [-0.1395, 51.5106], {
    summary: 'Auf ihrem Bürohaus in der Savile Row in London spielten sie 42 Minuten lang, bis die Polizei einschritt.',
    wiki: 'Rooftop Concert',
  }),
  at('concorde-first-flight', 'Jungfernflug der Concorde', 1969, [1.3678, 43.635], {
    summary: 'Das britisch-französische Überschallflugzeug hob in Toulouse zu einem knapp halbstündigen Testflug ab.',
    wiki: 'Concorde',
  }, { bufferKm: 2 }),
  at('willy-brandt-kneeling', 'Kniefall Willy Brandts', 1970, [20.9941, 52.2494], {
    summary: 'Der Bundeskanzler kniete überraschend vor dem Denkmal für die Helden des Ghettos in Warschau nieder und bat stumm um Vergebung.',
    wiki: 'Kniefall von Warschau',
  }),
  at('olympic-hostage-crisis', 'Geiselnahme bei den Olympischen Spielen', 1972, [11.5492, 48.1797], {
    summary: 'Palästinensische Terroristen überfielen Israels Mannschaft im Olympischen Dorf in München; elf Israelis und ein Polizist starben.',
    wiki: 'Münchner Olympia-Attentat',
  }),
  at('allende-coup', 'Militärputsch gegen Salvador Allende', 1973, [-70.6538, -33.4429], {
    summary: 'Das Militär bombardierte den Präsidentenpalast La Moneda in Santiago de Chile; Allende starb und General Pinochet übernahm die Macht.',
    wiki: 'Putsch in Chile 1973',
  }),
  at('rumble-in-the-jungle', 'Boxkampf „Rumble in the Jungle“', 1974, [15.3222, -4.3381], {
    summary: 'Muhammad Ali schlug George Foreman im Stadion von Kinshasa im heutigen Kongo k. o. und wurde wieder Weltmeister.',
    wiki: 'Rumble in the Jungle',
  }),
  at('lucy-discovery', 'Fund des Urmenschen-Skeletts „Lucy“', 1974, [40.633, 11.167], {
    summary: 'Donald Johansons Team grub bei Hadar in Äthiopien das rund 3,2 Millionen Jahre alte Teilskelett eines Vormenschen aus.',
    wiki: 'Lucy',
  }, { bufferKm: 5 }),
  at('carnation-revolution', 'Nelkenrevolution', 1974, [-9.1406, 38.712], {
    summary: 'In einer Kaserne in Lissabon ergab sich Portugals Regierungschef den aufständischen Soldaten, denen die Menschen Nelken in die Gewehrläufe steckten.',
    wiki: 'Nelkenrevolution',
  }),
  at('apple-founding', 'Gründung von Apple', 1976, [-122.0689, 37.3403], {
    summary: 'Steve Jobs, Steve Wozniak und Ronald Wayne gründeten die Firma; die ersten Computer entstanden in Jobs’ Elternhaus in Los Altos in Kalifornien.',
    wiki: 'Apple',
  }),
  at('mothers-of-the-disappeared', 'Erster Protest der Mütter der Verschwundenen', 1977, [-58.3722, -34.6084], {
    summary: 'Auf der Plaza de Mayo in Buenos Aires fragten Frauen die Militärdiktatur öffentlich nach ihren verschleppten Kindern, danach jede Woche.',
    wiki: 'Madres de Plaza de Mayo',
  }),
  at('first-test-tube-baby', 'Geburt des ersten Retortenbabys', 1978, [-2.1217, 53.553], {
    summary: 'Louise Brown, das erste durch künstliche Befruchtung im Labor gezeugte Kind, kam im Krankenhaus von Oldham bei Manchester zur Welt.',
    wiki: 'Louise Brown',
  }),
  at('early-human-footprints', 'Mary Leakeys Fund 3,6 Millionen Jahre alter Fußspuren', 1978, [35.3524, -2.9962], {
    summary: 'Ihr Team legte in Laetoli in Tansania Abdrücke in Vulkanasche frei, die belegen, dass Vormenschen schon aufrecht gingen.',
    wiki: 'Mary Leakey',
  }, { bufferKm: 2 }),
  at('us-embassy-hostages', 'Geiselnahme in der US-Botschaft', [1979, 1981], [51.4238, 35.7081], {
    summary: 'Iranische Studenten besetzten die Botschaft in Teheran und hielten 52 Amerikaner 444 Tage lang fest.',
    wiki: 'Geiselnahme von Teheran',
  }),
  at('solidarity-founding', 'Gründung der Solidarność', 1980, [18.6494, 54.3606], {
    summary: 'Aus dem Streik auf der Danziger Leninwerft unter Lech Wałęsa entstand die erste freie Gewerkschaft im Ostblock.',
    wiki: 'Solidarność',
  }),
  at('john-lennon-murder', 'Ermordung John Lennons', 1980, [-73.976, 40.7765], {
    summary: 'Mark David Chapman erschoss den früheren Beatle vor dessen Wohnhaus, dem Dakota Building am Central Park in New York.',
    wiki: 'John Lennon',
  }),
  at('sadat-assassination', 'Ermordung Anwar as-Sadats', 1981, [31.3138, 30.0654], {
    summary: 'Islamisten in der Armee erschossen den ägyptischen Präsidenten bei einer Militärparade in Nasr City in Kairo.',
    wiki: 'Anwar as-Sadat',
  }),
  at('rainbow-warrior-sinking', 'Versenkung der Rainbow Warrior', 1985, [174.7722, -36.8424], {
    summary: 'Französische Agenten sprengten das Greenpeace-Schiff im Hafen von Auckland in Neuseeland, um Proteste gegen Atomtests zu verhindern.',
    wiki: 'Versenkung der Rainbow Warrior',
  }),
  at('dian-fossey-murder', 'Ermordung der Gorillaforscherin Dian Fossey', 1985, [29.4854, -1.4736], {
    summary: 'Die Amerikanerin, die jahrelang gegen Wilderer gekämpft hatte, wurde in ihrer Forschungsstation Karisoke in den Virunga-Vulkanen in Ruanda getötet.',
    wiki: 'Dian Fossey',
  }, { bufferKm: 2 }),
  at('olof-palme-assassination', 'Ermordung Olof Palmes', 1986, [18.0628, 59.3366], {
    summary: 'Schwedens Ministerpräsident wurde nach einem Kinobesuch auf der Straße Sveavägen in Stockholm erschossen; der Täter wurde nie zweifelsfrei ermittelt.',
    wiki: 'Olof Palme',
  }),
  at('hand-of-god', 'Maradonas „Hand Gottes“', 1986, [-99.1505, 19.3029], {
    summary: 'Argentiniens Kapitän erzielte im WM-Viertelfinale gegen England im Aztekenstadion in Mexiko-Stadt ein Tor mit der Hand, das zählte.',
    wiki: 'Hand Gottes (Fußball)',
  }),
  at('people-power-revolution', '„People Power“-Revolution um Corazon Aquino', 1986, [121.058, 14.604], {
    summary: 'Hunderttausende blockierten friedlich eine Hauptstraße in Quezon City bei Manila, bis Diktator Marcos floh und Aquino Präsidentin wurde.',
    wiki: 'EDSA-Revolution',
  }, { bufferKm: 2 }),
  at('mathias-rust-landing', 'Landung Mathias Rusts im Kleinflugzeug', 1987, [37.6232, 55.7507], {
    summary: 'Der 18-jährige Deutsche flog unbehelligt durch die sowjetische Luftabwehr und landete neben dem Roten Platz in Moskau.',
    wiki: 'Mathias Rust',
  }),
  at('tank-man', '„Tank Man“ stellt sich Panzern entgegen', 1989, [116.4005, 39.9065], {
    summary: 'Am Tag nach der Niederschlagung der Proteste stoppte ein Unbekannter nahe dem Tiananmen-Platz in Peking eine Panzerkolonne.',
    wiki: 'Tank Man',
  }),
  at('fall-of-the-wall', 'Mauerfall', 1989, [13.3986, 52.5547], {
    summary: 'Am 9. November öffnete der Grenzübergang Bornholmer Straße in Berlin als erster seine Schranken für die Menschen aus Ost-Berlin.',
    wiki: 'Berliner Mauer',
  }),
  at('world-wide-web-invention', 'Erfindung des World Wide Web', 1989, [6.0557, 46.233], {
    summary: 'Der Brite Tim Berners-Lee entwarf am Forschungszentrum CERN bei Genf ein System verknüpfter Seiten zum Austausch von Informationen.',
    wiki: 'World Wide Web',
  }),
  at('genscher-balcony-speech', 'Hans-Dietrich Genschers Balkonrede', 1989, [14.398, 50.0873], {
    summary: 'In der deutschen Botschaft in Prag verkündete der Außenminister Tausenden DDR-Flüchtlingen ihre Ausreise; der Rest ging im Jubel unter.',
    wiki: 'Hans-Dietrich Genscher',
  }),
  at('monday-demonstrations', 'Beginn der Montagsdemonstrationen', 1989, [12.3786, 51.3403], {
    summary: 'Nach dem Friedensgebet in der Leipziger Nikolaikirche forderten Menschen auf der Straße Freiheit; wenige Wochen später waren es Zehntausende.',
    wiki: 'Montagsdemonstrationen 1989/1990 in der DDR',
  }),
  // Since 1990
  at('mandela-release', 'Freilassung Nelson Mandelas', 1990, [19.0161, -33.8436], {
    summary: 'Nach 27 Jahren Haft verließ der Kämpfer gegen die Apartheid das Victor-Verster-Gefängnis bei Paarl in Südafrika.',
    wiki: 'Nelson Mandela',
  }),
  at('oetzi-discovery', 'Fund der Gletschermumie „Ötzi“', 1991, [10.84, 46.7789], {
    summary: 'Wanderer stießen am Tisenjoch in Südtirol, nahe der Grenze zu Österreich, auf einen über 5000 Jahre alten Toten im Eis.',
    wiki: 'Ötzi',
  }),
  at('first-womens-world-cup-final', 'Finale der ersten Frauenfußball-Weltmeisterschaft', 1991, [113.3206, 23.1378], {
    summary: 'Die USA besiegten Norwegen im Tianhe-Stadion im chinesischen Guangzhou vor über 60.000 Zuschauern mit 2:1.',
    wiki: 'Fußball-Weltmeisterschaft der Frauen 1991',
  }),
  at('mandela-inauguration', 'Amtseinführung Nelson Mandelas als Präsident', 1994, [28.212, -25.7402], {
    summary: 'Nach den ersten freien Wahlen wurde er vor den Union Buildings in Pretoria als erster schwarzer Präsident Südafrikas vereidigt.',
    wiki: 'Nelson Mandela',
  }),
  at('dolly-the-sheep', 'Geburt von Klonschaf Dolly', 1996, [-3.1694, 55.8582], {
    summary: 'Am Roslin-Institut bei Edinburgh kam das erste aus einer erwachsenen Körperzelle geklonte Säugetier zur Welt.',
    wiki: 'Dolly (Schaf)',
  }, { bufferKm: 2 }),
  at('diana-death', 'Unfalltod von Prinzessin Diana', 1997, [2.3011, 48.8642], {
    summary: 'Ihr Wagen prallte auf der Flucht vor Fotografen in der Unterführung an der Pont de l’Alma in Paris gegen einen Pfeiler.',
    wiki: 'Diana, Princess of Wales',
  }),
  at('good-friday-agreement', 'Unterzeichnung des Karfreitagsabkommens', 1998, [-5.842, 54.604], {
    summary: 'In Stormont in Belfast einigten sich die Parteien und beendeten drei Jahrzehnte Gewalt zwischen Protestanten und Katholiken in Nordirland.',
    wiki: 'Karfreitagsabkommen',
  }),
  at('cathy-freeman-gold', 'Olympiasieg Cathy Freemans über 400 Meter', 2000, [151.0634, -33.8472], {
    summary: 'Die Läuferin, die auch das olympische Feuer entzündet hatte, siegte in Sydney und feierte mit der Flagge der Aborigines.',
    wiki: 'Cathy Freeman',
  }),
  at('twin-towers-collapse', 'Einsturz der Twin Towers', 2001, [-74.0131, 40.7118], {
    summary: 'Terroristen von al-Qaida lenkten am 11. September zwei entführte Flugzeuge in die Türme des World Trade Center in New York.',
    wiki: 'Einsturz des World Trade Centers',
  }),
  at('first-elected-african-woman-president', 'Amtseinführung der ersten gewählten Präsidentin Afrikas', 2006, [-10.7957, 6.3018], {
    summary: 'Ellen Johnson Sirleaf, später Friedensnobelpreisträgerin, legte in Monrovia in Liberia nach langem Bürgerkrieg den Amtseid ab.',
    wiki: 'Ellen Johnson Sirleaf',
  }),
  at('iphone-presentation', 'Vorstellung des ersten iPhones', 2007, [-122.4041, 37.7831], {
    summary: 'Steve Jobs zeigte in einem Kongresszentrum in San Francisco ein Gerät, das iPod, Telefon und Internet vereinte.',
    wiki: 'iPhone (1. Generation)',
  }),
  at('hudson-landing', 'Notwasserung von Flugkapitän „Sully“', 2009, [-74.0046, 40.7695], {
    summary: 'Nach Vogelschlag setzte Chesley Sullenberger seinen Airbus auf dem Hudson River in New York auf; alle 155 Menschen überlebten.',
    wiki: 'US-Airways-Flug 1549',
  }),
  at('arab-spring-self-immolation', 'Selbstverbrennung, die den Arabischen Frühling auslöste', 2010, [9.4858, 35.0381], {
    summary: 'Der Gemüsehändler Mohamed Bouazizi zündete sich in Sidi Bouzid in Tunesien aus Verzweiflung über Behördenwillkür an.',
    wiki: 'Mohamed Bouazizi',
  }),
  at('bin-laden-killing', 'Tötung Osama bin Ladens', 2011, [73.2425, 34.1693], {
    summary: 'Ein US-Spezialkommando erschoss den Anführer von al-Qaida nachts in seinem Versteck in Abbottabad in Pakistan.',
    wiki: 'Operation Neptune Spear',
  }),
  at('goetze-world-cup-goal', 'Mario Götzes Siegtor im WM-Finale', 2014, [-43.2302, -22.9122], {
    summary: 'Sein Treffer in der Verlängerung gegen Argentinien machte Deutschland im Maracanã-Stadion in Rio de Janeiro zum vierten Mal zum Weltmeister.',
    wiki: 'Finale der Fußball-Weltmeisterschaft 2014',
  }),
  at('alphago-lee-sedol', 'Sieg der KI AlphaGo über den Go-Meister Lee Sedol', 2016, [126.975, 37.5707], {
    summary: 'In einem Hotel in Seoul gewann das Programm von Google DeepMind vier von fünf Partien gegen einen der weltbesten Spieler.',
    wiki: 'AlphaGo gegen Lee Sedol',
  }),
  at('greta-thunberg-strike', 'Erster Schulstreik Greta Thunbergs', 2018, [18.068, 59.3266], {
    summary: 'Die 15-Jährige setzte sich mit einem Schild vor den Reichstag in Stockholm und löste die weltweite Bewegung Fridays for Future aus.',
    wiki: 'Greta Thunberg',
  }),
  at('ever-given-grounding', 'Havarie der Ever Given', 2021, [32.5802, 30.0176], {
    summary: 'Das 400 Meter lange Containerschiff lief im Suezkanal in Ägypten auf Grund und blockierte den Welthandel sechs Tage lang.',
    wiki: 'Ever Given',
  }, { bufferKm: 2 }),
  at('shinzo-abe-assassination', 'Ermordung Shinzo Abes', 2022, [135.7836, 34.6941], {
    summary: 'Japans früherer Ministerpräsident wurde bei einer Wahlkampfrede vor dem Bahnhof Yamato-Saidaiji in Nara mit einer selbstgebauten Waffe erschossen.',
    wiki: 'Attentat auf Shinzō Abe',
  }),
]
