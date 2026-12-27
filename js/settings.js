// settings.js - part of Historia (see DESIGN.md for how the files fit together).
//  All the numbers you can change to experiment, the places and eras,
//  the kinds of job, the villagers, and small helper functions.
//  The big tables (crops, tiles, items, techs, events) are in js/data/.

// ---------------------------------------------------------------------
//  SETTINGS - numbers you can change to experiment
// ---------------------------------------------------------------------
const TILE_SIZE = 32;      // each tile is 32 x 32 pixels (at normal zoom)
const MAP_WIDTH = 80;      // how many tiles across
const MAP_HEIGHT = 60;     // how many tiles down

// The game window. It's smaller than the map, so it works like a camera
// looking at one part of the map at a time. Its size is the player's UI
// size option (UI_SIZES in options.js; normal is 800 x 576).
const VIEW_WIDTH = UI_SIZES[options.uiSize].width;
const VIEW_HEIGHT = UI_SIZES[options.uiSize].height;
// The canvas itself is drawn at the screen's real size (so text stays sharp
// in full screen), SCREEN_ZOOM times the view size; the cameras zoom by the
// same amount, so every layout still uses VIEW_WIDTH x VIEW_HEIGHT ("view
// pixels"). Between 1 and 3 (more would only slow weak graphics cards).
// Screenshot mode (shots.js) keeps 1, so screenshots stay the same size.
const SCREEN_ZOOM = SHOT ? 1 : Phaser.Math.Clamp(Math.min(
  window.screen.width * (window.devicePixelRatio || 1) / VIEW_WIDTH,
  window.screen.height * (window.devicePixelRatio || 1) / VIEW_HEIGHT), 1, 3);
const TEXT_RESOLUTION = SCREEN_ZOOM;   // texts are drawn this many times finer
const BOTTOM_BAR_HEIGHT = 34;   // the bar along the bottom of the screen (Villagers, Build)
const TOP_BAR_HEIGHT = 32;      // the bar along the top (Menu, speed, date, stability, food)

// The speed buttons on the top bar, in order (+ and - step through them):
// speed 0 = paused; icon: a key of UI_ICONS (data/icons.js).
const GAME_SPEEDS = [
  { speed: 0, icon: 'pause', name: 'Pause (Space)' },
  { speed: 1, icon: 'speed1', name: 'Normal speed (1×)' },
  { speed: 2, icon: 'speed2', name: 'Fast (2×)' },
  { speed: 3, icon: 'speed3', name: 'Faster (3×)' },
  { speed: 5, icon: 'speed5', name: 'Very fast (5×)' },
  { speed: 10, icon: 'speed10', name: 'Fastest (10×): let the years go by' },
];

const CAMERA_SPEED = 500;  // how fast the camera moves, in pixels per second
const MIN_ZOOM = 0.5;      // most zoomed out (see more of the map)
const RIGHT_DRAG = 10;     // pixels the mouse moves with the right button down before it's a drag, not a click
const MAX_ZOOM = 2;        // most zoomed in (see things bigger)

