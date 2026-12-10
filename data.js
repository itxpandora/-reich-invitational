// ===== EDITAR ACÁ =====
const TORNEO = 'Reich Invitational';           // nombre del torneo (cuando lo tengas)
const REGION = 'las';              // región para los links de League of Graphs
const BO = { fecha: 3, semis: 3, final: 5 }; // Best of por fase

// players: 'Nombre#TAG'. Sin '#' = pendiente (sin link). Logo: assets/logos/<id>.png
const TEAMS = [
  { id: 'ygg1', name: 'YGG 1', logo: 'assets/logos/ygg1.png', players: ['GeorgeMyte#YGG', 'GetRektSai#YGG', 'Shirox#YGG', 'Mato#YGG', 'Pandora#YGG'] },
  { id: 'ygg2', name: 'YGG 2', logo: 'assets/logos/ygg2.png', players: ['ElJoan#LAS', 'papadepchero#YGG', 'RefuerzoDeJamon#YGG', 'Kaiv#YGG', 'AleSze#YGG'] },
  { id: 'tr1', name: 'TR 1', logo: 'assets/logos/tr1.png', players: ['ManSit0#URU', 'TR Sora#ete', 'BAIFO#GOAT', 'TR skaip#NASHE', 'TR Bully#ARC'] },
  { id: 'tr2', name: 'TR 2', logo: 'assets/logos/tr2.png', players: ['ProyectoSG#LAS', 'pucho#URU', 'MilanesaEnj0yer#LAS', 'R34 kaisa#00000', 'TR zero#ete'] },
  { id: 'hlf', name: 'HLF', logo: 'assets/logos/hlf.png', players: ['TR Mate#HLF', 'Giova#HLF', 'Amadeus#HLF', 'Gabys#upset', 'Yu Narukami#HLF'] },
  { id: 'clg', name: 'CLG', logo: 'assets/logos/clg.png', players: ['Cloverston#LAS', 'Niigkaku#NGK', 'Karmiakabane#LAS', 'CLG Kevincitoo12#2002', 'Caldo de Gato#LAS'] },
];

