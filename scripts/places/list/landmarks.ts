import type { Entry, InfoEntry, LngLat } from '../types.ts'

/**
 * Landmarks: a coordinate plus a buffer whose size fits the object
 * (1 km for buildings, a few km for mountains, more for large natural sites).
 *
 * Each has a German summary for the reveal: one factual sentence of at most 25 words on what
 * the sight is and why it matters, plus the German Wikipedia article (`null` if there is none;
 * the link then goes to the English one). The English ones live in `en.ts`.
 */
const at = (id: string, name: string, point: LngLat, info: InfoEntry, bufferKm = 1): Entry => ({
  id,
  name,
  source: { kind: 'point', at: point, bufferKm },
  info,
})

export const landmarks: Entry[] = [
  // Germany, Austria, Switzerland
  at('brandenburg-gate', 'Brandenburger Tor', [13.3777, 52.5163], {
    summary: 'Klassizistisches Stadttor von 1791, lange Sinnbild der deutschen Teilung und seit dem Mauerfall Symbol der Wiedervereinigung.',
    wiki: 'Brandenburger Tor',
  }),
  at('reichstag', 'Reichstagsgebäude', [13.3762, 52.5186], {
    summary: 'Sitz des Deutschen Bundestags in Berlin, 1894 eröffnet, 1933 ausgebrannt und nach der Wiedervereinigung mit einer begehbaren Glaskuppel umgebaut.',
    wiki: 'Reichstagsgebäude',
  }),
  at('checkpoint-charlie', 'Checkpoint Charlie', [13.3904, 52.5075], {
    summary: 'Bekanntester Grenzübergang zwischen Ost- und West-Berlin, an dem sich 1961 sowjetische und amerikanische Panzer gegenüberstanden.',
    wiki: 'Checkpoint Charlie',
  }),
  at('berlin-tv-tower', 'Berliner Fernsehturm', [13.4094, 52.5208], {
    summary: 'Rund 368 Meter hoher Fernsehturm am Alexanderplatz, 1969 von der DDR errichtet und das höchste Bauwerk Deutschlands.',
    wiki: 'Berliner Fernsehturm',
  }),
  at('cologne-cathedral', 'Kölner Dom', [6.9583, 50.9413], {
    summary: 'Gotische Kathedrale am Rhein, über sechs Jahrhunderte lang gebaut, 1880 vollendet und UNESCO-Welterbe.',
    wiki: 'Kölner Dom',
  }),
  at('neuschwanstein', 'Schloss Neuschwanstein', [10.7498, 47.5576], {
    summary: 'Märchenschloss des bayerischen Königs Ludwig II. im Allgäu, ab 1869 erbaut und Inspiration für das Disney-Schloss.',
    wiki: 'Schloss Neuschwanstein',
  }),
  at('zugspitze', 'Zugspitze', [10.9863, 47.4211], {
    summary: 'Mit 2962 Metern der höchste Berg Deutschlands, an der Grenze zu Österreich im Wettersteingebirge.',
    wiki: 'Zugspitze',
  }, 2),
  at('elbphilharmonie', 'Elbphilharmonie', [9.9841, 53.5413], {
    summary: 'Konzerthaus in der Hamburger HafenCity, 2017 eröffnet, mit einem gläsernen Wellenaufbau auf einem alten Kaispeicher.',
    wiki: 'Elbphilharmonie',
  }),
  at('dresden-frauenkirche', 'Dresdner Frauenkirche', [13.7416, 51.0519], {
    summary: 'Barocke Kirche in Dresden, 1945 im Bombenkrieg zerstört und bis 2005 als Zeichen der Versöhnung wiederaufgebaut.',
    wiki: 'Frauenkirche (Dresden)',
  }),
  at('sanssouci', 'Schloss Sanssouci', [13.0384, 52.4043], {
    summary: 'Rokoko-Sommerschloss Friedrichs des Großen in Potsdam, umgeben von einem weitläufigen Park mit Weinbergterrassen.',
    wiki: 'Schloss Sanssouci',
  }),
  at('wartburg', 'Wartburg', [10.3062, 50.9665], {
    summary: 'Burg über Eisenach, in der Martin Luther 1521 das Neue Testament ins Deutsche übersetzte.',
    wiki: 'Wartburg',
  }),
  at('lorelei', 'Loreley', [7.73, 50.139], {
    summary: 'Schieferfelsen über einer engen Rheinkurve, bekannt aus der Sage von der Nixe, die Schiffer ins Verderben lockt.',
    wiki: 'Loreley',
  }),
  at('holstentor', 'Holstentor', [10.6797, 53.8662], {
    summary: 'Backsteingotisches Stadttor von Lübeck aus dem 15. Jahrhundert, Wahrzeichen der alten Hansestadt.',
    wiki: 'Holstentor',
  }),
  at('schoenbrunn', 'Schloss Schönbrunn', [16.3122, 48.1845], {
    summary: 'Barocke Sommerresidenz der Habsburger in Wien mit 1441 Räumen, Schlosspark und dem ältesten noch bestehenden Zoo der Welt.',
    wiki: 'Schloss Schönbrunn',
  }),
  at('st-stephens-cathedral', 'Stephansdom', [16.3731, 48.2085], {
    summary: 'Gotischer Dom im Herzen Wiens mit buntem Ziegeldach und 136 Meter hohem Südturm, Wahrzeichen der Stadt.',
    wiki: 'Stephansdom',
  }),
  at('matterhorn', 'Matterhorn', [7.6586, 45.9763], {
    summary: 'Fast pyramidenförmiger, 4478 Meter hoher Gipfel an der Grenze zwischen der Schweiz und Italien, 1865 erstmals bestiegen.',
    wiki: 'Matterhorn',
  }, 2),
  // Western Europe
  at('eiffel-tower', 'Eiffelturm', [2.2945, 48.8584], {
    summary: 'Eiserner Turm in Paris, für die Weltausstellung 1889 gebaut und mit rund 330 Metern Wahrzeichen Frankreichs.',
    wiki: 'Eiffelturm',
  }),
  at('louvre', 'Louvre', [2.3376, 48.8606], {
    summary: 'Ehemaliges Königsschloss in Paris, heute eines der größten Kunstmuseen der Welt mit der Mona Lisa und gläserner Pyramide.',
    wiki: 'Louvre',
  }),
  at('arc-de-triomphe', 'Arc de Triomphe', [2.295, 48.8738], {
    summary: 'Triumphbogen in Paris, von Napoleon 1806 in Auftrag gegeben, mit dem Grab des unbekannten Soldaten darunter.',
    wiki: 'Arc de Triomphe de l’Étoile',
  }),
  at('sacre-coeur', 'Sacré-Cœur', [2.3431, 48.8867], {
    summary: 'Weiße Basilika auf dem Montmartre, dem höchsten Hügel von Paris, 1914 fertiggestellt.',
    wiki: 'Sacré-Cœur de Montmartre',
  }),
  at('notre-dame', 'Notre-Dame de Paris', [2.3499, 48.853], {
    summary: 'Gotische Kathedrale auf der Pariser Île de la Cité, 1163 begonnen, 2019 schwer durch Feuer beschädigt und 2024 wiedereröffnet.',
    wiki: 'Kathedrale Notre-Dame de Paris',
  }),
  at('versailles', 'Schloss Versailles', [2.1204, 48.8049], {
    summary: 'Prunkschloss Ludwigs XIV. vor Paris, Machtzentrum des französischen Absolutismus mit Spiegelsaal und riesigem Park.',
    wiki: 'Schloss Versailles',
  }),
  at('mont-saint-michel', 'Mont-Saint-Michel', [-1.5115, 48.6361], {
    summary: 'Felseninsel mit Benediktinerabtei vor der Küste der Normandie, die bei Flut vom Meer umschlossen wird.',
    wiki: 'Le Mont-Saint-Michel',
  }),
  at('mont-blanc', 'Mont Blanc', [6.8652, 45.8326], {
    summary: 'Mit rund 4800 Metern der höchste Berg der Alpen, an der Grenze zwischen Frankreich und Italien.',
    wiki: 'Mont Blanc',
  }, 2),
  at('pont-du-gard', 'Pont du Gard', [4.5354, 43.9475], {
    summary: 'Dreistöckige römische Aquäduktbrücke in Südfrankreich aus dem 1. Jahrhundert, die Wasser nach Nîmes leitete.',
    wiki: 'Pont du Gard',
  }),
  at('big-ben', 'Big Ben', [-0.1246, 51.5007], {
    summary: 'Glockenturm am Londoner Parlament, eigentlich Elizabeth Tower, benannt nach seiner größten Glocke.',
    wiki: 'Big Ben',
  }),
  at('tower-bridge', 'Tower Bridge', [-0.0754, 51.5055], {
    summary: 'Klappbrücke über die Themse von 1894, deren neugotische Türme oft mit der London Bridge verwechselt werden.',
    wiki: 'Tower Bridge',
  }),
  at('buckingham-palace', 'Buckingham Palace', [-0.1419, 51.5014], {
    summary: 'Offizielle Londoner Residenz des britischen Königshauses, bekannt für die Wachablösung vor dem Tor.',
    wiki: 'Buckingham Palace',
  }),
  at('london-eye', 'London Eye', [-0.1196, 51.5033], {
    summary: 'Riesenrad am Südufer der Themse, zur Jahrtausendwende eröffnet und 135 Meter hoch.',
    wiki: 'London Eye',
  }),
  at('stonehenge', 'Stonehenge', [-1.8262, 51.1789], {
    summary: 'Rund 5000 Jahre alter Steinkreis in Südengland, dessen Steine nach Sonnenwenden ausgerichtet sind.',
    wiki: 'Stonehenge',
  }),
  at('edinburgh-castle', 'Edinburgh Castle', [-3.2008, 55.9486], {
    summary: 'Burg auf einem erloschenen Vulkanfelsen über Edinburgh, jahrhundertelang Festung und Sitz schottischer Könige.',
    wiki: 'Edinburgh Castle',
  }),
  at('giants-causeway', 'Giant’s Causeway', [-6.5116, 55.2408], {
    summary: 'Rund 40.000 sechseckige Basaltsäulen an der Küste Nordirlands, entstanden aus erkalteter Lava.',
    wiki: 'Giant’s Causeway',
  }),
  at('cliffs-of-moher', 'Cliffs of Moher', [-9.4309, 52.9715], {
    summary: 'Bis zu 214 Meter hohe Steilküste an der Westküste Irlands über dem Atlantik.',
    wiki: 'Cliffs of Moher',
  }, 2),
  at('atomium', 'Atomium', [4.3417, 50.8949], {
    summary: 'Für die Weltausstellung 1958 in Brüssel gebautes Modell eines Eisenkristalls, 165-milliardenfach vergrößert.',
    wiki: 'Atomium',
  }),
  at('kinderdijk', 'Windmühlen von Kinderdijk', [4.639, 51.884], {
    summary: 'Ensemble von 19 Windmühlen aus dem 18. Jahrhundert, die einen niederländischen Polder trockenhielten, UNESCO-Welterbe.',
    wiki: 'Kinderdijk',
  }),
  at('little-mermaid', 'Kleine Meerjungfrau', [12.5993, 55.6929], {
    summary: 'Kleine Bronzefigur im Hafen von Kopenhagen nach dem Märchen von Hans Christian Andersen, seit 1913 Wahrzeichen der Stadt.',
    wiki: 'Die kleine Meerjungfrau (Märchen)',
  }),
  at('preikestolen', 'Preikestolen', [6.1902, 58.9864], {
    summary: 'Felsplateau, das 604 Meter senkrecht über dem Lysefjord in Westnorwegen aufragt.',
    wiki: 'Preikestolen',
  }),
  at('north-cape', 'Nordkap', [25.7836, 71.1725], {
    summary: 'Steilklippe auf der Insel Magerøya, gilt als nördlichster Punkt Europas, mit Mitternachtssonne im Sommer.',
    wiki: 'Nordkap',
  }, 3),
  at('hallgrimskirkja', 'Hallgrímskirkja', [-21.9266, 64.1417], {
    summary: 'Größte Kirche Islands in Reykjavík, deren Betonturm an erkaltete Basaltsäulen erinnert.',
    wiki: 'Hallgrímskirkja',
  }),
  // Southern Europe
  at('colosseum', 'Kolosseum', [12.4922, 41.8902], {
    summary: 'Größtes Amphitheater des antiken Roms, im Jahr 80 eröffnet, Schauplatz von Gladiatorenkämpfen vor bis zu 50.000 Zuschauern.',
    wiki: 'Kolosseum',
  }),
  at('st-peters-basilica', 'Petersdom', [12.4534, 41.9022], {
    summary: 'Renaissancekirche im Vatikan über dem Grab des Apostels Petrus, mit Michelangelos Kuppel und Hauptkirche der Päpste.',
    wiki: 'Petersdom',
  }),
  at('sistine-chapel', 'Sixtinische Kapelle', [12.4545, 41.9029], {
    summary: 'Kapelle im Vatikan mit Michelangelos Deckenfresken, in der das Konklave den Papst wählt.',
    wiki: 'Sixtinische Kapelle',
  }),
  at('trevi-fountain', 'Trevi-Brunnen', [12.4833, 41.9009], {
    summary: 'Barocker Monumentalbrunnen in Rom, in den Besucher eine Münze werfen, um wiederzukommen.',
    wiki: 'Trevi-Brunnen',
  }),
  at('leaning-tower-of-pisa', 'Schiefer Turm von Pisa', [10.3966, 43.723], {
    summary: 'Glockenturm des Doms von Pisa, der sich schon während des Baus im 12. Jahrhundert im weichen Boden zu neigen begann.',
    wiki: 'Schiefer Turm von Pisa',
  }),
  at('st-marks-square', 'Markusplatz', [12.3397, 45.4341], {
    summary: 'Hauptplatz Venedigs vor dem Markusdom und dem Dogenpalast, einst Zentrum der Seerepublik.',
    wiki: 'Markusplatz',
  }),
  at('rialto-bridge', 'Rialtobrücke', [12.3358, 45.438], {
    summary: 'Älteste der vier Brücken über den Canal Grande in Venedig, als Steinbogen mit Ladenzeilen 1591 vollendet.',
    wiki: 'Rialtobrücke',
  }),
  at('pompeii', 'Pompeji', [14.485, 40.749], {
    summary: 'Römische Stadt, die beim Ausbruch des Vesuvs im Jahr 79 unter Asche begraben und so erhalten wurde.',
    wiki: 'Pompeji',
  }),
  at('vesuvius', 'Vesuv', [14.426, 40.821], {
    summary: 'Aktiver Vulkan über dem Golf von Neapel, dessen Ausbruch im Jahr 79 Pompeji und Herculaneum verschüttete.',
    wiki: 'Vesuv',
  }, 2),
  at('etna', 'Ätna', [14.9934, 37.751], {
    summary: 'Größter aktiver Vulkan Europas auf Sizilien, rund 3300 Meter hoch und einer der aktivsten Vulkane der Welt.',
    wiki: 'Ätna',
  }, 3),
  at('sagrada-familia', 'Sagrada Família', [2.1744, 41.4036], {
    summary: 'Basilika von Antoni Gaudí in Barcelona, seit 1882 im Bau und bis heute nicht vollendet.',
    wiki: 'Sagrada Família',
  }),
  at('alhambra', 'Alhambra', [-3.5881, 37.1761], {
    summary: 'Maurische Palastburg der Nasriden in Granada, berühmt für ihre Ornamente, Innenhöfe und Gärten.',
    wiki: 'Alhambra',
  }),
  at('guggenheim-bilbao', 'Guggenheim-Museum Bilbao', [-2.934, 43.2687], {
    summary: 'Kunstmuseum von Frank Gehry, 1997 eröffnet, dessen geschwungene Titanfassade Bilbaos Wandel zur Kulturstadt einleitete.',
    wiki: 'Guggenheim-Museum Bilbao',
  }),
  at('rock-of-gibraltar', 'Felsen von Gibraltar', [-5.3415, 36.144], {
    summary: 'Kalksteinfelsen an der Südspitze der Iberischen Halbinsel, britisches Überseegebiet und Heimat freilebender Berberaffen.',
    wiki: 'Felsen von Gibraltar',
  }),
  at('acropolis', 'Akropolis', [23.7257, 37.9715], {
    summary: 'Burgberg über Athen mit dem Parthenon und weiteren Tempeln aus dem 5. Jahrhundert vor Christus, Sinnbild der klassischen Antike.',
    wiki: 'Akropolis (Athen)',
  }),
  at('meteora', 'Meteora', [21.6306, 39.7217], {
    summary: 'Orthodoxe Klöster in Thessalien, die seit dem 14. Jahrhundert auf hohen Sandsteinfelsen thronen.',
    wiki: 'Meteora',
  }, 2),
  at('mount-olympus', 'Olymp', [22.3583, 40.0856], {
    summary: 'Mit 2918 Metern der höchste Berg Griechenlands, in der Mythologie Sitz der Götter um Zeus.',
    wiki: 'Olymp',
  }, 3),
  // Eastern Europe, Turkey
  at('prague-castle', 'Prager Burg', [14.4005, 50.0911], {
    summary: 'Burganlage über der Moldau mit dem Veitsdom, einst Sitz böhmischer Könige und heute des tschechischen Präsidenten.',
    wiki: 'Prager Burg',
  }),
  at('kremlin', 'Kreml', [37.6175, 55.752], {
    summary: 'Festung im Herzen Moskaus mit Palästen und Kathedralen, Sitz des russischen Präsidenten.',
    wiki: 'Moskauer Kreml',
  }),
  at('chernobyl', 'Kernkraftwerk Tschernobyl', [30.0989, 51.3894], {
    summary: 'Kernkraftwerk im Norden der Ukraine, in dem 1986 ein Reaktor explodierte, die schwerste Atomkatastrophe der Geschichte.',
    wiki: 'Kernkraftwerk Tschernobyl',
  }),
  at('baikonur', 'Kosmodrom Baikonur', [63.34, 45.95], {
    summary: 'Weltraumbahnhof in der Steppe Kasachstans, von dem 1957 Sputnik und 1961 Juri Gagarin starteten.',
    wiki: 'Kosmodrom Baikonur',
  }, 20),
  at('bran-castle', 'Schloss Bran', [25.3672, 45.5151], {
    summary: 'Burg in den Karpaten Siebenbürgens, die als Draculas Schloss vermarktet wird.',
    wiki: 'Schloss Bran',
  }),
  at('red-square', 'Roter Platz', [37.6208, 55.7539], {
    summary: 'Zentraler Platz Moskaus an der Kremlmauer mit der bunten Basilius-Kathedrale und dem Lenin-Mausoleum.',
    wiki: 'Roter Platz',
  }),
  at('elbrus', 'Elbrus', [42.4396, 43.3499], {
    summary: 'Erloschener Vulkan im Kaukasus und mit 5642 Metern der höchste Berg Europas.',
    wiki: 'Elbrus',
  }, 3),
  at('hagia-sophia', 'Hagia Sophia', [28.9802, 41.0086], {
    summary: 'Im Jahr 537 vollendete Kirche in Istanbul mit gewaltiger Kuppel, später Moschee, Museum und heute wieder Moschee.',
    wiki: 'Hagia Sophia',
  }),
  at('blue-mosque', 'Blaue Moschee', [28.9768, 41.0054], {
    summary: 'Sultan-Ahmed-Moschee in Istanbul von 1616 mit sechs Minaretten, benannt nach ihren blauen Kacheln im Inneren.',
    wiki: 'Sultan-Ahmed-Moschee',
  }),
  at('ephesus', 'Ephesos', [27.3417, 37.9411], {
    summary: 'Antike Großstadt an der türkischen Ägäisküste mit der Celsus-Bibliothek und dem Großen Theater.',
    wiki: 'Ephesos',
  }),
  at('cappadocia', 'Kappadokien', [34.8289, 38.6431], {
    summary: 'Landschaft in Zentralanatolien mit Feenkaminen aus Tuffstein, Höhlenkirchen und Heißluftballons.',
    wiki: 'Kappadokien',
  }, 10),
  at('mount-ararat', 'Ararat', [44.2983, 39.7016], {
    summary: 'Schneebedeckter Vulkan im Osten der Türkei, 5137 Meter hoch, nach der Bibel Landeplatz der Arche Noah.',
    wiki: 'Ararat',
  }, 5),
  at('gobekli-tepe', 'Göbekli Tepe', [38.9221, 37.2239], {
    summary: 'Rund 11.000 Jahre alte Kultanlage in Südostanatolien mit verzierten Steinpfeilern, eines der ältesten bekannten Monumentalbauwerke.',
    wiki: 'Göbekli Tepe',
  }),
  // Middle East, Asia
  at('petra', 'Petra', [35.4444, 30.3285], {
    summary: 'Felsenstadt der Nabatäer in Jordanien, deren Grabfassaden aus rotem Sandstein gemeißelt sind.',
    wiki: 'Petra (Jordanien)',
  }),
  at('dome-of-the-rock', 'Felsendom', [35.2353, 31.778], {
    summary: 'Islamisches Heiligtum mit goldener Kuppel auf dem Tempelberg in Jerusalem, um 691 vollendet.',
    wiki: 'Felsendom',
  }),
  at('kaaba', 'Kaaba', [39.8262, 21.4225], {
    summary: 'Würfelförmiges Heiligtum im Hof der Großen Moschee von Mekka, wichtigste Pilgerstätte des Islam.',
    wiki: 'Kaaba',
  }),
  at('burj-khalifa', 'Burj Khalifa', [55.2744, 25.1972], {
    summary: 'Wolkenkratzer in Dubai, mit 828 Metern seit 2010 das höchste Gebäude der Welt.',
    wiki: 'Burj Khalifa',
  }),
  at('sheikh-zayed-mosque', 'Scheich-Zayid-Moschee in Abu Dhabi', [54.4743, 24.4125], {
    summary: 'Größte Moschee der Vereinigten Arabischen Emirate, 2007 eröffnet, mit über 80 weißen Marmorkuppeln.',
    wiki: 'Scheich-Zayid-Moschee',
  }),
  at('persepolis', 'Persepolis', [52.8916, 29.9353], {
    summary: 'Ruinen der Residenzstadt der persischen Achämeniden-Könige im Iran, um 518 vor Christus von Dareios I. gegründet.',
    wiki: 'Persepolis',
  }),
  at('taj-mahal', 'Taj Mahal', [78.0421, 27.1751], {
    summary: 'Grabmal aus weißem Marmor in Agra, das der Mogulkaiser Shah Jahan für seine verstorbene Frau errichten ließ.',
    wiki: 'Taj Mahal',
  }),
  at('sigiriya', 'Sigiriya', [80.76, 7.957], {
    summary: 'Rund 200 Meter hoher Felsen in Sri Lanka mit den Ruinen einer Königsfestung aus dem 5. Jahrhundert.',
    wiki: 'Sigiriya',
  }),
  at('gateway-of-india', 'Gateway of India', [72.8347, 18.922], {
    summary: 'Triumphbogen am Hafen von Mumbai von 1924, durch den 1948 die letzten britischen Truppen Indien verließen.',
    wiki: 'Gateway of India',
  }),
  at('harmandir-sahib', 'Harmandir Sahib', [74.8765, 31.62], {
    summary: 'Goldener Tempel in Amritsar inmitten eines heiligen Wasserbeckens, wichtigstes Heiligtum der Sikhs.',
    wiki: 'Harmandir Sahib',
  }),
  at('mount-everest', 'Mount Everest', [86.925, 27.9881], {
    summary: 'Mit 8849 Metern der höchste Berg der Erde, im Himalaya an der Grenze zwischen Nepal und China, 1953 erstbestiegen.',
    wiki: 'Mount Everest',
  }, 3),
  at('k2', 'K2', [76.5133, 35.8808], {
    summary: 'Mit 8611 Metern der zweithöchste Berg der Erde, im Karakorum zwischen Pakistan und China und gefürchtet schwer zu besteigen.',
    wiki: 'K2',
  }, 3),
  at('potala-palace', 'Potala-Palast', [91.1172, 29.6578], {
    summary: 'Palastburg in Lhasa auf über 3600 Metern Höhe, bis 1959 Winterresidenz der Dalai Lamas.',
    wiki: 'Potala-Palast',
  }),
  at('forbidden-city', 'Verbotene Stadt', [116.3972, 39.9169], {
    summary: 'Kaiserpalast in Peking, fast 500 Jahre lang Sitz der Ming- und Qing-Kaiser und heute Palastmuseum.',
    wiki: 'Verbotene Stadt',
  }),
  at('tiananmen-square', 'Tiananmen-Platz', [116.3912, 39.9055], {
    summary: 'Riesiger Platz im Zentrum Pekings vor der Verbotenen Stadt, Schauplatz der 1989 niedergeschlagenen Proteste.',
    wiki: 'Tian’anmen-Platz',
  }),
  at('terracotta-army', 'Terrakotta-Armee', [109.2785, 34.3841], {
    summary: 'Tausende lebensgroße Tonkrieger, die das Grab des ersten chinesischen Kaisers bei Xi’an bewachen, 1974 entdeckt.',
    wiki: 'Mausoleum Qin Shihuangdis',
  }),
  at('mount-fuji', 'Fuji', [138.7274, 35.3606], {
    summary: 'Ebenmäßiger Vulkankegel und mit 3776 Metern höchster Berg Japans, heiliger Berg und Motiv unzähliger Kunstwerke.',
    wiki: 'Fuji (Vulkan)',
  }, 3),
  at('tokyo-skytree', 'Tokyo Skytree', [139.8107, 35.7101], {
    summary: 'Fernsehturm in Tokio, 2012 eröffnet und mit 634 Metern der höchste Turm der Welt.',
    wiki: 'Tokyo Skytree',
  }),
  at('hiroshima-peace-memorial', 'Friedensdenkmal in Hiroshima', [132.4536, 34.3955], {
    summary: 'Ruine einer Ausstellungshalle nahe dem Explosionszentrum der Atombombe von 1945, als Mahnmal für den Frieden erhalten.',
    wiki: 'Friedensdenkmal in Hiroshima',
  }),
  at('fushimi-inari', 'Fushimi Inari-Taisha', [135.778, 34.967], {
    summary: 'Shinto-Schrein in Kyōto, dessen Pfade von Tausenden orangeroter Torii-Tore gesäumt den Berg Inari hinaufführen.',
    wiki: 'Fushimi Inari-Taisha',
  }, 1.5), // from the main hall up to the summit of Mount Inari
  at('angkor-wat', 'Angkor Wat', [103.867, 13.4125], {
    summary: 'Tempelanlage der Khmer in Kambodscha aus dem 12. Jahrhundert, das größte religiöse Bauwerk der Welt.',
    wiki: 'Angkor Wat',
  }),
  at('ha-long-bay', 'Halong-Bucht', [107.08, 20.91], {
    summary: 'Bucht in Nordvietnam mit fast 2000 Kalksteininseln, die steil aus dem smaragdgrünen Wasser ragen.',
    wiki: 'Halong-Bucht',
  }, 15),
  at('petronas-towers', 'Petronas Towers', [101.7117, 3.1579], {
    summary: 'Zwillingstürme in Kuala Lumpur, mit 452 Metern von 1998 bis 2004 die höchsten Gebäude der Welt.',
    wiki: 'Petronas Towers',
  }),
  at('marina-bay-sands', 'Marina Bay Sands', [103.8607, 1.2834], {
    summary: 'Hotelkomplex in Singapur aus drei Türmen, die oben ein schiffsförmiger Dachpark mit Pool verbindet.',
    wiki: 'Marina Bay Sands',
  }),
  at('borobudur', 'Borobudur', [110.2038, -7.6079], {
    summary: 'Buddhistischer Stufentempel auf Java aus dem 9. Jahrhundert, die größte buddhistische Tempelanlage der Welt.',
    wiki: 'Borobudur',
  }),
  at('bagan', 'Bagan', [94.8597, 21.1717], {
    summary: 'Alte Königsstadt in Myanmar, deren Ebene am Irrawaddy mit über 2000 buddhistischen Tempeln und Pagoden übersät ist.',
    wiki: 'Bagan',
  }, 5),
  at('shwedagon-pagoda', 'Shwedagon-Pagode', [96.1494, 16.7991], {
    summary: 'Vergoldete, rund 100 Meter hohe Stupa in Yangon, das wichtigste buddhistische Heiligtum Myanmars.',
    wiki: 'Shwedagon',
  }),
  at('wat-arun', 'Wat Arun', [100.4885, 13.7439], {
    summary: 'Tempel der Morgenröte am Ufer des Chao Phraya in Bangkok, dessen Hauptturm mit Porzellanscherben verziert ist.',
    wiki: 'Wat Arun',
  }),
  at('puncak-jaya', 'Puncak Jaya', [137.1583, -4.0789], {
    summary: 'Mit 4884 Metern höchster Berg Ozeaniens und der höchste Inselberg der Erde, auf Neuguinea in Indonesien.',
    wiki: 'Puncak Jaya',
  }, 3),
  // Africa
  at('pyramids-of-giza', 'Pyramiden von Gizeh', [31.1342, 29.9792], {
    summary: 'Rund 4500 Jahre alte Königsgräber bei Kairo, deren Cheops-Pyramide als einziges der sieben antiken Weltwunder erhalten ist.',
    wiki: 'Pyramiden von Gizeh',
  }),
  at('sphinx', 'Sphinx von Gizeh', [31.1376, 29.9753], {
    summary: 'Riesige Kalksteinfigur mit Löwenkörper und Menschenkopf vor den Pyramiden von Gizeh, rund 4500 Jahre alt.',
    wiki: 'Große Sphinx von Gizeh',
  }),
  at('abu-simbel', 'Abu Simbel', [31.6258, 22.3372], {
    summary: 'Zwei Felsentempel von Ramses II. in Südägypten, die in den 1960ern vor dem Nasser-Stausee versetzt wurden.',
    wiki: 'Tempel von Abu Simbel',
  }),
  at('karnak', 'Karnak-Tempel', [32.6573, 25.7188], {
    summary: 'Riesige Tempelanlage bei Luxor, über fast 2000 Jahre erweitert, mit dem Säulensaal von 134 Säulen.',
    wiki: 'Karnak-Tempel',
  }),
  at('valley-of-the-kings', 'Tal der Könige', [32.6018, 25.7405], {
    summary: 'Wüstental bei Luxor mit den Felsgräbern der Pharaonen des Neuen Reichs, darunter das Grab Tutanchamuns.',
    wiki: 'Tal der Könige',
  }),
  at('kilimanjaro', 'Kilimandscharo', [37.3556, -3.0674], {
    summary: 'Freistehendes Vulkanmassiv in Tansania mit Gletschern nahe dem Äquator, mit 5895 Metern der höchste Berg Afrikas.',
    wiki: 'Kilimandscharo',
  }, 8),
  at('ngorongoro', 'Ngorongoro-Krater', [35.588, -3.1618], {
    summary: 'Riesiger Einbruchkrater eines Vulkans in Tansania, in dessen Grund Löwen, Elefanten und Nashörner leben.',
    wiki: 'Ngorongoro',
  }, 10),
  at('lalibela', 'Felsenkirchen von Lalibela', [39.0431, 12.0316], {
    summary: 'Elf mittelalterliche Kirchen in Äthiopien, die aus dem gewachsenen Fels gehauen wurden und bis heute genutzt werden.',
    wiki: 'Felsenkirchen von Lalibela',
  }),
  at('great-mosque-of-djenne', 'Große Moschee von Djenné', [-4.5553, 13.9051], {
    summary: 'Größtes Lehmbauwerk der Welt in Mali, 1907 errichtet und jedes Jahr von der Stadtgemeinschaft neu verputzt.',
    wiki: 'Große Moschee von Djenné',
  }),
  at('victoria-falls', 'Victoriafälle', [25.8572, -17.9243], {
    summary: 'Wasserfall des Sambesi an der Grenze von Sambia und Simbabwe, fast 1700 Meter breit und über 100 Meter hoch.',
    wiki: 'Victoriafälle',
  }),
  at('table-mountain', 'Tafelberg', [18.4039, -33.9628], {
    summary: 'Flacher Tafelberg über Kapstadt, über den oft eine Wolkendecke als Tischtuch fließt.',
    wiki: 'Tafelberg (Südafrika)',
  }, 2),
  at('cape-of-good-hope', 'Kap der Guten Hoffnung', [18.4735, -34.3568], {
    summary: 'Felsiges Kap an der Südwestspitze Afrikas, das Seefahrer seit dem 15. Jahrhundert auf dem Weg nach Indien umrundeten.',
    wiki: 'Kap der Guten Hoffnung',
  }, 2),
  // North America
  at('empire-state-building', 'Empire State Building', [-73.9857, 40.7484], {
    summary: 'Art-déco-Wolkenkratzer in Manhattan, 1931 eröffnet und fast 40 Jahre lang das höchste Gebäude der Welt.',
    wiki: 'Empire State Building',
  }),
  at('times-square', 'Times Square', [-73.9855, 40.758], {
    summary: 'Platz in Manhattan mit riesigen Leuchtreklamen und Broadway-Theatern, bekannt für den Silvester-Ball-Drop.',
    wiki: 'Times Square',
  }),
  at('brooklyn-bridge', 'Brooklyn Bridge', [-73.9969, 40.7061], {
    summary: 'Hängebrücke über den East River von 1883, die Manhattan mit Brooklyn verbindet, damals die längste der Welt.',
    wiki: 'Brooklyn Bridge',
  }),
  at('central-park', 'Central Park', [-73.9654, 40.7829], {
    summary: 'Großer angelegter Stadtpark mitten in Manhattan, 1858 eröffnet und einer der meistbesuchten Parks der USA.',
    wiki: 'Central Park',
  }, 2),
  at('white-house', 'Weißes Haus', [-77.0365, 38.8977], {
    summary: 'Amts- und Wohnsitz des US-Präsidenten in Washington, D.C., seit 1800 bewohnt.',
    wiki: 'Weißes Haus',
  }),
  at('niagara-falls', 'Niagarafälle', [-79.0742, 43.0799], {
    summary: 'Drei Wasserfälle des Niagara River an der Grenze zwischen Kanada und den USA, mit gewaltiger Wassermenge.',
    wiki: 'Niagarafälle',
  }),
  at('cn-tower', 'CN Tower', [-79.3871, 43.6426], {
    summary: 'Rund 553 Meter hoher Fernsehturm in Toronto, von 1976 bis 2007 das höchste freistehende Bauwerk der Welt.',
    wiki: 'CN Tower',
  }),
  at('golden-gate-bridge', 'Golden Gate Bridge', [-122.4783, 37.8199], {
    summary: 'Rote Hängebrücke über die Einfahrt der Bucht von San Francisco, 1937 eröffnet.',
    wiki: 'Golden Gate Bridge',
  }),
  at('hollywood-sign', 'Hollywood Sign', [-118.3217, 34.1341], {
    summary: 'Riesiger weißer Schriftzug in den Hügeln über Los Angeles, 1923 als Werbung aufgestellt und Symbol der Filmindustrie.',
    wiki: 'Hollywood Sign',
  }),
  at('space-needle', 'Space Needle', [-122.3493, 47.6205], {
    summary: 'Aussichtsturm in Seattle mit untertassenförmiger Spitze, für die Weltausstellung 1962 gebaut.',
    wiki: 'Space Needle',
  }),
  at('mount-rushmore', 'Mount Rushmore', [-103.4591, 43.8791], {
    summary: 'In den Granit der Black Hills gehauene Köpfe der US-Präsidenten Washington, Jefferson, Theodore Roosevelt und Lincoln.',
    wiki: 'Mount Rushmore National Memorial',
  }),
  at('hoover-dam', 'Hoover Dam', [-114.7377, 36.016], {
    summary: 'Bogenstaumauer am Colorado River zwischen Nevada und Arizona, 1936 fertiggestellt, die den Lake Mead aufstaut.',
    wiki: 'Hoover Dam',
  }),
  at('area-51', 'Area 51', [-115.8386, 37.2465], {
    summary: 'Geheimes Testgelände der US-Luftwaffe in der Wüste Nevadas, um das sich viele UFO-Verschwörungsmythen ranken.',
    wiki: 'Area 51',
  }, 5),
  at('kennedy-space-center', 'Kennedy Space Center', [-80.6508, 28.5861], {
    summary: 'Weltraumbahnhof der NASA in Florida, von dem die Apollo-Missionen zum Mond und die Space Shuttles starteten.',
    wiki: 'Kennedy Space Center',
  }, 5),
  at('old-faithful', 'Old Faithful', [-110.8281, 44.4605], {
    summary: 'Geysir im Yellowstone-Nationalpark, der etwa alle eineinhalb Stunden verlässlich ausbricht.',
    wiki: 'Old Faithful',
  }),
  at('half-dome', 'Half Dome', [-119.5332, 37.746], {
    summary: 'Granitkuppel im Yosemite-Nationalpark, deren eine Seite als fast senkrechte Wand abbricht, Ziel für Kletterer.',
    wiki: 'Half Dome',
  }, 2),
  at('gateway-arch', 'Gateway Arch', [-90.185, 38.6246], {
    summary: 'Edelstahlbogen in St. Louis, 192 Meter hoch, Symbol der Westausdehnung der USA.',
    wiki: 'Gateway Arch National Park',
  }),
  at('las-vegas-strip', 'Las Vegas Strip', [-115.172, 36.1147], {
    summary: 'Prachtstraße von Las Vegas mit riesigen Casinohotels und Nachbauten von Eiffelturm, Venedig und Pyramiden.',
    wiki: 'Las Vegas Strip',
  }, 4),
  at('monument-valley', 'Monument Valley', [-110.1098, 36.998], {
    summary: 'Tal im Navajo-Gebiet an der Grenze von Utah und Arizona mit roten Tafelbergen, bekannt aus Westernfilmen.',
    wiki: 'Monument Valley',
  }, 10),
  at('denali', 'Denali', [-151.0074, 63.0692], {
    summary: 'Mit 6190 Metern der höchste Berg Nordamerikas, in Alaska.',
    wiki: 'Denali',
  }, 5),
  at('chichen-itza', 'Chichén Itzá', [-88.5686, 20.6843], {
    summary: 'Ruinenstadt der Maya auf Yucatán mit der Stufenpyramide El Castillo, an der zur Tagundnachtgleiche eine Schattenschlange erscheint.',
    wiki: 'Chichén Itzá',
  }),
  at('teotihuacan', 'Teotihuacán', [-98.8438, 19.6925], {
    summary: 'Ruinen einer der größten Städte des alten Amerika bei Mexiko-Stadt, mit Sonnen- und Mondpyramide.',
    wiki: 'Teotihuacán',
  }, 2),
  at('popocatepetl', 'Popocatépetl', [-98.6234, 19.0234], {
    summary: 'Aktiver Vulkan rund 70 Kilometer südöstlich von Mexiko-Stadt, mit 5426 Metern der zweithöchste Berg Mexikos.',
    wiki: 'Popocatépetl',
  }, 3),
  at('tikal', 'Tikal', [-89.6236, 17.222], {
    summary: 'Große Maya-Stadt im Regenwald Guatemalas, deren Tempelpyramiden über das Blätterdach hinausragen.',
    wiki: 'Tikal',
  }, 2),
  // Habana Vieja municipality: the old town and the harbour front
  // South America
  at('machu-picchu', 'Machu Picchu', [-72.545, -13.1631], {
    summary: 'Inka-Stadt aus dem 15. Jahrhundert auf einem Bergsattel in den Anden Perus, 1911 weltbekannt geworden.',
    wiki: 'Machu Picchu',
  }),
  at('nazca-lines', 'Nazca-Linien', [-75.12, -14.71], {
    summary: 'Riesige in den Wüstenboden Südperus gescharrte Linien und Tierfiguren, die erst aus der Luft ganz erkennbar sind.',
    wiki: 'Nazca-Linien',
  }, 5), // covers the main figures on the plateau
  at('christ-the-redeemer', 'Cristo Redentor', [-43.2105, -22.9519], {
    summary: 'Rund 30 Meter hohe Christusstatue mit ausgebreiteten Armen auf dem Corcovado über Rio de Janeiro, 1931 eingeweiht.',
    wiki: 'Cristo Redentor (Rio de Janeiro)',
  }),
  at('sugarloaf-mountain', 'Zuckerhut', [-43.1566, -22.9486], {
    summary: 'Granitkegel an der Einfahrt der Guanabara-Bucht in Rio de Janeiro, per Seilbahn erreichbar.',
    wiki: 'Zuckerhut (Felsen)',
  }),
  // The neighbourhood: the crescent between the beach and the hills
  {
    id: 'copacabana',
    name: 'Copacabana',
    source: { kind: 'osm', relations: [5514744] },
    info: {
      summary: 'Rund vier Kilometer langer Stadtstrand in Rio de Janeiro mit geschwungenem Mosaikpflaster an der Promenade.',
      wiki: 'Copacabana (Rio de Janeiro)',
    },
  },
  at('iguazu-falls', 'Iguazú-Wasserfälle', [-54.4367, -25.6953], {
    summary: 'Hunderte Wasserfälle auf fast drei Kilometern Breite an der Grenze zwischen Argentinien und Brasilien.',
    wiki: 'Iguazú-Wasserfälle',
  }, 2),
  at('angel-falls', 'Salto Ángel', [-62.5355, 5.9675], {
    summary: 'Mit 979 Metern der höchste Wasserfall der Erde, der von einem Tafelberg in Venezuela stürzt.',
    wiki: 'Salto Ángel',
  }, 2),
  at('salar-de-uyuni', 'Salar de Uyuni', [-67.4891, -20.1338], {
    summary: 'Größte Salzpfanne der Erde im Hochland Boliviens, die nach Regen zum riesigen Spiegel wird.',
    wiki: 'Salar de Uyuni',
  }, 40),
  at('aconcagua', 'Aconcagua', [-70.0109, -32.6532], {
    summary: 'Mit 6961 Metern der höchste Berg Amerikas, in den argentinischen Anden.',
    wiki: 'Aconcagua',
  }, 3),
  at('perito-moreno', 'Perito-Moreno-Gletscher', [-73.0486, -50.4967], {
    summary: 'Gletscher in Patagonien, dessen bis zu 70 Meter hohe Abbruchkante regelmäßig Eisberge in den Lago Argentino kalbt.',
    wiki: 'Perito-Moreno-Gletscher',
  }, 3),
  at('vinicunca', 'Vinicunca', [-71.3033, -13.8697], {
    summary: 'Regenbogenberg in den Anden Perus, dessen Hänge durch Mineralien in Streifen von Rot bis Türkis gefärbt sind.',
    wiki: 'Vinicunca',
  }, 2),
  at('ahu-tongariki', 'Moai von Ahu Tongariki', [-109.2769, -27.1257], {
    summary: 'Größte Zeremonialplattform der Osterinsel mit 15 aufgerichteten Moai-Statuen, die dem Land zugewandt sind.',
    wiki: null,
  }), // Easter Island, Chile
  // Oceania
  at('sydney-opera-house', 'Sydney Opera House', [151.2153, -33.8568], {
    summary: 'Opernhaus am Hafen von Sydney mit segelförmigen Dachschalen, 1973 eröffnet und UNESCO-Welterbe.',
    wiki: 'Sydney Opera House',
  }),
  at('sydney-harbour-bridge', 'Sydney Harbour Bridge', [151.2108, -33.8523], {
    summary: 'Stählerne Bogenbrücke über den Hafen von Sydney, 1932 eröffnet und von Einheimischen Kleiderbügel genannt.',
    wiki: 'Sydney Harbour Bridge',
  }),
  at('uluru', 'Uluru', [131.0369, -25.3444], {
    summary: 'Gewaltiger Sandsteinmonolith im Herzen Australiens, heiliger Ort der Anangu, der bei Sonnenuntergang rot leuchtet.',
    wiki: 'Uluru',
  }, 3),
  at('kosciuszko', 'Mount Kosciuszko', [148.2636, -36.4559], {
    summary: 'Mit 2228 Metern der höchste Berg des australischen Festlands, in den Snowy Mountains.',
    wiki: 'Mount Kosciuszko',
  }, 3),
  at('hobbiton', 'Hobbiton-Filmset', [175.6809, -37.8579], {
    summary: 'Filmkulisse des Auenlands aus den Herr-der-Ringe- und Hobbit-Filmen auf einer Schaffarm in Neuseeland.',
    wiki: null,
  }),
  {
    id: 'great-barrier-reef',
    name: 'Great Barrier Reef',
    source: { kind: 'marine', names: ['Great Barrier Reef'] },
    info: {
      summary: 'Größtes Korallenriffsystem der Erde vor der Küste von Queensland, über 2300 Kilometer lang und vom Weltall aus sichtbar.',
      wiki: 'Great Barrier Reef',
    },
  },
  // Antarctica
  at('mount-vinson', 'Mount Vinson', [-85.6172, -78.5254], {
    summary: 'Mit 4892 Metern der höchste Berg der Antarktis, im Ellsworthgebirge, erst 1966 erstbestiegen.',
    wiki: 'Vinson-Massiv',
  }, 3),
]