// The places you can found your village in, chosen on the start screen:
// the continents (see the decision log in DESIGN.md; no Antarctica, where
// no one lived in any of the game's eras). Each is one typical land of it.
// Each place has its own land:
//   groundName:   what the open ground is called (shown by hover info)
//   groundColors: two shades, in a checkerboard so you can see the tiles
//   leafColor:    the color of tree tops
//   treeChance / bushChance: how much of the land is trees / berry bushes
//                            (0.12 = 12% of tiles)
//   rockChance: how much of it is rock, gathered into hills (see HILLS)
//   temperature: how warm it is outdoors by day in each season, in °C
//   climate: what each season means for farming there (left out:
//         DEFAULT_CLIMATE, the French year). See climate.js:
//           farming: for spring, summer, autumn and winter of the calendar,
//                    the farming season it is there: 'Spring' = the growing
//                    starts, 'Winter' = nothing grows (some places have none)
//                    (each year must have one first day of 'Spring' and of 'Summer')
//           start:   the season a new village is founded in (0 = spring): when
//                    the growing starts, so there's time to farm
//           rest:    why nothing grows then (a key of RESTS), or null
//           restName: what that time is called there
//           spoil, dry: optional, its own numbers for SPOIL.season and BLAZE.season
//   eras: what each era is like there (see ERAS): when it begins
//         (fromYear), its description, who raids, the names of its
//         people and how it buries its dead (burial). Anything left out
//         comes from ERAS.
// name, description: shown on the start screen (and the name top-left).
// The keys must stay (saves remember their place by key). Saves from
// before continents (place 'france') load as Europe (see SAVE_MIGRATIONS).
const PLACES = {
  // France, as the game had it before continents.
  europe: {
    name: 'Europe',
    description: 'A village in France: green farmland, mild winters',
    groundName: 'Grass', groundColors: [0x547e64, 0x4e755d], leafColor: 0x165a4c,
    treeChance: 0.10, bushChance: 0.05, rockChance: 0.04,
    temperature: [12, 21, 12, 4],   // °C outdoors by day: spring, summer, autumn, winter (see COLD)
    eras: {
      prehistory: {
        description: 'Farmers of the early Bronze Age, long before writing reaches Gaul',
        raiders: 'Raiders from another tribe',
        // No names are recorded from this time: these are made up.
        names: {
          female: ['Ama', 'Bela', 'Dana', 'Ena', 'Ila', 'Mara', 'Suna', 'Tala'],
          male: ['Aro', 'Bren', 'Doran', 'Ekko', 'Kar', 'Oru', 'Tal', 'Venn'],
        },
      },
      // From about 600 BC, when the Greeks founded Massalia and writing reached Gaul.
      classical: {
        fromYear: -600,
        description: 'Roman Gaul, in the long peace of the Empire',
        hall: { name: 'Curia', furniture: 'lectern', power: 0.4 },   // where a Roman town's council met
        raiders: 'Brigands',
        burial: 'pyre',   // Romans and Gauls mostly burned their dead...
        burialLater: { from: 250, style: 'grave' },   // ...until burying took over, during the 200s
        names: {
          female: ['Julia', 'Claudia', 'Secundina', 'Marcella', 'Lucilla', 'Prima', 'Severa', 'Vera'],
          male: ['Marcus', 'Lucius', 'Gaius', 'Sextus', 'Titus', 'Secundus', 'Togirix', 'Cintus'],
        },
      },
      // From 476, the fall of the Western Roman Empire.
      medieval: {
        fromYear: 476,
        description: 'The kingdom of France, in the years of the war with England',
        raiders: 'Bandits',
        burial: 'churchyard',
        worship: ['Shrine', 'Church', 'Cathedral'],   // (see CHURCH)
        names: {
          female: ['Marie', 'Jeanne', 'Perrette', 'Aalis', 'Isabeau', 'Agnès', 'Guillemette', 'Alips'],
          male: ['Jehan', 'Pierre', 'Guillaume', 'Colin', 'Thomas', 'Robin', 'Martin', 'Gautier'],
        },
      },
      earlyModern: {
        fromYear: 1500,
        description: 'The France of Henri IV, at peace after the Wars of Religion',
        raiders: 'Deserters and brigands',
        burial: 'churchyard',
        worship: ['Shrine', 'Church', 'Cathedral'],   // (see CHURCH)
        names: {
          female: ['Marguerite', 'Catherine', 'Anne', 'Françoise', 'Madeleine', 'Louise', 'Marie', 'Jacqueline'],
          male: ['Jean', 'François', 'Nicolas', 'Antoine', 'Jacques', 'Louis', 'Étienne', 'Pierre'],
        },
      },
      // From 1789, the Revolution.
      modern: {
        fromYear: 1789,
        description: 'The French countryside as the railways arrive',
        hall: { name: 'Mairie', furniture: 'researchTable', power: 0.6 },   // every commune has one since the Revolution
        raiders: 'Brigands',
        burial: 'churchyard',
        worship: ['Shrine', 'Church', 'Cathedral'],   // (see CHURCH)
        names: {
          female: ['Joséphine', 'Eugénie', 'Rosalie', 'Victorine', 'Céline', 'Augustine', 'Mathilde', 'Marie'],
          male: ['Joseph', 'Auguste', 'Victor', 'Eugène', 'Émile', 'Léon', 'Jules', 'Henri'],
        },
      },
    },
  },
  // Northern China, on the Yellow River: hot summers, cold dry winters.
  asia: {
    name: 'Asia',
    description: 'A village in northern China: loess fields, hot summers, cold dry winters',
    groundName: 'Grass', groundColors: [0x676633, 0x605f2f], leafColor: 0x165a4c,
    treeChance: 0.07, bushChance: 0.05, rockChance: 0.05,
    temperature: [14, 26, 14, -3],
    eras: {
      prehistory: {
        description: 'Millet farmers on the Yellow River, before bronze',
        hall: { name: 'Great house', furniture: 'hearth', power: 0.3 },   // a big house with a hearth in the middle of the village, as at Banpo
        raiders: 'Raiders from another clan',
        burial: 'grave',   // mounds came with the later Zhou
        // No names are recorded from this time: these are made up.
        names: {
          female: ['Ai', 'Lan', 'Mei', 'Nu', 'Shi', 'Ya', 'Yu', 'Zhu'],
          male: ['Ba', 'Gan', 'Hou', 'Kun', 'Mao', 'Shun', 'Tai', 'Yao'],
        },
      },
      // From 1046 BC, the Zhou: written records, states and the classics.
      classical: {
        fromYear: -1046,
        description: 'Han China, in the long peace after the great wars',
        hall: { name: "Elders' hall", furniture: 'hearth', power: 0.4 },
        raiders: 'Bandits',
        names: {
          female: ['Ying', 'Hui', 'Jun', 'Zhen', 'Lan', 'Yan', 'Shu', 'Ji'],
          male: ['Guang', 'Wu', 'Ping', 'Xin', 'Yi', 'Bo', 'Liang', 'Chao'],
        },
      },
      // From 220, the fall of the Han.
      medieval: {
        fromYear: 220,
        description: 'China under the Mongol Yuan, as floods and famine spread',
        hall: { name: 'Village temple', furniture: 'shrine', power: 0.5 },
        raiders: 'Bandits and rebels',
        names: {
          female: ['Yuhua', 'Qing', 'Lian', 'Xiu', 'Ruyi', 'Fang', 'Cuilan', 'Miaoyin'],
          male: ['Wen', 'Jie', 'Ming', 'Shan', 'Fu', 'Gui', 'Rong', 'Bao'],
        },
      },
      // From 1368, the Ming.
      earlyModern: {
        fromYear: 1368,
        description: 'Ming China, in the late years of the Wanli Emperor',
        hall: { name: 'Ancestral hall', furniture: 'altar', power: 0.5 },   // where a clan honoured its ancestors and settled its affairs
        raiders: 'Bandits and deserters',
        names: {
          female: ['Yulan', 'Xiulan', 'Cuiying', 'Shuzhen', 'Lihua', 'Guiying', 'Qiaoniang', 'Meiniang'],
          male: ['Wenming', 'Dacheng', 'Yongan', 'Zhiyuan', 'Shiqing', 'Guocai', 'Tianfu', 'Jinbao'],
        },
      },
      // From 1839, the Opium War.
      modern: {
        fromYear: 1839,
        description: 'Qing China, as the Opium Wars shake the old order',
        hall: { name: 'Ancestral hall', furniture: 'altar', power: 0.5 },
        raiders: 'Rebels and bandits',
        names: {
          female: ['Shuying', 'Guilan', 'Yuzhen', 'Fengying', 'Xiuzhen', 'Suzhen', 'Lanying', 'Jinhua'],
          male: ['Dexin', 'Fuxing', 'Changgeng', 'Youcai', 'Wanli', 'Shoushan', 'Jiahe', 'Zhongshan'],
        },
      },
    },
  },
  // The Sahel of West Africa, on the Niger: dry grass, warm all year.
  africa: {
    name: 'Africa',
    description: 'A village in the Sahel of West Africa: dry grassland, warm all year',
    groundName: 'Dry grass', groundColors: [0xa2a947, 0x979d42], leafColor: 0x165a4c,
    treeChance: 0.04, bushChance: 0.04, rockChance: 0.04,
    temperature: [39, 34, 35, 32],   // (Mopti: hottest in spring, before the rains)
    // The rains come from June to September. From then on it's dry.
    climate: { farming: ['Winter', 'Spring', 'Summer', 'Winter'], start: 1, rest: 'drought', restName: 'the dry season',
      spoil: [1, 1.5, 1, 1], dry: [1.5, 0.6, 1, 1.5] },
    eras: {
      prehistory: {
        description: 'Herders and millet farmers of a greener Sahel',
        raiders: 'Raiders from another clan',
        // No names are recorded from before the empires: these are made up.
        names: {
          female: ['Ama', 'Dene', 'Kani', 'Nene', 'Sadi', 'Tene', 'Wuri', 'Yaba'],
          male: ['Bori', 'Dogo', 'Gado', 'Kamo', 'Sabe', 'Tano', 'Waro', 'Zube'],
        },
      },
      // From about 500 BC, when iron working spread along the Niger.
      classical: {
        fromYear: -500,
        description: 'The middle Niger, where Djenné-Djeno grows rich on trade',
        hall: { name: "Elders' house", furniture: 'hearth', power: 0.4 },
        raiders: 'Raiders from the desert',
        names: {
          female: ['Ama', 'Dene', 'Kani', 'Nene', 'Sadi', 'Tene', 'Wuri', 'Yaba'],
          male: ['Bori', 'Dogo', 'Gado', 'Kamo', 'Sabe', 'Tano', 'Waro', 'Zube'],
        },
      },
      // From about 750: the empire of Ghana, and trade across the Sahara.
      medieval: {
        fromYear: 750,
        description: 'The empire of Mali, in the years after Mansa Musa',
        hall: { name: 'Council vestibule', furniture: 'hearth', power: 0.5 },   // the entrance house where a Mande chief received people
        raiders: 'Raiders from the desert',
        worship: ['Shrine', 'Mosque', 'Great mosque'],   // (see CHURCH)
        names: {
          female: ['Kassi', 'Sogolon', 'Nana', 'Sira', 'Kadiatou', 'Fanta', 'Mariama', 'Djeneba'],
          male: ['Musa', 'Mamadou', 'Bakary', 'Sekou', 'Fode', 'Lansana', 'Karamoko', 'Siriman'],
        },
      },
      // From 1464, the rise of Songhai.
      earlyModern: {
        fromYear: 1464,
        description: 'The Niger bend, after the fall of Songhai',
        hall: { name: 'Council vestibule', furniture: 'hearth', power: 0.5 },
        raiders: 'Raiders and slavers',
        worship: ['Shrine', 'Mosque', 'Great mosque'],   // (see CHURCH)
        names: {
          female: ['Aissata', 'Fatoumata', 'Hawa', 'Kadidia', 'Aminata', 'Bintou', 'Oumou', 'Kadja'],
          male: ['Mahmud', 'Ishaq', 'Daoud', 'Alfa', 'Boubacar', 'Hamadou', 'Issa', 'Moussa'],
        },
      },
      // From 1804, the Sokoto jihad.
      modern: {
        fromYear: 1804,
        description: 'The Sokoto Caliphate and the kingdoms of the Sahel',
        hall: { name: "Chief's council house", furniture: 'hearth', power: 0.5 },
        raiders: 'Raiders from a rival emirate',
        worship: ['Shrine', 'Mosque', 'Great mosque'],   // (see CHURCH)
        names: {
          female: ['Hadiza', 'Maryam', 'Habiba', 'Hauwa', 'Zainab', 'Saratu', 'Ladi', 'Asma'],
          male: ['Usman', 'Bello', 'Abdullahi', 'Umaru', 'Garba', 'Audu', 'Haruna', 'Yakubu'],
        },
      },
    },
  },
  // The eastern woodlands: thick forest, cold winters.
  northAmerica: {
    name: 'North America',
    description: 'A village in the eastern woodlands: deep forest, cold winters',
    groundName: 'Grass', groundColors: [0x239063, 0x21865c], leafColor: 0x165a4c,
    treeChance: 0.16, bushChance: 0.06, rockChance: 0.03,
    temperature: [11, 23, 11, -4],
    eras: {
      prehistory: {
        description: 'Hunters and gatherers of the woodlands, planting their first seeds',
        hall: { name: 'Council fire', furniture: 'hearth', power: 0.3 },
        raiders: 'Raiders from another band',
        // No names are recorded from before contact: these are made up.
        names: {
          female: ['Aki', 'Hala', 'Kaya', 'Mika', 'Nita', 'Sena', 'Tewa', 'Wena'],
          male: ['Ahan', 'Kele', 'Tawen', 'Wesok', 'Odo', 'Sakim', 'Taku', 'Wiyo'],
        },
      },
      // From about 500 BC: the Woodland peoples, mounds and pottery.
      classical: {
        fromYear: -500,
        description: 'The Hopewell woodlands, where mounds are raised and trade goes far',
        raiders: 'Raiders from another people',
        names: {
          female: ['Aki', 'Hala', 'Kaya', 'Mika', 'Nita', 'Sena', 'Tewa', 'Wena'],
          male: ['Ahan', 'Kele', 'Tawen', 'Wesok', 'Odo', 'Sakim', 'Taku', 'Wiyo'],
        },
      },
      // From about 800: the Mississippian towns and maize fields.
      medieval: {
        fromYear: 800,
        description: 'The Mississippian towns, with their great earthen mounds',
        hall: { name: 'Council house', furniture: 'hearth', power: 0.5 },
        raiders: 'Warriors from a rival town',
        names: {
          female: ['Aki', 'Hala', 'Kaya', 'Mika', 'Nita', 'Sena', 'Tewa', 'Wena'],
          male: ['Ahan', 'Kele', 'Tawen', 'Wesok', 'Odo', 'Sakim', 'Taku', 'Wiyo'],
        },
      },
      // From 1500, as European ships reach the coast.
      earlyModern: {
        fromYear: 1500,
        description: 'The eastern woodlands, as the first European ships arrive',
        hall: { name: 'Council house', furniture: 'hearth', power: 0.6 },   // towns were run by councils that met round its fire
        raiders: 'War parties',
        // Names on record from the 1600s: Wampanoag, Narragansett, Mohegan,
        // Pequot, Powhatan and their neighbours.
        names: {
          female: ['Amonute', 'Askamaboo', 'Awashonks', 'Matoaka', 'Namumpum', 'Oholasc', 'Quaiapen', 'Weetamoo'],
          male: ['Canonchet', 'Canonicus', 'Metacom', 'Ninigret', 'Samoset', 'Sassacus', 'Uncas', 'Wamsutta'],
        },
      },
      // From 1776, American independence.
      modern: {
        fromYear: 1776,
        description: 'The American frontier, with railroads and farms spreading west',
        raiders: 'Outlaws',
        burial: 'churchyard',
        worship: ['Chapel', 'Church', 'Cathedral'],   // (see CHURCH)
        names: {
          female: ['Mary', 'Sarah', 'Martha', 'Hannah', 'Eliza', 'Abigail', 'Lydia', 'Ruth'],
          male: ['John', 'William', 'James', 'Samuel', 'Thomas', 'Henry', 'George', 'Isaac'],
        },
      },
    },
  },
  // A valley of the Andes: rocky mountain grass, mild all year.
  southAmerica: {
    name: 'South America',
    description: 'A village in an Andean valley: rocky mountain grass, mild all year',
    groundName: 'Mountain grass', groundColors: [0x92a984, 0x889d7b], leafColor: 0x374e4a,
    treeChance: 0.05, bushChance: 0.05, rockChance: 0.12,
    temperature: [15, 10, 15, 16],   // (Cusco: June to August is cold and dry)
    // South of the equator: sowing from September, frost from June to August.
    climate: { farming: ['Autumn', 'Winter', 'Spring', 'Summer'], start: 2, rest: 'frost', restName: 'the cold season' },
    eras: {
      prehistory: {
        description: 'Farmers of the Andean valleys, growing maize and beans',
        hall: { name: 'Hearth chamber', furniture: 'hearth', power: 0.3 },   // small rooms with a hearth in the middle, as at Kotosh
        raiders: 'Raiders from another clan',
        // No names are recorded from before the Inca: these are made up.
        names: {
          female: ['Anka', 'Killa', 'Nina', 'Sisa', 'Tika', 'Urpi', 'Yaku', 'Wayta'],
          male: ['Apu', 'Kusi', 'Ankas', 'Raymi', 'Sayri', 'Tukuy', 'Wari', 'Yupa'],
        },
      },
      // From about 900 BC: Chavín, the first great temples.
      classical: {
        fromYear: -900,
        description: 'The highlands of the Recuay and Pukara, carvers of stone',
        raiders: 'Warriors from a rival valley',
        names: {
          female: ['Anka', 'Killa', 'Nina', 'Sisa', 'Tika', 'Urpi', 'Yaku', 'Wayta'],
          male: ['Apu', 'Kusi', 'Ankas', 'Raymi', 'Sayri', 'Tukuy', 'Wari', 'Yupa'],
        },
      },
      // From about 600: the Wari and Tiwanaku empires.
      medieval: {
        fromYear: 600,
        description: 'An Andean valley, before the rise of the Inca',
        raiders: 'Warriors of a rival lord',
        burialLater: { from: 1000, style: 'stoneTomb' },   // the tomb towers of the highlands (chullpas)
        names: {
          female: ['Ocllo', 'Cusi', 'Chimpu', 'Rahua', 'Curi', 'Tocto', 'Chuqui', 'Sisa'],
          male: ['Huaman', 'Tupac', 'Amaru', 'Yupanqui', 'Sinchi', 'Quispe', 'Mayta', 'Titu'],
        },
      },
      // From 1532, the Spanish conquest.
      earlyModern: {
        fromYear: 1532,
        description: 'Colonial Peru, under the Spanish viceroys',
        hall: { name: 'Cabildo', furniture: 'researchTable', power: 0.5 },   // the Spanish town council
        raiders: 'Bandits and runaway soldiers',
        burial: 'churchyard',
        worship: ['Chapel', 'Church', 'Cathedral'],   // (see CHURCH)
        names: {
          female: ['Juana', 'Catalina', 'Isabel', 'Inés', 'María', 'Francisca', 'Ana', 'Beatriz'],
          male: ['Diego', 'Juan', 'Francisco', 'Pedro', 'Martín', 'Alonso', 'Felipe', 'Cristóbal'],
        },
      },
      // From 1821, independence.
      modern: {
        fromYear: 1821,
        description: 'The young republic of Peru, in the years of the guano boom',
        raiders: 'Bandits',
        burial: 'churchyard',
        worship: ['Chapel', 'Church', 'Cathedral'],   // (see CHURCH)
        names: {
          female: ['Rosa', 'Manuela', 'Josefa', 'Mercedes', 'Petrona', 'Dolores', 'Carmen', 'Gregoria'],
          male: ['José', 'Manuel', 'Mariano', 'Santiago', 'Agustín', 'Ramón', 'Toribio', 'Faustino'],
        },
      },
    },
  },
  // The islands of the western Pacific: green, warm all year.
  oceania: {
    name: 'Oceania',
    description: 'A village on a Pacific island: thick green growth, warm all year',
    groundName: 'Grass', groundColors: [0x1ebc73, 0x1caf6b], leafColor: 0x165a4c,
    treeChance: 0.14, bushChance: 0.08, rockChance: 0.03,
    temperature: [27, 24, 25, 28],   // (Tonga: warm and wet from November to April)
    // South of the equator, and warm enough for crops all year.
    climate: { farming: ['Autumn', 'Autumn', 'Spring', 'Summer'], start: 2, rest: null, restName: '' },
    eras: {
      prehistory: {
        description: 'Taro gardeners in the highlands of New Guinea',
        hall: { name: 'Clan house', furniture: 'hearth', power: 0.3 },
        raiders: 'Raiders from another clan',
        // No names are recorded from this time: these are made up (and not
        // Polynesian: those languages came a thousand years later).
        names: {
          female: ['Aipe', 'Dembi', 'Gewa', 'Kelup', 'Mondi', 'Nemba', 'Pakin', 'Wairu'],
          male: ['Andak', 'Bokul', 'Dirim', 'Kombe', 'Mekil', 'Ongu', 'Taruk', 'Yamok'],
        },
      },
      // From about 1500 BC: the Lapita voyagers settle the islands.
      classical: {
        fromYear: -1500,
        description: 'Island gardeners of the western Pacific, children of the Lapita voyagers',
        hall: { name: 'Meeting house', furniture: 'hearth', power: 0.4 },
        raiders: 'Raiders from another island',
        names: {
          female: ['Ana', 'Hina', 'Lani', 'Mele', 'Sina', 'Tia', 'Vai', 'Lose'],
          male: ['Afa', 'Kai', 'Manu', 'Rangi', 'Tama', 'Tane', 'Tui', 'Vaka'],
        },
      },
      // From about 1000: the great canoes reach the far islands.
      medieval: {
        fromYear: 1000,
        description: 'The Pacific islands, as great canoes sail to new lands',
        hall: { name: 'Meeting house', furniture: 'hearth', power: 0.5 },
        raiders: 'War canoes from a rival island',
        names: {
          female: ['Ana', 'Hina', 'Lani', 'Mele', 'Sina', 'Tia', 'Vai', 'Lose'],
          male: ['Afa', 'Kai', 'Manu', 'Rangi', 'Tama', 'Tane', 'Tui', 'Vaka'],
        },
      },
      // From 1568, the first European ships in the western Pacific (Mendaña
      // at the Solomons; Magellan had passed Guam in 1521).
      earlyModern: {
        fromYear: 1568,
        description: 'The islands of the Pacific, as the first European ships pass by',
        hall: { name: 'Meeting house', furniture: 'hearth', power: 0.5 },
        raiders: 'Raiders from a rival tribe',
        names: {
          female: ['Ana', 'Hina', 'Lani', 'Mele', 'Sina', 'Tia', 'Vai', 'Lose'],
          male: ['Afa', 'Kai', 'Manu', 'Rangi', 'Tama', 'Tane', 'Tui', 'Vaka'],
        },
      },
      // From 1788, the first colony in Australia.
      modern: {
        fromYear: 1788,
        description: 'The colonies of the South Seas, in the years of the gold rush',
        hall: { name: "Mechanics' institute", furniture: 'lectern', power: 0.6 },   // the public hall of many a gold rush town
        raiders: 'Bushrangers',
        burial: 'churchyard',
        worship: ['Chapel', 'Church', 'Cathedral'],   // (see CHURCH)
        names: {
          female: ['Mary', 'Ellen', 'Margaret', 'Catherine', 'Bridget', 'Ann', 'Jane', 'Elizabeth'],
          male: ['John', 'Patrick', 'James', 'Michael', 'William', 'Thomas', 'Charles', 'Robert'],
        },
      },
    },
  },
};

// The farming year of a place with no climate of its own (see PLACES).
const DEFAULT_CLIMATE = { farming: ['Spring', 'Summer', 'Autumn', 'Winter'], start: 0, rest: 'frost', restName: 'winter' };
// Why nothing grows in a farming 'Winter' (see climate.js and growCrops in farming.js):
//   killed: the alert's words; title, line: the chronicle's (a key of CHRONICLE_LINES)
//   soon:   the warning's word; first: for a crop that won't be ripe in time
//   keepsRipe: true = ripe crops can stand in the field until they're reaped
const RESTS = {
  frost:   { killed: 'The frost has killed', title: 'Crops lost to the frost', line: 'frost', soon: 'Frost',
             first: 'the frost comes first!', keepsRipe: false },
  drought: { killed: 'The dry season has killed', title: 'Crops lost to the dry season', line: 'drought', soon: 'Dry season',
             first: 'the dry season comes first!', keepsRipe: true },
};