// Foto de perfil: ID del ícono de LoL por player, ej: 'GeorgeMyte#YGG': 4568
const ICONS = {
  "GeorgeMyte#YGG": 6499,
  "GetRektSai#YGG": 6092,
  "Shirox#YGG": 6806,
  "Mato#YGG": 6251,
  "Pandora#YGG": 3543,
  "ElJoan#LAS": 3863,
  "papadepchero#YGG": 784,
  "RefuerzoDeJamon#YGG": 4550,
  "Kaiv#YGG": 7333,
  "AleSze#YGG": 5970,
  "ManSit0#URU": 6379,
  "TR Sora#ete": 1640,
  "BAIFO#GOAT": 539,
  "TR skaip#NASHE": 6793,
  "TR Bully#ARC": 6584,
  "ProyectoSG#LAS": 7131,
  "pucho#URU": 6296,
  "MilanesaEnj0yer#LAS": 4074,
  "R34 kaisa#00000": 6882,
  "TR zero#ete": 1212,
  "TR Mate#HLF": 6638,
  "Giova#HLF": 10005,
  "Amadeus#HLF": 7120,
  "Gabys#upset": 29,
  "Yu Narukami#HLF": 1212,
  "Cloverston#LAS": 7332,
  "Niigkaku#NGK": 5917,
  "Karmiakabane#LAS": 6503,
  "CLG Kevincitoo12#2002": 7249,
  "Caldo de Gato#LAS": 5639
};
const RANKS = {
  "GeorgeMyte#YGG": ["EMERALD","III",67],
  "GetRektSai#YGG": ["GRANDMASTER","I",970],
  "Shirox#YGG": ["EMERALD","IV",56],
  "Mato#YGG": ["DIAMOND","I",63],
  "Pandora#YGG": ["GOLD","II",14],
  "ElJoan#LAS": ["DIAMOND","IV",34],
  "papadepchero#YGG": ["PLATINUM","I",12],
  "RefuerzoDeJamon#YGG": ["PLATINUM","III",1],
  "Kaiv#YGG": ["GOLD","IV",59],
  "AleSze#YGG": ["EMERALD","II",25],
  "ManSit0#URU": ["SILVER","II",90],
  "TR Sora#ete": ["PLATINUM","I",6],
  "BAIFO#GOAT": ["MASTER","I",310],
  "TR skaip#NASHE": ["DIAMOND","I",75],
  "TR Bully#ARC": ["EMERALD","IV",19],
  "ProyectoSG#LAS": ["EMERALD","I",75],
  "pucho#URU": ["DIAMOND","IV",25],
  "MilanesaEnj0yer#LAS": ["GRANDMASTER","I",933],
  "R34 kaisa#00000": ["PLATINUM","IV",37],
  "TR zero#ete": ["PLATINUM","IV",46],
  "TR Mate#HLF": ["GOLD","I",41],
  "Giova#HLF": ["PLATINUM","III",14],
  "Amadeus#HLF": ["EMERALD","II",81],
  "Gabys#upset": ["EMERALD","I",23],
  "Yu Narukami#HLF": ["EMERALD","III",80],
  "Cloverston#LAS": ["GOLD","II",3],
  "Niigkaku#NGK": ["PLATINUM","IV",58],
  "Karmiakabane#LAS": ["EMERALD","IV",0],
  "Caldo de Gato#LAS": ["SILVER","II",81]
};
const MASTERY = {
  "GeorgeMyte#YGG": [["Aatrox","Aatrox",158,1704266],["Volibear","Volibear",23,223012],["Lulu","Lulu",15,186466],["Zac","Zac",17,161334],["Ornn","Ornn",13,117020]],
  "GetRektSai#YGG": [["RekSai","Rek'Sai",291,3258045],["Xayah","Xayah",28,281938],["Vex","Vex",22,214555],["Ahri","Ahri",19,184320],["Anivia","Anivia",18,170508]],
  "Shirox#YGG": [["Katarina","Katarina",168,1886373],["LeeSin","Lee Sin",39,398508],["Ahri","Ahri",26,274193],["Ryze","Ryze",18,175312],["Vayne","Vayne",13,149929]],
  "Mato#YGG": [["Twitch","Twitch",46,471851],["Akali","Akali",32,324067],["Zed","Zed",26,262542],["MasterYi","Maestro Yi",21,211397],["Yasuo","Yasuo",15,187991]],
  "Pandora#YGG": [["Yuumi","Yuumi",65,698055],["Milio","Milio",35,358249],["Lux","Lux",23,291522],["Lulu","Lulu",17,160499],["Soraka","Soraka",11,97277]],
  "ElJoan#LAS": [["Riven","Riven",24,230931],["Gangplank","Gangplank",16,142155],["Yasuo","Yasuo",14,128121],["Graves","Graves",13,116639],["Zed","Zed",13,115919]],
  "papadepchero#YGG": [["Pantheon","Pantheon",51,568495],["Sion","Sion",26,265022],["Rakan","Rakan",24,251392],["Jax","Jax",16,175461],["Nautilus","Nautilus",14,154512]],
  "RefuerzoDeJamon#YGG": [["Jhin","Jhin",80,879033],["Xerath","Xerath",15,183184],["Amumu","Amumu",10,116026],["Thresh","Thresh",10,85228],["Azir","Azir",10,79071]],
  "Kaiv#YGG": [["Samira","Samira",37,373960],["Briar","Briar",12,106670],["Yone","Yone",11,86958],["Kayn","Kayn",10,79503],["Vayne","Vayne",10,77213]],
  "AleSze#YGG": [["Sivir","Sivir",45,469940],["Pyke","Pyke",40,411199],["Leona","Leona",24,236581],["Ashe","Ashe",22,213433],["Khazix","Kha'Zix",19,201739]],
  "ManSit0#URU": [["Heimerdinger","Heimerdinger",20,196357],["Tryndamere","Tryndamere",20,195509],["Gragas","Gragas",18,163678],["Pantheon","Pantheon",14,125622],["Trundle","Trundle",13,114239]],
  "TR Sora#ete": [["Illaoi","Illaoi",56,588214],["Poppy","Poppy",22,246782],["Shaco","Shaco",22,215912],["Mordekaiser","Mordekaiser",20,211211],["Thresh","Thresh",20,189271]],
  "BAIFO#GOAT": [["Anivia","Anivia",148,1626417],["Mel","Mel",33,329762],["Zac","Zac",21,228224],["LeeSin","Lee Sin",15,177461],["Lux","Lux",18,172443]],
  "TR skaip#NASHE": [["Yasuo","Yasuo",17,206797],["LeeSin","Lee Sin",15,172968],["Azir","Azir",11,138879],["Jayce","Jayce",10,127096],["Zed","Zed",11,123686]],
  "TR Bully#ARC": [["Neeko","Neeko",54,569299],["Karma","Karma",48,503060],["Nami","Nami",35,351060],["Seraphine","Seraphine",32,317828],["Lulu","Lulu",26,257110]],
  "ProyectoSG#LAS": [["Shaco","Shaco",56,589878],["Jhin","Jhin",30,304109],["Yasuo","Yasuo",24,248242],["MasterYi","Maestro Yi",18,190427],["Ashe","Ashe",16,148278]],
  "pucho#URU": [["MasterYi","Maestro Yi",100,1067548],["Fiddlesticks","Fiddlesticks",51,528709],["Nunu","Nunu y Willump",24,235696],["Nocturne","Nocturne",23,220982],["Maokai","Maokai",22,207920]],
  "MilanesaEnj0yer#LAS": [["Katarina","Katarina",23,219019],["Yasuo","Yasuo",22,208689],["Fiora","Fiora",21,204230],["Zed","Zed",15,151390],["LeeSin","Lee Sin",12,142306]],
  "R34 kaisa#00000": [["Kaisa","Kai'Sa",45,470007],["Caitlyn","Caitlyn",21,204123],["Qiyana","Qiyana",19,178439],["Vayne","Vayne",18,173203],["Jinx","Jinx",13,117483]],
  "TR zero#ete": [["Rell","Rell",15,132159],["Naafiri","Naafiri",14,126229],["Yuumi","Yuumi",14,123414],["Nautilus","Nautilus",13,110124],["DrMundo","Dr. Mundo",11,95996]],
  "TR Mate#HLF": [["Yone","Yone",35,353979],["Zed","Zed",14,119806],["Galio","Galio",11,95934],["Pantheon","Pantheon",10,83794],["Mordekaiser","Mordekaiser",10,79739]],
  "Giova#HLF": [["Neeko","Neeko",14,163812],["Mordekaiser","Mordekaiser",16,159019],["Jhin","Jhin",13,145060],["Vladimir","Vladimir",12,135228],["LeeSin","Lee Sin",14,119747]],
  "Amadeus#HLF": [["Katarina","Katarina",66,715392],["Vladimir","Vladimir",50,519337],["Yasuo","Yasuo",21,204776],["Irelia","Irelia",18,172652],["Viego","Viego",17,153666]],
  "Gabys#upset": [["Zeri","Zeri",62,655284],["Jayce","Jayce",50,518902],["Aphelios","Aphelios",34,344223],["Ezreal","Ezreal",31,308576],["Riven","Riven",30,302424]],
  "Yu Narukami#HLF": [["Viego","Viego",22,210087],["Yasuo","Yasuo",17,160040],["Yone","Yone",14,146724],["Sett","Sett",14,128323],["Ezreal","Ezreal",14,122508]],
  "Cloverston#LAS": [["Sion","Sion",64,672733],["Garen","Garen",27,264688],["Kled","Kled",22,208936],["Jax","Jax",21,205518],["Ekko","Ekko",16,143830]],
  "Niigkaku#NGK": [["Gwen","Gwen",36,367875],["Diana","Diana",32,317621],["Graves","Graves",29,288656],["LeeSin","Lee Sin",18,199097],["Camille","Camille",18,171620]],
  "Karmiakabane#LAS": [["Lissandra","Lissandra",33,331098],["Mordekaiser","Mordekaiser",25,250326],["Lux","Lux",22,229118],["Katarina","Katarina",17,179042],["Vi","Vi",18,171781]],
  "CLG Kevincitoo12#2002": [["Akali","Akali",19,178110],["Lux","Lux",14,146256],["Kayn","Kayn",14,123379],["Briar","Briar",14,123104],["Poppy","Poppy",10,100378]],
  "Caldo de Gato#LAS": [["Maokai","Maokai",28,284074],["Lillia","Lillia",26,260513],["Belveth","Bel'Veth",20,213284],["Xerath","Xerath",21,203889],["Morgana","Morgana",16,185272]]
};