// The eras, in the order of time. The one you pick at the start sets the
// year the village is founded; after that, the era follows the calendar
// (eraOfYear): a village in Europe founded in 1345 is in the Early Modern
// era by 1500. Years BC are negative numbers: -500 means 500 BC.
// What an era is like in each place (when it begins, names, raiders) is in
// PLACES; these are the parts every place shares:
//   name:      shown on the start screen (and the name top-left)
//   startYear: the year a new village of this era is founded
//   raidSize:  times the number of raiders in a raid (see RAID)
//   burial:    how the dead are laid to rest (a key of BURIAL_STYLES); a
//              place can have its own (see PLACES eras), and there also
//              burialLater: { from: year, style }: another way from that year on
//   hall:      the village's meeting place (the Meeting hall zone, see HALL):
//              { name, furniture: the tile that belongs in it, power: the
//              political power it gives a day }. A place can have its own
// The key 'medieval' must stay: saves remember their founding era by key.
const ERAS = {
  prehistory:  { name: 'Prehistory', startYear: -2000, raidSize: 0.7, burial: 'mound',
    hall: { name: 'Meeting hearth', furniture: 'hearth', power: 0.3 } },
  classical:   { name: 'Classical', startYear: 100, raidSize: 0.8, burial: 'mound',
    hall: { name: 'Council house', furniture: 'hearth', power: 0.4 } },
  medieval:    { name: 'Middle Ages', startYear: 1345, raidSize: 1, burial: 'grave',
    hall: { name: 'Great hall', furniture: 'hearth', power: 0.5 } },
  earlyModern: { name: 'Early Modern', startYear: 1600, raidSize: 1, burial: 'grave',
    hall: { name: 'Assembly house', furniture: 'lectern', power: 0.5 } },
  modern:      { name: 'Modern', startYear: 1850, raidSize: 0.6, burial: 'grave',
    hall: { name: 'Town hall', furniture: 'lectern', power: 0.6 } },
};

// An era in a place: ERAS with the place's own (see PLACES eras), as one
// object: { name, startYear, raidSize, fromYear, description, raiders, names }.
function eraData(place, key) {
  const own = PLACES[place] && PLACES[place].eras ? PLACES[place].eras[key] : null;
  return { ...ERAS[key], ...(own || {}) };
}

// The era a year belongs to in a place: the key of the last era that has
// begun there by then.
function eraOfYear(place, year) {
  let found = Object.keys(ERAS)[0];
  for (const key of Object.keys(ERAS)) {
    const from = eraData(place, key).fromYear;
    if (from === undefined || from <= year) {
      found = key;
    }
  }
  return found;
}

// Where something belongs (an event, crop, tech or record): its "places" is
// { placeKey: severity }, for example { europe: 1, asia: 0.5 }. The keys are
// the places it's in; the number is how strong it is there (1 = as written,
// 0.5 = half: for an event, half the chance, the sick, the dues, the
// raiders and the days of its effect). No "places" = everywhere, at 1.
// Returns 0 where it doesn't belong.
function placeSeverity(entry, place) {
  if (!entry.places) {
    return 1;
  }
  return entry.places[place] || 0;
}

// A number that can differ by place: either one number for everywhere, or
// { europe: -800, asia: -600 } (a place left out has none: undefined).
// Used for a tech's knownFrom and a record's fromYear. any: every place left
// out: { asia: 868, any: 1450 }.
function placeValue(value, place) {
  return value !== null && typeof value === 'object' ? (value[place] !== undefined ? value[place] : value.any) : value;
}

// Is this year inside an era range ['medieval', 'earlyModern'] (from the
// first era to the last, both included) in this place? No range = always.
function inEraRange(range, place, year) {
  if (!range) {
    return true;
  }
  const keys = Object.keys(ERAS);
  const now = keys.indexOf(eraOfYear(place, year));
  return now >= keys.indexOf(range[0]) && now <= keys.indexOf(range[1]);
}

// Every place: for events, crops and techs found everywhere ({ europe: 1, ... }).
function everywhere() {
  const all = {};
  for (const key of Object.keys(PLACES)) {
    all[key] = 1;
  }
  return all;
}

// What a new game starts with, and what a save from a place or era that's
// no longer in the tables falls back to: Europe, and the Middle
// Ages (the era with the most history in the game so far).
const DEFAULT_PLACE = 'europe';
const DEFAULT_ERA = 'medieval';

// ----- CALENDAR -----
const DAY_LENGTH = 60000;    // ms: one game day lasts 1 minute (at 1× speed)
const DAYS_PER_SEASON = 10;   // so a season is 10 minutes, and a year 40
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const DAYS_PER_YEAR = DAYS_PER_SEASON * SEASONS.length;   // 40

// ----- AUTOSAVE ----- (see save.js)
// The game saves itself every few days into its own slots, taking turns
// (the oldest is written over). The manual Save button has its own slot.
// The player's own saves (the Save page): how many, and the longest name one can have.
const SAVE_GAMES = { slots: 5, nameLength: 20 };
const AUTOSAVE = {
  slots: 3,       // how many autosaves are kept
  everyDays: 5,   // game days between autosaves (0 = off)
};
// How much the browser lets the game keep. Browsers allow about 5 MB
// (counted in letters of save text); past warnAt of that, a note warns.
const SAVE_STORAGE = {
  limit: 5 * 1024 * 1024,
  warnAt: 0.8,
};
// The chronicle (chronicle.js): every banner becomes an entry, except
// these titles. textLength: an entry keeps at most this many letters of
// the banner's first line. (The panel shows as many entries as fit its height.)
// kinds: what an entry is about, for the panel's filter buttons (one button
// each, after "All"): addChronicle and showEvent take one of these keys
// (none: 'event'). The keys are saved: never change them.
const CHRONICLE = {
  skip: ['Autosave failed'],
  textLength: 140,
  kinds: {
    event: 'Events',          // banners from EVENTS: harvests, raids, sickness...
    people: 'People',         // births, couples, deaths, newcomers, leaving
    village: 'Village',       // the founding, policies, strikes
    building: 'Buildings',    // the first of each building
    burial: 'Burials',
    knowledge: 'Knowledge',   // research
  },
};

// Which event banners pause the game (Settings > Banners that pause; the
// player's choice is options.quietBanners). A group that doesn't pause shows
// as a line on the left instead (showNews in alerts.js). Questions always pause.
//   groups:  one On / Off row each: key: label (options keep the keys)
//   ofKind:  the group of each kind of chronicle entry (CHRONICLE.kinds);
//            showEvent can name another group (danger, deaths), or false:
//            always pause
const BANNERS = {
  groups: {
    danger: 'Raids, fires and sickness',
    deaths: 'Deaths, and villagers leaving',
    people: 'Couples, and children grown up',
    event: 'History, harvests and other events',
    village: 'Village growth and politics',
    knowledge: 'Finished research',
  },
  ofKind: { event: 'event', people: 'people', village: 'village', building: 'village', burial: 'deaths', knowledge: 'knowledge' },
};

// ----- AGE ----- (see family.js)
// Ages are real years of the calendar (a year is 40 minutes at 1x speed;
// the 10x button makes them pass quickly).
//   adult:            grown up at this age (children don't fight, and only do chores: CHORES in data/work.js)
//   startMin/Max:     the age range of newcomers (and of villagers in older saves)
//   oldAt:            from this age, they may die of old age
//   oldDeathPerYear:  the chance of dying of old age in a year, at oldAt...
//   oldDeathRise:     ...plus this much for each year older (rolled every day)
//   childStepTime:    ms per tile for a child fleeing from enemies (never
//                     slowed by hunger or tiredness): faster than any adult
//                     (ORDER_STEP_TIME) and any raider (COMBAT.stepTime), so
//                     raiders can't catch them
const AGE = {
  adult: 14,
  childStepTime: 180,
  startMin: 18, startMax: 40,
  oldAt: 60,
  oldDeathPerYear: 0.05,
  oldDeathRise: 0.01,
};
const SEX_NAMES = { f: 'Woman', m: 'Man' };   // what the info window calls them

// ----- FAMILY ----- (see family.js)
//   coupleMinAge:       old enough to become a couple
//   coupleMaxGap:       at most this many years apart
//   coupleChancePerDay: the chance, each day, that two single villagers who
//                       fit (a woman and a man, neither unhappy) become a couple
//   motherMinAge/MaxAge: a woman can have a child between these ages
//   pregnancyChancePerDay: the chance, each day, that a couple who live
//                       together (and have food to spare) expect a child
//   pregnancyDays:      days until the child is born (30 = 3 seasons)
//   cradleAge:          younger children have no bed of their own: they
//                       sleep in a parent's bed (and don't miss a bed)
const FAMILY = {
  coupleMinAge: 16,
  coupleMaxGap: 15,
  coupleChancePerDay: 0.05,   // about once in 20 days (half a year)
  motherMinAge: 16,
  motherMaxAge: 45,
  pregnancyChancePerDay: 0.04,   // about once in 25 days
  pregnancyDays: 30,
  cradleAge: 6,
  smallestBody: 0.55,         // a newborn's size (1 = grown up), see bodyScale
  nameLength: 16,             // the longest name you can give a newborn (the birth banner's box)
};

// Turn a year number into text: 1200 -> "1200 AD", -500 -> "500 BC".
function formatYear(year) {
  return year < 0 ? (-year) + ' BC' : year + ' AD';
}

// Fill in a banner text: every {key} becomes values[key], for example
// fillIn('{who} are coming', { who: 'Vikings' }) -> 'Vikings are coming'.
// A {key} with no value is left as it is.
function fillIn(text, values) {
  return String(text).replace(/\{(\w+)\}/g, (all, key) =>
    values[key] !== undefined ? String(values[key]) : all);
}

// The year after this one. There was no year 0: 1 BC was followed by 1 AD.
function nextYear(year) {
  return year === -1 ? 1 : year + 1;
}

const WANDER_STEP_TIME = 400; // ms per tile when wandering (a stroll)
const ORDER_STEP_TIME = 250;  // ms per tile when sent somewhere (walking with purpose)

// One character per tile (see movement.js).
const MOVE = {
  blockWait: 300,   // ms to wait when the next tile is taken, before trying again
  blockTries: 3,    // tries in a row before looking for a way round the people in the way
};

const CHOP_TIME = 3000;       // ms it takes to chop down one tree (3 seconds)
const WOOD_PER_TREE = 5;      // wood you get from each tree
// Carrying (see carryOn in jobs.js): fewer trips to the stockpile.
const CARRY = {
  limit: 20,    // how much a villager carries before going to the stockpile (all items together)
  nearby: 8,    // keep gathering or reaping within this many tiles (as the crow flies)
  seeds: 5,     // seeds fetched at once for sowing and planting
};
const HARVEST_TIME = 2000;    // ms it takes to pick a berry bush (2 seconds)
const CLEAR_BUSH_TIME = 3000; // ms it takes to dig up a berry bush for good (Actions: Clear bushes)
const BERRIES_PER_BUSH = 3;   // food you get from each bush in a normal year (once a year: see BERRY_SEASON)
const GOOD_HARVEST_BERRIES = 5;   // ...in a good harvest year
// (In a bad year it depends on the place: see badBerries in EVENTS.harvest.)

// Building. Walls are planned as blueprints; idle villagers build them.
const WALL_COST = 5;          // wood one wall needs...
const WALL_COST_IN = { asia: 8, africa: 10, southAmerica: 10 };   // ...and where trees are few (there people built with earth instead)
// The year that cost starts, where earth walls came later (Earth Building in
// TECHS, its knownFrom). Until then a wood wall costs as much as elsewhere.
const WALL_COST_FROM = { africa: -250 };
const BUILD_TIME = 3000;      // ms it takes to build one wall (3 seconds)
// Taking a wall down (after marking it in build mode with a right-click).
const DECONSTRUCT_TIME = 2000;  // ms it takes to take one wall down (2 seconds)
const WALL_REFUND = 3;          // wood you get back (about half of WALL_COST)
// Doors: villagers can walk through them. A door can be planned on open
// ground, or on a finished wall (the wall's wood counts toward the door).
const DOOR_COST = 8;            // wood one door needs
const DOOR_REFUND = 4;          // wood you get back when a door is taken down
// How much damage walls and doors take before raiders break them.
const WALL_HEALTH = 120;
const DOOR_HEALTH = 80;
// How well they keep a room warm: °C warmer than outdoors (see COLD). Only a
// little: old houses were draughty, and it was the fire that kept them warm.
const WALL_INSULATION = 6;
const DOOR_INSULATION = 3;
// Stone walls (Masonry): built from stone (mined from rocks), slower to
// build, much harder to break, and a little warmer (fewer draughts): a mild
// winter day may need no fire, but a winter night does. (Keep it above
// WALL_INSULATION: rooms.js tells a stone room by it.)
const STONE_WALL_COST = 6;          // stone one stone wall needs
const STONE_WALL_REFUND = 3;        // stone you get back when it's taken down
const STONE_BUILD_TIME = 5000;      // ms it takes to build one (wood: BUILD_TIME)
const STONE_WALL_HEALTH = 300;
const STONE_WALL_INSULATION = 8;
// Earth walls (mud brick, or pounded earth in Asia): the earth is dug on the
// spot, so they need nothing from the stockpile, only much more work. Between
// wood and stone in strength and warmth, and they don't burn. (Keep the
// warmth under STONE_WALL_INSULATION: they don't make a stone room.)
const EARTH_BUILD_TIME = 9000;      // ms it takes to build one (wood: BUILD_TIME, and a tree to chop)
const EARTH_WALL_HEALTH = 160;
const EARTH_WALL_INSULATION = 7;
// Rocks (see PLACES rockChance): mined for stone (Actions: Mine rocks). What
// each kind of rock gives is its "mined" in TILES (iron ore rock: ore too).
const MINE_TIME = 4000;             // ms it takes to break up one rock
const STONE_PER_ROCK = 6;           // stone you get from a plain rock
// Hills: rocks come in hills and ridges, not one by one (see terrain.js).
// A place's rockChance says how much of the land is rock in all.
const HILLS = {
  radius: [2, 5],      // how far a hill reaches from its middle, in tiles [lowest, highest]
  stretch: [1, 2.2],   // how much longer than wide it is (long ones are ridges)
  bumpiness: 0.3,      // how ragged its edge is (0 = a smooth oval)
  clearAround: 6,      // no rock this close to the starting stockpile (villagers start there)
  tries: 60,           // hills tried before giving up (some don't fit)
  // Ore inside the hills, one entry per kind: the tile it is (in TILES), the
  // chance a hill has a vein of it, and how many tiles a vein is [lowest, highest].
  veins: [
    { tile: 'ironRock', chance: 0.6, size: [2, 5] },
  ],
};
// Beds: one tile each, built on open ground. Villagers can walk over them.
// (They don't sleep in them yet: sleep comes later.)
const BED_COST = 10;            // wood one bed needs
const BED_REFUND = 5;           // wood you get back when a bed is taken down
// Rooms (see rooms.js): an area closed in all round by walls and doors.
const ROOM = {
  maxSize: 60,           // bigger than this many tiles = a walled yard, still outdoors
  floorColor: 0xe6904e,  // the light wooden floor drawn inside a room...
  floorAlpha: 0.35,      // ...this see-through (0 = invisible, 1 = solid)
};
// Research tables: one tile each. An idle villager researches next to one
// (see research.js and TECHS). More tables, more researchers at once.
const RESEARCH_TABLE_COST = 15;    // wood one research table needs
const RESEARCH_TABLE_REFUND = 7;   // wood you get back when it's taken down
// Lecterns: one tile each. A teacher holds classes at one in a school (see SCHOOL).
const LECTERN_COST = 10;           // wood one lectern needs
const LECTERN_REFUND = 5;          // wood you get back when it's taken down
// Sickbeds: one tile each, nobody's own. In a hospital the sick and badly hurt lie in one (see HOSPITAL).
const SICKBED_COST = 10;           // wood one sickbed needs
const SICKBED_REFUND = 5;          // wood you get back when it's taken down
// Shrines (wood) and altars (stone): one tile each. In a Church zone, a villager holds services at one (see CHURCH).
const SHRINE_COST = 8;             // wood one shrine needs
const SHRINE_REFUND = 4;
const ALTAR_COST = 10;             // stone one altar needs
const ALTAR_REFUND = 5;
// Mills and ovens: one tile each (see RECIPES in data/recipes.js and
// crafting.js). Villagers stand next to them to grind grain and bake bread.
const MILL_COST = 20;     // wood one mill needs
const MILL_REFUND = 10;   // wood you get back when it's taken down
const OVEN_COST = 15;     // wood one oven needs (for its frame and roof)
const OVEN_REFUND = 7;
// Hearths (see warmth.js): a fire on a ring of stones, built inside a room.
// While it has wood and the room would be chilly without it, it burns and
// warms the room: in a cold winter day and night, as in real old houses. Idle villagers bring it wood from the stockpile.
// Workbenches: one tile each. Villagers make spears at them (see RECIPES).
const WORKBENCH_COST = 15;
const WORKBENCH_REFUND = 7;
// Drying racks: one tile each. Villagers smoke and dry food at them (see RECIPES).
const DRYING_RACK_COST = 10;
const DRYING_RACK_REFUND = 5;
// Looms: one tile each. Villagers weave wool into cloth at them (see RECIPES).
const LOOM_COST = 15;
const LOOM_REFUND = 7;
// Fences and gates: they keep animals in (or out), but don't make a room.
const FENCE_COST = 1;           // wood one fence tile needs
const FENCE_REFUND = 0;
const FENCE_TIME = 1200;        // ms to build one fence or gate
const FENCE_HEALTH = 40;        // damage before raiders break through
const GATE_COST = 2;
const GATE_REFUND = 1;
const TRADING_POST_COST = 25;   // a trading post (merchants come more often, see data/merchants.js)
const TRADING_POST_REFUND = 12;
// Watchtowers (tiles with "watch" in TILES): with one, a raid is seen coming
// before it reaches the edge of the map (see startRaid in raids.js).
const WATCHTOWER_COST = 30;
const WATCHTOWER_REFUND = 15;
const WATCH = {
  hours: 12,      // hours of warning with one watchtower (24 = a day)...
  moreHours: 6,   // ...and for each one more...
  upTo: 3,        // ...up to this many towers (the Watchmen policy: times the 'watch' factor)
  // A Guard (see TRADES in data/work.js) keeping watch by a tower:
  guard: 1.5,         // times the hours of warning, if anyone kept watch in the last day
  watchTime: 10000,   // ms one turn of watching lasts (then they look around for food, sleep...)
  // One main-job Guard keeps the night watch while there's a tower (see
  // isNightGuard in raids.js):
  sleepUntil: 0.3,    // they sleep in the morning, up to this part of the day...
  restedAt: 80,       // ...unless they're this rested
  nightSparks: 0.25,  // while they watch at night, sparks set fires this many times as often (they stamp them out)
  guardDamage: 1.25,  // how much harder a villager hits whose main job is Guard
};
const HEARTH_COST = 5;    // wood one hearth needs (the rest is stones)
const HEARTH_REFUND = 2;
const HEARTH = {
  heat: 16,          // °C warmer its room is while it burns...
  fullSize: 20,      // ...in a room up to this many tiles; a bigger room gets less (heat × fullSize / size).
                     // (A big Viking house, rebuilt and measured, was 10 °C warmer than outdoors: the biggest room here is 11-13.)
  lightBelow: 12,    // °C: it's lit when its room would be colder than this (a bit before villagers get cold, see COLD)
  warmest: 18,       // °C: in mild weather the fire is kept small, and its room gets no warmer than this
  maxWood: 6,        // wood a hearth holds
  refuelAt: 3,       // villagers bring wood when it has less than this
  burnTime: 30000,   // ms one wood lasts while it burns (a day is DAY_LENGTH: 2 wood a day)
  refuelTime: 1500,  // ms to put the wood on
  sparks: 0.003,     // the chance per day, while it burns, that sparks set fire to something burnable right next to it (see BLAZE)
};
// Campfires (see warmth.js): a small open fire outdoors. While it has wood
// and it's cold outdoors, it burns and warms the ground around it.
const CAMPFIRE_COST = 3;     // wood one campfire needs
const CAMPFIRE_REFUND = 1;
const CAMPFIRE = {
  heat: 14,          // °C warmer the open ground close to it is while it burns (more fires don't add up)
  radius: 2,         // how close, in tiles
  maxWood: 6, refuelAt: 3, burnTime: 20000,   // (as in HEARTH, but an open fire eats more wood)
  sparks: 0.012,     // (an open fire: more sparks than a hearth)
};
// Every kind of fire that holds wood (its tile in TILES: its settings).
// Villagers bring them wood, and some recipes are cooked at them.
const FIRES = { hearth: HEARTH, campfire: CAMPFIRE };
// Spreading fire (see blaze.js): from sparks (above) or lightning (EVENTS).
const BLAZE = {
  // How things burn: time = ms until a burning tile is gone; catch = how
  // easily it catches fire (1 = wood). Tiles name one of these ("burns" in TILES).
  kinds: {
    wood:      { time: 24000, catch: 1 },      // walls, doors, big wooden buildings
    furniture: { time: 16000, catch: 1 },
    tree:      { time: 15000, catch: 0.25 },   // (low, so a wood doesn't burn from end to end)
    plant:     { time: 6000,  catch: 0.3 },    // bushes, saplings
    crops:     { time: 10000, catch: 0.6 },    // a sown field tile
    stores:    { time: 15000, catch: 0.6 },    // a stack in the stockpile
  },
  tick: 1000,            // ms between chances to spread (and calls for help)
  spreadChance: 0.04,    // each tick, to each tile right next to a burning one, times its "catch"...
  season: [1, 1.5, 1, 0.6],   // ...and the season's dryness (spring, summer, autumn, winter)
  most: 60,              // no more tiles burn at once
  rainOut: 0.05,         // in heavy rain or snow: the chance each tick that a burning tile outdoors goes out
                         // (and the fire spreads less: "fire" in EFFECTS)
  hurtPerSecond: 5,      // health lost by whoever stands in the flames
  douseTime: 2500,       // ms to put out one tile
  callRange: 40,         // tiles: villagers this close come to help
  calls: 8,              // fires that call for a helper at each tick
  tries: 6,              // fires a villager tries to find a way to, closest first
  lightningRange: 18,    // tiles from the stockpile where lightning strikes
  lightningVillage: 0.4, // the chance it hits a building, field or store, not a tree
  flicker: 120,          // ms between two drawings of the flames
};
const RESEARCH = {
  sessionTime: 5000,     // ms one research session lasts (at normal speed)
  pointsPerSession: 1,   // research points one session adds to the project
  // A second project at the same time (see researchSlots in research.js):
  // while the village knows this tech and has this facility working.
  second: { tech: 'writing', facility: 'school' },
  // Ahead of its time: a tech researched before the year it's common in this
  // place (knownFrom in TECHS) costs more (see researchCost).
  aheadPerCentury: 0.25, // this share more for each century too early...
  aheadMost: 1,          // ...but never more than this (1 = twice the cost)
};
// Teaching (see research.js): an idle villager who knows a tech teaches it
// to one who doesn't, one lesson at a time, while fewer than "wanted"
// villagers know it.
const TEACH = {
  lessonTime: 5000,      // ms one lesson lasts (at normal speed)
  pointsPerLesson: 1,    // learning points one lesson gives
  share: 0.25,           // learning takes this share of the tech's research cost (Masonry 30: 8 lessons)
  wanted: 3,             // teach a tech while fewer than this many villagers know it
  minAge: 6,             // the youngest who can be taught (years)
};
// Schools (a School zone in a closed room with a lectern, see facilities.js):
// a villager holds a class at the lectern, and everyone in the room who can
// learn its tech gets the lesson at once, faster. Children with nothing to
// do (and idle grown-ups who can learn it) come to class. With a working
// school, techs are taught until "wanted" villagers know them.
const SCHOOL = {
  classTime: 8000,       // ms one class lasts (at normal speed)
  pointsFactor: 2,       // a class gives this many times TEACH.pointsPerLesson to each learner
  wanted: 5,             // with a working school: teach a tech while fewer than this know it
};
// A sick villager lying in their own bed (at night, when tired, or kept apart
// by Quarantine): sickness takes this many times the usual health (0.85 = 15%
// less, as in a hospital sickbed before a treatment). See careFactor in facilities.js.
const BED_REST = { damage: 0.85 };
// Meals for the sick who are kept apart (Quarantine): when they're hungry they
// stay where they are, and a healthy villager brings them a meal (WORK
// "Meals", see sickness.js). If nobody has come by the time their food is
// down to selfBelow, they go and eat by themselves.
const SICK_MEALS = {
  selfBelow: 10,
  fetchTime: 500,        // ms to take the meal from the stockpile
  giveTime: 1500,        // ms to hand it over (short: they may catch the sickness)
};
// Hospitals (a Hospital zone in a closed room with a sickbed, see
// facilities.js): the sick, and the badly hurt, lie in a free sickbed there.
// A villager treats each patient now and then (the 'treat' job); a Healer is
// quicker at it and also tends wounds better anywhere. Lying there changes:
//   damage:  the health sickness takes (0.6 = 40% less)
//   recover: how fast the sickness passes (1.3 = 30% sooner)
//   heal:    how fast health comes back (when not sick)
// "rest" lying in a sickbed, "treated" after a treatment (for careTime),
// "medicine" treated in a village that knows Medicine (see TECHS).
const HOSPITAL = {
  rest:     { damage: 0.85, recover: 1,   heal: 1.5 },
  treated:  { damage: 0.6,  recover: 1.3, heal: 2 },
  medicine: { damage: 0.4,  recover: 1.6, heal: 3 },
  careTime: DAY_LENGTH / 2,   // ms a treatment lasts (half a day)
  treatTime: 4000,       // ms one treatment takes
  hurtAt: 50,            // a grown-up below this health (not sick) goes to a sickbed...
  leaveAt: 90,           // ...and stays until they're back to this
  healerTend: 2,         // a Healer's bandage heals this many times WOUND.tendHeal
};
// Hunting wild animals (see ANIMALS in data/animals.js, animals.js and hunting.js).
const HUNT = {
  range: 3,              // tiles: how close a hunter comes before throwing
  aimTime: 1100,         // ms to aim and throw once
  hunterAim: 1.2,        // someone whose main job is Hunter hits this many times as often
  butcherTime: 3000,     // ms to butcher an animal
  stepsAtOnce: 3,        // steps before the hunter looks again where the animal is
  maxTries: 40,          // looks like that without a hit before they let it go for now
  breakOffHealth: 40,    // below this health nobody hunts an animal that fights back
  scareRange: 6,         // tiles: the herd this close to the hunted animal runs too...
  fleeSteps: [4, 7],     // ...this many tiles: [fewest, most]
  chargeSteps: 8,        // tiles a charging animal comes after the hunter
  chargeHit: 0.7,        // how often its blow lands
  graze: [1500, 6000],   // ms an animal stands still between two steps: [shortest, longest]
  herdRadius: 4,         // tiles: further than this from its herd, an animal walks back
  awayFromMiddle: 10,    // tiles: the first herds keep this far from the middle of the map
  rotDays: 1,            // days a carcass lies before it rots
  season: 'Spring',      // on its first day (the farming spring, see climate.js) the animals have young:
  growth: 0.5,           // this share of how many are left (0.5: 8 become 12), up to "count" in ANIMALS
  returnChance: 0.3,     // chance each spring that a kind that's gone comes back from the edge
};
// The village's own animals (see LIVESTOCK in data/livestock.js, livestock.js
// and herding.js): what every kind shares.
const PASTURE = {
  color: 0x91db69,       // the zone on the map
  growDays: 20,          // days until a young one is grown up (half a year)
  youngSize: 0.6,        // how big a young one is drawn
  season: 'Spring',      // on its first day (the farming spring, see climate.js) they have young ("young" in LIVESTOCK)
  most: 60,              // livestock in all: no more are born above this
  starveDays: 5,         // days without food until one dies
  strayChance: 0.03,     // chance a day that an animal walks off, if the pasture isn't closed in...
  straySteps: 12,        // ...this many tiles at first, away from the village
  strayDays: 4,          // days before a stray nobody fetched is gone for good
  looseRange: 8,         // tiles: with no pasture drawn they stay this close to the stockpile
  homeStep: 450,         // ms per tile, walking home to the pasture
  lookAgain: 4000,       // ms before one that found no way in looks again
  collectTime: 1500,     // ms to milk, shear or collect the eggs of one animal
  leadTime: 800,         // ms to catch a stray
  slaughterTime: 3000,   // ms to butcher one
};
// Healing herbs (see HERBS in sickness.js): wild plants on open ground, picked
// with the Actions panel. With the Herbalism tech a villager (a Healer first)
// brings each sick villager a remedy made from one, wherever they are.
const HERBS = {
  perMap: 45,            // plants on a new map, and again each year on the first day of...
  season: 'Spring',
  perPlant: 2,           // herbs one plant gives
  pickTime: 1500,        // ms to pick one
  remedyTime: DAY_LENGTH,   // ms a remedy helps
  damage: 0.85,          // while it helps, sickness hurts this many times as much...
  recover: 1.15,         // ...and passes this many times as fast (also on top of a hospital's care)
  fetchTime: 500,        // ms to take a herb from the stockpile
  giveTime: 3000,        // ms to give the remedy
};
// The meeting hall (a Meeting hall zone in a closed room, see facilities.js):
// gives a little political power each day (POWER_CAUSES), only the best one.
// Its name, its furniture and how much it gives follow the era and the place
// ("hall" in ERAS and in PLACES eras; the amounts are gameplay guesses).
const HALL = {
  otherShare: 0.5,       // with other furniture than the era's: this share of the power
};
// Churches (a Place of Worship zone, key 'church', in a closed room with a shrine or an altar, see
// facilities.js): once a day a villager holds a service there (a Priest is
// quicker). Everyone in the room prays (a memory), and for a day after it
// the whole village is happier, more the grander the place. Tiers, lowest
// first: the best one a room fits is its tier.
//   altar:   needs an altar (a shrine isn't enough)
//   minSize: the room has at least this many tiles (ROOM.maxSize is the most)
//   stone:   every wall of the room is stone (doors don't count)
//   mood:    what the services add to everyone's mood
// names: what each tier is called, by tier; an era can call them otherwise
// ("worship" in a place's era, see PLACES).
const CHURCH = {
  tiers: [
    { key: 'shrine',    altar: false, minSize: 0,  stone: false, mood: 3 },
    { key: 'church',    altar: true,  minSize: 16, stone: false, mood: 5 },
    { key: 'cathedral', altar: true,  minSize: 40, stone: true,  mood: 8 },
  ],
  names: ['Shrine', 'Temple', 'Great temple'],
  serviceTime: 8000,     // ms one service lasts
  // The Pious spirit (SPIRITS in data/politics.js): a year of services
  // makes the village Pious, and services keep it so. A Pious village gets
  // more from each service, and is sad when they stop.
  piousAfter: 40,        // services held (one a day) before the village becomes Pious (a year of them)
  piousYears: 5,         // after each service, Pious lasts at least this many more years
  piousMood: 2,          // a Pious village's services add this much more mood
  missedDays: 2,         // a Pious village with no service for more days than this is sad ("noServices")
};