// Partidos: [local, visitante, scoreLocal, scoreVisitante] (scores opcionales)
const FECHAS = [
  [['ygg1', 'clg'], ['tr1', 'ygg2'], ['hlf', 'tr2']],
  [['ygg1', 'ygg2'], ['clg', 'tr2'], ['tr1', 'hlf']],
  [['ygg1', 'tr2'], ['ygg2', 'hlf'], ['clg', 'tr1']],
  [['ygg1', 'hlf'], ['tr2', 'tr1'], ['ygg2', 'clg']],
  [['ygg1', 'tr1'], ['hlf', 'clg'], ['tr2', 'ygg2']],
];
// Playoffs: ids de equipo o texto libre; se reemplazan a mano al definirse
const SEMIS = [['1° puesto', '4° puesto'], ['2° puesto', '3° puesto']];
const FINAL = [['Ganador SF 1', 'Ganador SF 2']];
const ROLES = {};
const LOSER_SEMIS = [['Perdedor SF 1', 'Perdedor SF 2', null, null]];
const LOSER_FINAL = [['Perdedor Final', 'Ganador LB 1', null, null]];
const GRAND_FINAL = [['Ganador Final', 'Ganador LB 2', null, null]];

// Puntos iniciales para la tabla de posiciones; se administran desde el panel.
const POINTS = Object.fromEntries(TEAMS.map(t => [t.id, 0]));