// Planting. A chopped tree sometimes drops a seed; planted (Actions: Plant
// tree), it becomes a sapling that grows into a tree. Growing stops when nothing grows (see climate.js).
const SEED_DROP_CHANCE = 0.3;   // 30% of chopped trees drop a seed
const PLANT_TIME = 1500;        // ms it takes to plant a seed
// What can be planted. Each entry: the item that is planted (a key of ITEMS),
// the sapling tile it starts as, the tile it becomes, and how long it takes to grow (ms, random between min and max).
// (Later, farm crops can be added here as new entries.)
const PLANTS = {
  tree: { seed: 'treeSeeds', sapling: 'sapling', becomes: 'tree', growMin: 120000, growMax: 240000 },
};

// ----- FARMING ----- (see farming.js)
// Fields: drag an area in the Areas and Zones panel (Fields, or F) and pick a crop. Idle villagers
// plow it, sow it with seed from the stockpile, and reap it when it's ripe.
const PLOW_TIME = 2000;   // ms to plow one field tile
const SOW_TIME = 1500;    // ms to sow one tile (uses one seed)
const REAP_TIME = 2000;   // ms to reap one ripe tile

// The stockpile: a square storage area in the middle of the map.
const STOCKPILE_SIZE = 4;     // 4 x 4 tiles
const STACK_SIZE = 10;        // how many items fit on one stockpile tile

// Berries come once a year: a picked bush has berries again on the first
// day of this season (see regrowBerries in map.js). Wild bushes start full.
const BERRY_SEASON = 'Summer';

// Food goes from 100 (full) to 0 (starving). This is how long that takes.
const HUNGER_DRAIN_TIME = 180000;  // ms: 180000 = 3 minutes

const HUNGRY_AT = 30;         // below this food level, villagers go and eat
const EAT_TIME = 2000;        // ms it takes to eat a meal at the stockpile
const FOOD_PER_MEAL = 5;      // stored food one meal uses up
const FOOD_LOW_DAYS = 3;      // the food counter (top bar) turns red below this many days

// Night and sleep (see sleep.js). A day starts at dawn; night is its last part.
const NIGHT = {
  start: 0.7,        // night falls at this part of the day (0 = dawn, 1 = the next dawn)
  fade: 0.05,        // dusk and dawn: how long the light takes to change (part of a day)
  darkness: 0.5,     // how dark the night gets (0 = not at all, 1 = black)
  color: 0x323353,   // the night's colour (a dark blue)
};
// Rest goes from 100 (wide awake) to 0 (exhausted).
const SLEEP = {
  awakeTime: 72000,       // ms awake for rest to go from 100 to 0 (1.2 days)
  bedTime: 15000,         // ms asleep in their own bed to go from 0 to 100
  groundTime: 36000,      // ...on the ground (no bed, or it can't be reached): slower
  tiredAt: 25,            // below this, they go to sleep even in the daytime
  exhaustedSlowdown: 1.5, // at 0 rest, they walk and work this many times slower
};

// Cold and warmth (see warmth.js). Warmth goes from 100 (warm) to 0 (freezing).
// Outdoors it's as warm as the place's temperature for the season (colder at
// night); inside a room, warmer by how well its walls keep the warmth in
// (the "insulation" of its walls and doors in TILES, on average).
const COLD = {
  comfortable: 10,       // °C: at or above this, villagers warm up; below, they get cold
  nightDrop: 5,          // °C colder at night
  freezeTime: 60000,     // ms to go from 100 warmth to 0 when it's 10 °C below comfortable
                         // (twice as cold = twice as fast)
  warmUpTime: 20000,     // ms to warm up from 0 to 100 somewhere comfortable
  seekAt: 40,            // below this warmth (and cold where they are), they go somewhere warm
  healthLossTime: 180000, // ms at 0 warmth to lose all health (dying of the cold)
  coldColor: 0x8fd3ff,   // light blue outline on a cold villager
};

// Mood (see mood.js): 0 (miserable) to 100 (very happy). It drifts toward
// MOOD.base plus the values of every cause in MOOD_CAUSES that fits.
const MOOD = {
  base: 50,             // mood with nothing good or bad going on
  changeTime: 20000,    // ms for mood to drift all the way from 0 to 100
  checkTime: 1000,      // ms between working out the causes again
  happyAt: 70,          // at or above: happy
  unhappyAt: 30,        // below: unhappy (won't become a couple)
  // (Work speed comes from the village's stability, which the average mood
  // feeds: see STABILITY in data/politics.js.)
};
// Mood breaks: a grown-up at the bottom of their mood breaks down for a
// while (see checkMoodBreak in mood.js), a personal version of Leaving and
// Strike. They do no work of their own; what they do instead is one of
// MOOD_BREAKS. Afterwards they feel better ("catharsis" in MOOD_CAUSES) and
// can't break again for a while.
const MOOD_BREAK = {
  below: 15,            // mood below this: they may break
  chancePerDay: 0.5,    // the chance each day that they do
  days: [0.5, 1.5],     // how long it lasts (game days)
  cooldownDays: 5,      // no other break for this many days after one
  bingeBelow: 90,       // bingeing: they eat whenever their food is below this
  kickRange: 12,        // kicking: a wall or door within this many tiles
  kickTime: 3000,       // ms for one kick (a job, see JOBS.kick)
  kickDamage: [4, 10],  // damage of one kick (walls have WALL_HEALTH)
};
// The kinds of break. Each: name, task (shown as what they're doing),
// does ('sulk': wander, 'binge': eat too much, 'kick': kick walls and doors),
// weight (how often it's picked, against the others). A new kind of "does"
// also needs its lines in moodBreakAction (mood.js).
const MOOD_BREAKS = {
  sulk:  { name: 'Sulking', task: 'Sulking', does: 'sulk', weight: 3 },
  binge: { name: 'Eating too much', task: 'Eating too much', does: 'binge', weight: 2 },
  kick:  { name: 'Kicking the walls', task: 'Kicking the walls', does: 'kick', weight: 1 },
};
// Everything that makes a villager happier or sadder. Each entry:
//   text:  shown in the info window ({name} = who it's about, for memories)
//   value: how much it adds to (or takes off) mood
//   check: a method in mood.js that says whether it fits right now, or
//   lasts:  (a memory) ms it lasts after it happened (see addMemory)
//   most:   (a memory) several of the same kind together never count for more than
//           this, and show as one line (a plague: many dead to mourn at once)
// A new cause is one more entry (and its check method).
const MOOD_CAUSES = {
  ownRoom:       { text: 'A room of their own',          value: 6,   check: 'moodOwnRoom' },
  sharedRoom:    { text: 'Shares a room',                value: 2,   check: 'moodSharedRoom' },
  withPartner:   { text: 'Lives with their partner',     value: 4,   check: 'moodWithPartner' },
  apartFromPartner: { text: 'Lives apart from their partner', value: -4, check: 'moodApartFromPartner' },
  spacious:      { text: 'Spacious home',                value: 4,   check: 'moodSpacious' },
  cramped:       { text: 'Cramped home',                 value: -4,  check: 'moodCramped' },
  bedOutdoors:   { text: 'Bed outdoors, with no room',   value: -2,  check: 'moodBedOutdoors' },
  noBed:         { text: 'No bed of their own',          value: -5,  check: 'moodNoBed' },
  hungry:        { text: 'Hungry',                       value: -6,  check: 'moodHungry' },
  starving:      { text: 'Starving',                     value: -15, check: 'moodStarving' },
  tired:         { text: 'Tired',                        value: -5,  check: 'moodTired' },
  exhausted:     { text: 'Exhausted',                    value: -10, check: 'moodExhausted' },
  cold:          { text: 'Cold',                         value: -6,  check: 'moodCold' },
  freezing:      { text: 'Freezing',                     value: -12, check: 'moodFreezing' },
  sick:          { text: 'Sick',                         value: -8,  check: 'moodSick' },
  hurt:          { text: 'Hurt',                         value: -5,  check: 'moodHurt' },
  unburied:      { text: 'The dead lie unburied',        value: -6,  check: 'moodUnburied' },
  unburiedRaiders: { text: "Raiders' bodies left to rot", value: -3, check: 'moodUnburiedRaiders' },
  cheerful:      { text: 'Cheerful by nature',           value: 8,   check: 'moodCheerful' },     // (traits, see TRAITS)
  gluttonHungry: { text: 'A glutton, and hungry',        value: -4,  check: 'moodGluttonHungry' },
  // Callings (see CALLING in data/work.js and work.js). "name": as for the churches below.
  calling:       { text: 'Works at their calling ({name})', value: 3, check: 'moodCalling', name: 'callingName' },
  offCalling:    { text: 'Longs for their calling ({name})', value: -4, check: 'moodOffCalling', name: 'callingName' },
  sleptInBed:    { text: 'Slept in their own bed',       value: 4,   lasts: DAY_LENGTH },
  sleptOnGround: { text: 'Slept on the ground',          value: -6,  lasts: DAY_LENGTH },
  mourning:      { text: 'Mourning {name}',              value: -10, lasts: 3 * DAY_LENGTH, most: -15 },
  newCouple:     { text: 'Together with {name}',         value: 8,   lasts: 5 * DAY_LENGTH },
  lostPartner:   { text: 'Lost {name}, their partner',   value: -20, lasts: 10 * DAY_LENGTH },
  newChild:      { text: '{name} was born',              value: 10,  lasts: 5 * DAY_LENGTH },
  ateBread:      { text: 'Ate fresh bread',              value: 4,   lasts: DAY_LENGTH },
  ateTreat:      { text: 'Had a treat with a meal',      value: 3,   lasts: DAY_LENGTH },
  ateStew:       { text: 'Had a hot meal',               value: 2,   lasts: DAY_LENGTH },
  catharsis:     { text: 'Let it all out (a mood break)', value: 10, lasts: 3 * DAY_LENGTH },
  // Churches (see CHURCH and facilities.js): the check gives the value (by
  // the tier), "name" a colony method for {name}.
  worship:       { text: 'Services at the {name}',      value: 0,   check: 'moodWorship', name: 'worshipName' },
  prayed:        { text: 'Prayed at the {name}',         value: 4,   lasts: DAY_LENGTH },
  noServices:    { text: 'Pious, but no services held',  value: -4,  check: 'moodNoServices' },
  feast:         { text: 'Celebrated {name}',            value: 8,   lasts: 2 * DAY_LENGTH },
  // At a gathering (see gathering.js): the feast's value goes by how many came (GATHERING.mood).
  feastTogether: { text: 'Came together for {name}',     value: 5,   lasts: 2 * DAY_LENGTH },
  saidGoodbye:   { text: 'Said goodbye to {name}',       value: 4,   lasts: 2 * DAY_LENGTH },
  // Someone back from away with stories to tell (see AWAY_BRINGS in data/events.js).
  awayStories:   { text: 'Heard {name} tell of the world', value: 3, lasts: 3 * DAY_LENGTH, most: 6 },
  heldBackTithe: { text: 'Held back the tithe: afraid for their soul', value: -5, lasts: 5 * DAY_LENGTH },
  goodNews:      { text: 'Good news: {name}',            value: 4,   lasts: 2 * DAY_LENGTH },
  badNews:       { text: 'Worried by the news: {name}',  value: -3,  lasts: 2 * DAY_LENGTH },
};
const MOOD_SPACIOUS = 16;   // tiles per person in their home room for "spacious"...
const MOOD_CRAMPED = 6;     // ...and fewer than this for "cramped"

// A villager whose food reaches 0 is starving. They walk and work this many
// times slower (2 = half speed). Eating makes them normal again.
const STARVING_SLOWDOWN = 2;

// Health goes from 100 (healthy) to 0 (dead). It only drops when something
// hurts the villager. Right now that's starving; later, things like a plague.
const HEALTH_LOSS_TIME = 120000;     // ms of starving to lose all health (2 minutes)
const HEALTH_RECOVER_TIME = 240000;  // ms to heal from 0 back to full (4 minutes)
// Wounds (see wound() in villagers.js): a villager hurt in a fight may start
// bleeding, which drains health until it clots by itself or someone tends it.
// Alerts: small clickable messages on the left (see alerts.js).
const ALERTS = {
  max: 5,              // at most this many at once (the oldest goes)
  time: 8000,          // ms (real time, counted only while the game runs) each one stays before fading
  newsTime: 30000,     // the same for an event that doesn't pause the game (see BANNERS)
  top: 176,            // where the stack starts on screen (px from the top; lower if effects lines reach it)
  // Their colours come from the palette (COLORS in options.js).
  get danger() { return COLORS.danger; },    // red: someone's life is at risk
  get warning() { return COLORS.warning; },  // orange: something to look at
};

const WOUND = {
  bleedChance: 0.5,       // chance a hit that lands makes a villager bleed
  minDamage: 5,           // ...only hits at least this hard
  bleedLossTime: 90000,   // ms of bleeding to lose all health (1.5 minutes)
  clotTime: 45000,        // ms until an untended wound stops bleeding by itself
  tendTime: 3000,         // ms for a villager to tend a wound
  tendHeal: 10,           // health a tended villager gets back at once
  bandagedRecoverTime: 120000,  // ms to heal 0 to full while bandaged (HEALTH_RECOVER_TIME otherwise)
  bleedColor: 0xae2334,   // outline of a bleeding villager
};
const HEALTH_COLOR = 0xf04f78;      // pink, so the health bar doesn't look like the food bar

// ----- BURIAL ----- (see burial.js)
// Whoever dies (a villager or a raider) leaves a body where they fell. An
// idle villager carries it to a free plot in the graveyard (drawn in the
// Areas and Zones panel) and lays it to rest there, in the way of the era.
const BURIAL = {
  time: 6000,             // ms to dig the grave (or burn the pyre)
  moodAfterDays: 1,       // a body unburied this many days saddens everyone (see MOOD_CAUSES)
  rotDays: 2,             // ...and from this many days it may spread sickness
  sicknessChance: 0.2,    // the chance each day, per body, that someone close by falls sick...
  sicknessRange: 8,       // ...within this many tiles of it
  rotDisease: 'flux',     // ...with this (a key of DISEASES). Someone who died with a
                          // sickness that spreads passes on that one, from the first day.
  graveyardColor: 0x7f708a,   // the graveyard zone on the map (and its box)
};
// The ways of laying the dead to rest. Which one a village uses comes from
// the era (ERAS "burial", or the place's own, see PLACES eras). Each entry:
//   name:  what a grave of this kind is called (its tile's name is in TILES)
//   tile:  the tile the grave becomes (a key of TILES)
//   laid:  the chronicle's words: "Jehan was {laid}"
//   needs: (optional) what the burier fetches from the stockpile first
// A new style is one more entry here, and its tile.
const BURIAL_STYLES = {
  mound:      { name: 'Burial mound', tile: 'graveMound', laid: 'buried under a mound' },
  pyre:       { name: 'Pyre', tile: 'graveUrn', laid: 'burned on a pyre', needs: { wood: 5 } },
  grave:      { name: 'Grave', tile: 'graveMarker', laid: 'buried' },
  churchyard: { name: 'Churchyard grave', tile: 'graveCross', laid: 'buried in the churchyard' },
  stoneTomb:  { name: 'Stone tomb', tile: 'graveTower', laid: 'laid in a stone tomb' },
};
const DEFAULT_BURIAL = 'grave';   // for an era with no (or an unknown) burial

// ----- PRISONERS ----- (see prisoners.js)
// A raider beaten by a villager may fall instead of dying. Villagers carry the
// fallen to a free bed in a Prison (see ZONES), where the player can ask them
// to join the village, or let them go.
const PRISON = {
  fallChance: 0.5,      // how often a beaten raider falls alive (0.5 = half of them)
  fallenDays: 1,        // days they last where they fell, if nobody brings them in
  lockTime: 1500,       // ms to lay them in the prison bed
  health: 20,           // their health when they're locked up (they come bandaged, and heal)...
  food: 50,             // ...and how fed they are
  wait: 1500,           // ms between two decisions in the prison...
  stepChance: 0.2,      // ...and how often that is a step across the room
  escapeAfter: 0.5,     // days of starving before they break out
  joinBase: 0.1,        // how likely they are to join when asked, at first (0.1 = 10%)...
  joinPerDay: 0.05,     // ...more for each day they were fed (a day of starving takes one off)...
  joinMost: 0.8,        // ...up to this
  askEvery: 3,          // days before they can be asked again
  // Let go (see letGoEffect in prisoners.js): they talk about how they were treated.
  mercyDays: 3,         // fed for this many days: good word (EFFECTS.wordOfMercy)
  cruelDays: 1,         // starving when let go, or this many days starved: bad word (EFFECTS.wordOfCruelty)
  wordDays: 40,         // how long the raiders remember it (a year)
  color: 0x9e4539,      // the outline of a prisoner
};

// ----- ZONES ----- (the Areas and Zones panel, Z; see makeZonePanel in bottom-bar.js)
// Areas drawn on the map with a dragged box: left-drag draws the picked zone,
// right-drag removes it. Each entry, in the panel's button order:
//   label:     its button
//   color:     the box while dragging
//   set:       the colony method that adds or removes it: (left, top, right, bottom, add);
//              returning false shows limitNote
//   size:      the registry key with its size (shown in the panel's header)...
//   sizeText:  ...and how it reads
//   about:     the panel's info line (or aboutNow: a colony method that gives it)
//   options:   (optional) choices shown under the zones: 'crops' (the crop to
//              sow) or 'stock' (what the area takes, see STOCK_KINDS)
// A new zone is one more entry (and its set method).
const ZONES = {
  stockpile: { label: 'Stockpile', color: 0xfdcbb0, set: 'setStockpileArea', size: 'stockpileInfo', options: 'stock',
    sizeText: (info) => info, limitNote: 'The stockpile keeps at least 2 tiles',
    about: 'Villagers carry what they gather here, and eat from it. Pick what the next area you draw takes; draw over an area to change it. Under a roof, fresh food keeps longer.' },
  graveyard: { label: 'Graveyard', color: BURIAL.graveyardColor, set: 'setGraveyardArea', size: 'graveyardInfo',
    sizeText: (info) => info || 'none', limitNote: 'A graveyard must be in the open air, not in a room',
    about: 'Idle villagers carry the dead here and lay them to rest, the way of the era.' },
  gathering: { label: 'Gathering Spot', color: 0xf04f78, set: 'setGatherSpotArea', size: 'gatherSpotInfo',   // (the colour is GATHERING.color)
    sizeText: (info) => info || 'none', limitNote: 'The gathering spot must be in the open air, not in a room',
    about: 'On feast days and for funerals the village gathers here from midday: one person per tile, and the more who come, the happier they are. In frost and heavy rain they use a meeting hall if there is one. A campfire next to it keeps people warm.' },
  field: { label: 'Fields', color: 0xfbb954, set: 'setFieldZone', size: 'fieldSize',
    sizeText: (n) => n + ' tiles', options: 'crops', limitNote: 'Fields must be in the open air, not in a room' },
  pasture: { label: 'Pasture', color: PASTURE.color, set: 'setPastureArea', size: 'pastureInfo',
    sizeText: (info) => info || 'none', limitNote: 'A pasture must be in the open air, not in a room',
    about: 'The village\'s animals live and graze here. Put a fence and a gate round it (Build), or they stray. Too small, and some eat from the stores; where it freezes, all of them do in the cold season.' },
  // Zones for a room's use (use: true, see facilities.js): one only works in
  // a closed room that holds one of its "needs" (tile families). The zone can
  // cover any floor tile, furniture included. size: the panel's line.
  school: { label: 'School', color: 0x8fd3ff, set: 'setUseZone', size: 'schoolInfo', use: true,
    needs: ['lectern'], needsText: 'a lectern',
    sizeText: (info) => info || 'none',
    about: 'Draw it in a closed room with a lectern (Build). A villager holds classes there: everyone in the room learns at once, twice as fast, and children come to class. If someone knows Writing, the village can also research two techs at once.' },
  hospital: { label: 'Hospital', color: 0xf5a097, set: 'setUseZone', size: 'hospitalInfo', use: true,
    needs: ['sickbed'], needsText: 'a sickbed',
    sizeText: (info) => info || 'none',
    about: 'Draw it in a closed room with sickbeds (Build). The sick and badly hurt lie there, a villager treats them (a Healer best), and they get better faster; more with Medicine.' },
  church: { label: 'Place of Worship', color: 0xf9c22b, set: 'setUseZone', size: 'churchInfo', use: true,
    needs: ['shrine', 'altar'], needsText: 'a shrine or an altar', name: 'churchName',
    sizeText: (info) => info || 'none',
    about: 'Draw it in a closed room with a shrine or an altar (Build). A villager holds a service there each day, and the village is happier. The grander the place, the more: an altar in a room of 16 tiles, best of all in a stone room of 40. What it\'s called follows the place and era.' },
  hall: { label: 'Meeting Hall', color: 0xa884f3, set: 'setUseZone', size: 'hallInfo', use: true,
    needs: ['hearth', 'researchTable', 'lectern', 'shrine', 'altar'], needsText: 'a hearth, research table, lectern, shrine or altar',
    name: 'hallText', aboutNow: 'hallAbout',   // (what it's called and wants follows the era, see HALL)
    sizeText: (info) => info || 'none' },
  prison: { label: 'Prison', color: 0xae2334, set: 'setUseZone', size: 'prisonInfo', use: true,
    needs: ['bed'], needsText: 'a bed',
    sizeText: (info) => info || 'none',
    about: 'Draw it in a closed room with beds (Build), one per prisoner. After a raid, wounded raiders are brought here and fed. Click one to ask them to join, or let them go. They break out if the room is broken open or they starve. Winters need a hearth.' },
  // One room, marked as a whole (no "use": it can be a school or a home too).
  shelter: { label: 'Shelter', color: 0x0eaf9b, set: 'setShelterArea', size: 'shelterInfo',
    sizeText: (info) => info || 'none', limitNote: 'The shelter must be a closed room (walls and a door)',
    about: 'Click a closed room (it can be a home, school or place of worship too). In a raid, everyone who isn\'t drafted runs there and stays until the raiders are gone. One shelter at a time, one person per tile.' },
};
const DEFAULT_ZONE = 'stockpile';

// The four ways a villager can step: right, left, down, up.
// dx/dy mean "how much x and y change".
const DIRECTIONS = [
  { dx: 1, dy: 0 }, { dx: -1, dy: 0 },
  { dx: 0, dy: 1 }, { dx: 0, dy: -1 },
];

// The eight ways a walker can move along a path: the four above, plus the
// diagonals. "cost" is how long the step is: a diagonal is about 1.4 times
// a straight step (whole numbers, 10 and 14, keep the maths quick). Used by
// the pathfinding (findPathToAny in map.js). "Next to" still means the four
// DIRECTIONS above: villagers work from the side of a tree, not its corner.
const STEPS = [
  { dx: 1, dy: 0, cost: 10 }, { dx: -1, dy: 0, cost: 10 },
  { dx: 0, dy: 1, cost: 10 }, { dx: 0, dy: -1, cost: 10 },
  { dx: 1, dy: 1, cost: 14 }, { dx: -1, dy: 1, cost: 14 },
  { dx: 1, dy: -1, cost: 14 }, { dx: -1, dy: -1, cost: 14 },
];

// The kinds of job a villager can do next to a tile.
//   tile:     what must be on the tile for the job (a tree, a bush)
//   also:     (optional) another tile the job works on too (or a list of them)
//   duration: how long the job takes, in ms
//   going / doing: what the villager panel says while walking there / working
//   children: (optional) true: older children do it too (see CHORES in data/work.js)
const JOBS = {
  tend:    { patient: true, duration: WOUND.tendTime, going: 'Going to tend wounds', doing: 'Tending wounds' },
  chop:    { tile: 'tree', duration: CHOP_TIME,    going: 'Going to chop',    doing: 'Chopping' },
  harvest: { tile: 'bush', duration: HARVEST_TIME, going: 'Going to harvest', doing: 'Harvesting', children: true },
  uproot:  { tile: 'bush', also: 'emptyBush', duration: CLEAR_BUSH_TIME, going: 'Going to clear', doing: 'Clearing bush' },
  build:   { tile: 'blueprint', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstruct: { tile: 'wallRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildDoor:   { tile: 'doorBlueprint', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  convertDoor: { tile: 'wallDoorPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  convertStoneDoor: { tile: 'stoneWallDoorPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructDoor: { tile: 'doorRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildStoneWall:       { tile: 'stoneWallPlan', duration: STONE_BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructStoneWall: { tile: 'stoneWallRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildEarthWall:       { tile: 'earthWallPlan', duration: EARTH_BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructEarthWall: { tile: 'earthWallRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  convertEarthDoor: { tile: 'earthWallDoorPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  pickHerbs: { tile: 'herbs', done: 'finishPickHerbs', duration: HERBS.pickTime, going: 'Going to pick herbs', doing: 'Picking herbs' },
  // Hunting (see hunting.js): throwing at an animal close by, and butchering it once it's down.
  hunt:    { check: 'canHunt', done: 'finishThrow', sameMap: true, duration: HUNT.aimTime, going: 'Hunting', doing: 'Taking aim' },
  butcher: { check: 'canButcher', done: 'finishButcher', sameMap: true, duration: HUNT.butcherTime, going: 'Going to butcher', doing: 'Butchering' },
  // Herding (see herding.js): aimed at one of the village's animals, like hunting.
  collect:   { check: 'canHerd', done: 'finishCollect', sameMap: true, duration: PASTURE.collectTime, going: 'Going to the animals', doing: 'Tending the animals' },
  leadHome:  { check: 'canHerd', done: 'finishLeadHome', sameMap: true, duration: PASTURE.leadTime, going: 'Fetching a stray', doing: 'Catching a stray' },
  slaughter: { check: 'canHerd', done: 'finishSlaughter', sameMap: true, duration: PASTURE.slaughterTime, going: 'Going to butcher', doing: 'Butchering' },
  buildFence:       { tile: 'fencePlan', duration: FENCE_TIME, going: 'Going to build', doing: 'Building' },
  deconstructFence: { tile: 'fenceRemove', duration: FENCE_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildGate:        { tile: 'gatePlan', duration: FENCE_TIME, going: 'Going to build', doing: 'Building' },
  convertGate:      { tile: 'fenceGatePlan', duration: FENCE_TIME, going: 'Going to build', doing: 'Building' },
  deconstructGate:  { tile: 'gateRemove', duration: FENCE_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildLoom:        { tile: 'loomPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructLoom:  { tile: 'loomRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  mine:    { tile: 'rock', also: 'ironRock', done: 'finishMine', duration: MINE_TIME, going: 'Going to mine', doing: 'Mining' },
  plant:   { tile: 'grass', plant: 'tree', duration: PLANT_TIME, going: 'Going to plant', doing: 'Planting' },
  buildBed:    { tile: 'bedBlueprint', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructBed: { tile: 'bedRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildResearchTable: { tile: 'researchTablePlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructResearchTable: { tile: 'researchTableRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildLectern:       { tile: 'lecternPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructLectern: { tile: 'lecternRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildShrine:       { tile: 'shrinePlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructShrine: { tile: 'shrineRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildAltar:        { tile: 'altarPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructAltar:  { tile: 'altarRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildSickbed:       { tile: 'sickbedPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructSickbed: { tile: 'sickbedRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildMill:       { tile: 'millPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructMill: { tile: 'millRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildOven:       { tile: 'ovenPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructOven: { tile: 'ovenRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildWorkbench:       { tile: 'workbenchPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructWorkbench: { tile: 'workbenchRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildTradingPost:       { tile: 'tradingPostPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructTradingPost: { tile: 'tradingPostRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildHearth:      { tile: 'hearthPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructHearth: { tile: 'hearthRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildDryingRack:       { tile: 'dryingRackPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructDryingRack: { tile: 'dryingRackRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildWatchtower:       { tile: 'watchtowerPlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructWatchtower: { tile: 'watchtowerRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  buildCampfire:       { tile: 'campfirePlan', duration: BUILD_TIME, going: 'Going to build', doing: 'Building' },
  deconstructCampfire: { tile: 'campfireRemove', duration: DECONSTRUCT_TIME, going: 'Going to take down', doing: 'Taking down' },
  // Putting wood on a fire (FIRES; see warmth.js and crafting.js).
  refuel: { tile: 'hearth', also: Object.keys(FIRES), done: 'finishRefuel', sameMap: true, duration: HEARTH.refuelTime, children: true,
            going: 'Going to tend the fire', doing: 'Putting wood on the fire' },
  // (Grinding and baking are added by data/recipes.js, one job per recipe.)
  // sameMap: the job doesn't change the map, so it isn't redrawn after it.
  // One research session at a table (research: true): adds points to the project.
  research: { tile: 'researchTable', research: true, duration: RESEARCH.sessionTime, going: 'Going to research', doing: 'Researching' },
  // Putting out one burning tile (see blaze.js). anyWeather: rain doesn't slow it.
  douse: { check: 'isOnFire', done: 'finishDouse', sameMap: true, anyWeather: true, duration: BLAZE.douseTime, going: 'Going to put out the fire', doing: 'Putting out the fire' },
  // A guard's turn of keeping watch by a watchtower (see raids.js).
  watch: { tile: 'watchtower', done: 'finishWatch', sameMap: true, duration: WATCH.watchTime, going: 'Going to keep watch', doing: 'Keeping watch' },
  // Kicking a wall or door in a mood break (see MOOD_BREAKS and mood.js).
  kick: { check: 'isBreakable', done: 'finishKick', sameMap: true, duration: MOOD_BREAK.kickTime,
          going: 'Going to kick a wall', doing: 'Kicking the wall' },
  // One lesson (learner: true): aimed at another villager, like tend (see research.js).
  teach:   { learner: true, duration: TEACH.lessonTime, going: 'Going to teach', doing: 'Teaching' },
  // A class at a lectern in a school: everyone in the room learns (see facilities.js).
  teachClass: { tile: 'lectern', done: 'finishClass', sameMap: true, duration: SCHOOL.classTime,
                going: 'Going to teach a class', doing: 'Teaching a class' },
  // A service at a shrine or altar in a church (see facilities.js).
  service: { tile: 'altar', also: 'shrine', done: 'finishService', sameMap: true, duration: CHURCH.serviceTime,
             going: 'Going to hold a service', doing: 'Holding a service' },
  // Treating a patient in a hospital sickbed (see facilities.js).
  treat: { check: 'canTreat', done: 'finishTreat', sameMap: true, duration: HOSPITAL.treatTime,
           going: 'Going to treat the sick', doing: 'Treating' },
  // A herbal remedy for a sick villager: fetch a herb, then give it (see sickness.js).
  fetchHerbs: { check: 'canFetchHerbs', done: 'finishFetchHerbs', sameMap: true, duration: HERBS.fetchTime,
                going: 'Fetching herbs', doing: 'Fetching herbs' },
  giveRemedy: { check: 'canGiveRemedy', done: 'finishRemedy', sameMap: true, duration: HERBS.giveTime,
                going: 'Bringing a remedy', doing: 'Giving a remedy' },
  // A meal for someone sick who is kept apart, or a prisoner (see SICK_MEALS and sickness.js).
  fetchMeal: { check: 'canFetchMeal', done: 'finishFetchMeal', sameMap: true, duration: SICK_MEALS.fetchTime,
               going: 'Fetching a meal for someone', doing: 'Fetching a meal for someone' },
  giveMeal: { check: 'canGiveMeal', done: 'finishMeal', sameMap: true, duration: SICK_MEALS.giveTime,
              going: 'Bringing someone a meal', doing: 'Handing out a meal' },
  // Written knowledge (see RECORDS and research.js). The job's own "duration"
  // (the medium's writeTime or readTime) is used instead of this one.
  write:   { tile: 'researchTable', done: 'finishWriting', sameMap: true, duration: 30000, going: 'Going to write', doing: 'Writing' },
  read:    { check: 'canRead', done: 'finishReading', sameMap: true, duration: 5000, going: 'Going to read', doing: 'Reading' },
  // Farming (see farming.js). check: a colony method that says whether the
  // job can still be done there; done: the colony method that finishes it.
  plow: { tile: 'grass', check: 'canPlow', done: 'finishPlow', duration: PLOW_TIME, going: 'Going to plow', doing: 'Plowing' },
  sow:  { tile: 'field', check: 'canSow', done: 'finishSow', duration: SOW_TIME, going: 'Going to sow', doing: 'Sowing' },
  reap: { tile: 'field', check: 'canReap', done: 'finishReap', duration: REAP_TIME, going: 'Going to reap', doing: 'Reaping' },
  // Laying the dead to rest on a graveyard plot (see burial.js).
  bury: { tile: 'grass', check: 'canBury', done: 'finishBury', sameMap: true, duration: BURIAL.time,
          going: 'Carrying the dead', doing: 'Laying to rest' },
  // Laying a fallen raider in a prison bed (see prisoners.js).
  lockUp: { check: 'canLockUp', done: 'finishLockUp', sameMap: true, duration: PRISON.lockTime,
            going: 'Carrying a wounded raider to prison', doing: 'Locking up a raider' },
};

// ----- MENU GROUPS -----
// The Build and Actions panels show their choices in groups (one button per
// group, see makeGroupedChoices in bottom-bar.js). "groups" is the table of
// groups in order ({ key: label }), "entries" a list of [name, group key].
// Gives the groups in order, each { key, label, items: [names] } with its
// entries in table order. An entry with no group (or one not in the table)
// goes into an "Other" group at the end; empty groups are left out. (A
// display list: the tables themselves keep their order.)
function menuGroups(groups, entries) {
  const menu = Object.entries(groups).map(([key, label]) => ({ key: key, label: label, items: [] }));
  const other = { key: 'other', label: 'Other', items: [] };
  for (const [name, group] of entries) {
    (menu.find((g) => g.key === group) || other).items.push(name);
  }
  return [...menu, other].filter((g) => g.items.length > 0);
}

// The group of a menu (made by menuGroups) that holds "name".
function menuGroupOf(menu, name) {
  return menu.find((group) => group.items.includes(name));
}

// ----- ACTIONS -----
// What you can mark with a dragged box in the Actions panel (G). Idle
// villagers then do the marked ones by themselves. One entry per action:
// adding an action is adding an entry here. Plain data only.
//   label:     the button's name. showStock: an item whose stock the button
//              shows, like "Plant tree (3 seeds)"
//   color:     the color of the box and of the outline on marked tiles
//   tech:      the tech (a key of TECHS) the village must know to use it;
//              left out = always
//   tiles:     which tiles it can mark, and for each one:
//                job:  the villager job (in JOBS) done there. No job: the mark
//                      just waits (a picked bush waits for its berries).
//                      A job that plants (JOBS "plant") uses up a seed, which
//                      the villager fetches from the stockpile first.
//                hover: what hovering a marked tile says
//                outsideStockpile: the stockpile can't be marked
//   animals:   (optional) true: it marks the wild animals in the box, not
//              tiles (the mark is on the animal, see hunting.js)
//   summary:   how the count of marks is written in the panel. Each part
//              counts the marks on "tiles" (all of them if not given), with
//              "one" or "many" as the word (animals: true: counts marked animals).
//   group:     its group in the Actions panel (a key of ACTION_GROUPS; left
//              out = "Other"). about: one line for its button's tooltip.
const ACTIONS = {
  chop: {
    label: 'Chop trees', color: 0xf9c22b, group: 'plants',
    about: 'Villagers cut down the marked trees for wood.',
    tiles: {
      tree: { job: 'chop', hover: 'marked to chop' },
    },
    summary: [{ one: 'tree', many: 'trees' }],
  },
  harvest: {
    label: 'Harvest berries', color: 0xf04f78, group: 'plants',
    about: 'Villagers pick the berries of the marked bushes (each bush gives berries once a year).',
    tiles: {
      bush:      { job: 'harvest', hover: 'marked to harvest' },
      emptyBush: { hover: 'marked to harvest' },
    },
    summary: [{ one: 'bush', many: 'bushes' }],
  },
  herbs: {
    label: 'Pick herbs', color: 0x8ff8e2, group: 'plants', tech: 'herbalism',
    about: 'Villagers pick the marked healing herbs, to make remedies for the sick. New ones grow each year.',
    tiles: {
      herbs: { job: 'pickHerbs', hover: 'marked to pick' },
    },
    summary: [{ one: 'herb plant', many: 'herb plants' }],
  },
  clear: {
    label: 'Clear bushes', color: 0xf79617, group: 'plants',
    about: 'Villagers dig up the marked bushes for good, to free the land.',
    tiles: {
      bush:      { job: 'uproot', hover: 'marked to clear' },
      emptyBush: { job: 'uproot', hover: 'marked to clear' },
    },
    summary: [{ one: 'to clear', many: 'to clear' }],
  },
  plant: {
    label: 'Plant tree', showStock: 'treeSeeds', color: 0x1ebc73, tech: 'forestry', group: 'plants',
    about: 'Villagers plant a tree seed on the marked grass; it grows into a tree.',
    tiles: {
      grass: { job: 'plant', hover: 'marked to plant a tree', outsideStockpile: true },
    },
    summary: [{ one: 'to plant', many: 'to plant' }],
  },
  mine: {
    label: 'Mine rocks', color: 0x9babb2, group: 'mining',
    about: 'Villagers break the marked rocks for stone (and iron ore from veins).',
    tiles: {
      rock:     { job: 'mine', hover: 'marked to mine' },
      ironRock: { job: 'mine', hover: 'marked to mine' },
    },
    summary: [{ one: 'rock', many: 'rocks' }],
  },
  hunt: {
    label: 'Hunt', color: 0xea4f36, group: 'animals', animals: true,
    about: 'Villagers hunt the marked animals for meat and hides (a spear hits better than thrown stones). ' +
      'Leave enough of each kind: they have young once a year. Boar, warthogs and aurochs fight back.',
    tiles: {},
    summary: [{ one: 'animal', many: 'animals', animals: true }],
  },
};
const DEFAULT_ACTION = Object.keys(ACTIONS)[0];   // picked when the game starts
// The groups of the Actions panel, in order (see "group" in ACTIONS). A new
// group is one more line here.
const ACTION_GROUPS = {
  plants: 'Plants',
  mining: 'Mining',
  animals: 'Animals',
};
const ACTION_MENU = menuGroups(ACTION_GROUPS, Object.entries(ACTIONS).map(([name, action]) => [name, action.group]));

// The color of a food bar: green when fed, yellow when hungry (below
// HUNGRY_AT, so yellow always means "going to eat if there's food"),
// red when nearly starving. Used by the bar on the map AND the panel.
function foodColor(food) {
  if (food >= HUNGRY_AT) {
    return COLORS.foodFed;       // green (blue when colourblind)
  } else if (food >= 10) {
    return COLORS.foodHungry;    // yellow: hungry
  } else {
    return COLORS.foodStarving;  // red: nearly starving
  }
}

// Newcomers: on the first day of spring, summer and autumn, a traveler asks
// to join if the stockpile holds at least this much food per villager.
const NEWCOMER_FOOD_PER_VILLAGER = 10;
const VILLAGE_NAME_LENGTH = 24;   // the longest village name you can type on the start screen
const MAX_VILLAGERS = 60;   // the village never grows bigger than this (newcomers and births)
// Rows shown at once in the villager list (right; 40 pixels each, more
// scroll) and in the Villagers table (bottom bar; 24 each): as many as fit
// the UI size's height (12 and 17 at the Normal size).
const VILLAGER_LIST_ROWS = Math.floor((VIEW_HEIGHT - BOTTOM_BAR_HEIGHT - TOP_BAR_HEIGHT - 8 - 22) / 40);
const VILLAGER_LIST_WIDTH = 260; // how wide the villager list is, in pixels (room for full names)
const VILLAGER_TABLE_ROWS = Math.floor((VIEW_HEIGHT - BOTTOM_BAR_HEIGHT - 4 - TOP_BAR_HEIGHT - 8 - 82) / 24);
// Each newcomer gets a color nobody else has (the first free one in this
// list; past 28 villagers a random one from it): purple, orange, teal, pink, white,
// brown, then more.
const NEWCOMER_COLORS = [0x905ea9, 0xf79617, 0x0eaf9b, 0xf04f78, 0xffffff, 0x966c6c, 0xfbff86,
  0x8fd3ff, 0x8ff8e2, 0xae2334, 0x6b3e75, 0x1ebc73, 0xfb6b1d, 0x4d65b4,
  0xfca790, 0x484a77, 0xd5e04b, 0x30e1b9, 0xa884f3, 0x9e4539, 0xc7dcd0,
  0x0b8a8f, 0xfbb954, 0x0b5e65, 0xf68181, 0x9babb2, 0xa24b6f, 0x91db69];

// ----- COMBAT -----
// The sides a fighter can be on (see combat.js). The village's own side comes
// later (step 3: drafted villagers). A new kind of enemy is one more entry.
//   name:   what one of them is called ("Raider")
//   color:  the color of their body
//   weapon: what they fight with (a key of WEAPONS)
//   killer: how a death they cause is told: "Ada has died of {killer}."
//   canFall: beaten by a villager, they may fall alive and be taken prisoner (see PRISON)
const SIDES = {
  raiders: { name: 'Raider', color: 0x9e4539, weapon: 'club', killer: 'wounds from a raider', canFall: true },
  // Merchants (see merchants.js): peaceful (nobody fights them, they fight
  // nobody); click one to trade.
  traders: { name: 'Merchant', color: 0xfbb954, weapon: 'club', killer: 'wounds', peaceful: true },
};

// Weapons. Every fighter has one. Villagers fight with fists until they take
// a weapon item from the stockpile (an item with "weapon", like the spear,
// see ITEMS and findArmWork in combat.js). Bows and armour can be more entries.
//   damage:   health taken off by one hit that lands: [lowest, highest]
//   hitChance: how often a swing lands (0.6 = 60% of the time)
//   range:    how close (in tiles) they must be to hit; 1 = right next to them
//   cooldown: ms between two swings (at normal speed)
//   throwChance: how often a throw hits an animal when hunting (bare hands: a
//             thrown stone; see finishThrow in hunting.js)
const WEAPONS = {
  fists: { name: 'Fists', damage: [4, 8],  hitChance: 0.7, range: 1, cooldown: 1200, throwChance: 0.45 },
  club:  { name: 'Club',  damage: [5, 10], hitChance: 0.6, range: 1, cooldown: 1500, throwChance: 0.4 },
  // A wooden spear with a fire-hardened point: hits harder, and reaches
  // over one tile (so it also reaches over a wall).
  spear: { name: 'Spear', damage: [8, 14], hitChance: 0.65, range: 2, cooldown: 1400, throwChance: 0.7 },
  // A spear with a forged iron head (Smithing): hits harder and more often.
  ironSpear: { name: 'Iron spear', damage: [11, 18], hitChance: 0.7, range: 2, cooldown: 1400, throwChance: 0.75 },
};

// Other combat numbers.
const COMBAT = {
  stepTime: 350,        // ms for a fighter to walk one tile (villagers on an order: ORDER_STEP_TIME)
  thinkTime: 600,       // ms to wait before looking again, when there's no enemy or no way to one
  defaultWeapon: 'fists',  // for anyone with no weapon of their own
  engageRange: 8,       // tiles: a drafted villager goes after enemies this close by themselves
  fleeRange: 5,         // tiles: villagers who aren't drafted run from enemies this close
};
// The shelter: a room the player marks (Areas and Zones), where villagers who
// aren't drafted run in a raid (see shelter.js).
const SHELTER = {
  tooClose: 2,          // tiles: with an enemy this close to their next step, they run from them first
  wait: 1000,           // ms between two looks at whether the raiders are gone
  lookAgain: 3000,      // ms before someone who found it full (or no way in) tries again
  going: 'Running to the shelter',   // what they're doing, on the way (other code checks it)...
  inside: 'In the shelter',          // ...and in there
};
const DEV_RAIDER_GROUP = 3;   // how many raiders the dev tools spawn at once

// The raid event (see startRaid in raids.js). Raiders come for the
// stockpile, steal what they can carry, and run back off the map.
const RAID = {
  baseSize: 2,          // raiders in a raid on a poor village...
  // A rich village draws more (see villageWealth and raidSize in raids.js):
  wealthPerRaider: 50,  // ...plus one for every 50 things in the stockpile...
  buildingsPerRaider: 150,   // ...and one for every 150 wood or stone that went into its buildings
  wealthGroups: ['furniture', 'production'],   // which buildings count (BUILD_GROUPS): not walls, fences and towers
  maxSize: 8,           // never more than this...
  maxPerVillager: 0.25, // ...or, in a big village, than this many per villager
  carry: 10,            // how much one raider can carry away: from the stacks they stand on...
  moreWithin: 12,       // ...going on to more goods this many steps away while their hands aren't full
  engageRange: 3,       // tiles: raiders fight villagers this close, and ignore the rest
  fleeHealth: 30,       // a raider hurt down to this health gives up and runs
  // Raids that take captives (see "captives" on a raid event, combat.js):
  grabChance: 0.5,      // the chance a raider next to a villager grabs them instead of hitting
  carrySlowdown: 1.6,   // a raider carrying someone walks this many times slower (time to catch them)
};

// ----- DISEASES -----
// Every sickness a villager can catch (see sickness.js). Adding a disease is
// adding an entry here. Plain data only.
//   name:         shown in the info window and hover text
//   cause:        for the death message: "Ada has died of the plague."
//   days:         how long it lasts, in game days: [shortest, longest]
//   damagePerDay: health lost per day while sick, rolled once for each
//                 villager: [lowest, highest]
//   spreadRange:  tiles: healthy villagers this close can catch it
//   spreadChance: the chance, at each check, that one sick villager passes it
//                 to one healthy villager in range
//   immuneAfter:  true = someone who got better never catches it again
//   color:        the outline of a sick villager
const DISEASES = {
  // The plague. About half of those who catch it die (3 to 6 days at 10 to
  // 30 health a day, with no healing while sick).
  plague: {
    name: 'The plague', cause: 'the plague',
    days: [3, 6], damagePerDay: [10, 30],
    spreadRange: 2, spreadChance: 0.12,
    immuneAfter: true,
    color: 0xa2a947,
  },
  // The bloody flux (dysentery): common everywhere, and worst where soldiers
  // and refugees pass. Milder than the plague: most get better (2 to 5 days
  // at 3 to 12 health a day), but you can catch it again.
  flux: {
    name: 'The bloody flux', cause: 'the bloody flux',
    days: [2, 5], damagePerDay: [3, 12],
    spreadRange: 1, spreadChance: 0.08,
    immuneAfter: false,
    color: 0xab947a,
  },
  // St Anthony's fire (ergotism): poisoning from mouldy rye. It doesn't spread
  // (spreadChance 0). Slow and painful; the weak may die.
  ergotism: {
    name: 'Saint Anthony\'s fire', cause: 'Saint Anthony\'s fire',
    days: [3, 7], damagePerDay: [3, 9],
    spreadRange: 0, spreadChance: 0,
    immuneAfter: false,
    color: 0xb33831,
  },
  // Smallpox (la petite vérole): it spreads easily, and about one in five who
  // catch it die (4 to 7 days at 5 to 20 health a day). Those who live are
  // marked by its scars, and never catch it again.
  smallpox: {
    name: 'Smallpox', cause: 'smallpox',
    days: [4, 7], damagePerDay: [5, 20],
    spreadRange: 2, spreadChance: 0.1,
    immuneAfter: true,
    color: 0xfca790,
  },
};
// How often (ms of game time) sick villagers may pass their disease on.
const SICKNESS_CHECK_TIME = 10000;

// ----- VILLAGER INFO -----
// The sections of the villager info window (select a villager, press I).
// Each entry: a title, "lines", the name of the UI method that returns
// the section's text lines for a villager (see villager-info.js), and "tab",
// the tab it shows in (a key of VILLAGER_INFO_TABS; none: the first tab).
// Optional "button": { label, open }: a small button beside the title that
// calls the UI method "open" with the villager (Work: Change).
// A new system (age, knowledge, family...) adds a section here.
const VILLAGER_INFO_TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'home', label: 'Home & mood' },
  { key: 'knows', label: 'Knows' },
];
const VILLAGER_INFO = [
  { title: 'About',    lines: 'infoAbout',     tab: 'overview' },
  { title: 'Doing',    lines: 'infoStatus',    tab: 'overview' },
  { title: 'Work',     lines: 'infoWork',      tab: 'overview', button: { label: 'Change', open: 'openWorkTab' } },
  { title: 'Traits',   lines: 'infoTraits',    tab: 'overview' },
  { title: 'Needs',    lines: 'infoNeeds',     tab: 'overview' },
  { title: 'Health',   lines: 'infoHealth',    tab: 'overview' },
  { title: 'Carrying', lines: 'infoCarrying',  tab: 'overview' },
  { title: 'Home',     lines: 'infoHome',      tab: 'home' },
  { title: 'Mood',     lines: 'infoMood',      tab: 'home' },
  { title: 'Knows',    lines: 'infoKnowledge', tab: 'knows' },
];

// Our three villagers. Colors are written as hex numbers (0xRRGGBB).
// A new village gives them random names from its place and era (see makeVillagers); the
// names here are for saves from before that (see guessSex).
// sex: 'f' or 'm'; age: in years when the village is founded (see AGE).
const VILLAGERS = [
  { name: 'Ada',  color: 0xea4f36, sex: 'f', age: 24 }, // red
  { name: 'Bram', color: 0x4d9be6, sex: 'm', age: 27 }, // blue
  { name: 'Cora', color: 0xf9c22b, sex: 'f', age: 31 }, // yellow
];


// ---------------------------------------------------------------------
//  SOUNDS (played by sound.js). One line per sound: its file in the
//  sounds/ folder and how loud it is (0 to 1). A missing file is fine:
//  that sound just stays quiet.
// ---------------------------------------------------------------------
const SOUNDS = {
  volume: 0.6,   // all sounds together
  gap: 60,       // ms: a second sound this soon after one is skipped
  list: {
    click: { file: 'sounds/click.ogg', volume: 0.6 },  // any button
    open:  { file: 'sounds/open.ogg',  volume: 0.5 },  // opening a panel or the menu
    place: { file: 'sounds/place.ogg', volume: 0.5 },  // walls, marks, stockpile, fields
  },
};
