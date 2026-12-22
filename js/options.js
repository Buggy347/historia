// options.js - part of Historia (see DESIGN.md for how the files fit together).
//  The player's own options (the Settings page): volumes, UI size,
//  fullscreen, colour palette. Kept in the browser apart from the save
//  games, so they stay the same for every game. Loaded BEFORE settings.js,
//  because the UI size decides the game's size (VIEW_WIDTH, VIEW_HEIGHT).

const OPTIONS_KEY = 'historia-options';
const OLD_MUTE_KEY = 'historia-sound-muted';   // the old Sound On/Off button

// Every option and its value when nothing is stored yet. A new option is
// one more line here (old stored options get the default).
const OPTION_DEFAULTS = {
  master: 1,           // master volume, 0 to 1
  ui: 1,               // interface sounds (clicks, panels), 0 to 1
  uiSize: 'normal',    // a key of UI_SIZES
  palette: 'normal',   // a key of PALETTES
  fullscreen: false,   // go fullscreen at the first click
  hints: true,         // tutorial hints (see hints.js)
  hintsSeen: [],       // ids of the HINTS already shown
  quietBanners: [],    // groups of event banners that don't pause the game (keys of BANNERS.groups)
};

// UI size = the size the game is drawn at, before it is stretched to fill
// the window. A bigger size makes everything look smaller and shows more
// of the map. All keep the same shape (25 : 18).
const UI_SIZES = {
  normal:  { label: 'Normal',  width: 800,  height: 576 },
  small:   { label: 'Small',   width: 1000, height: 720 },
  smaller: { label: 'Smaller', width: 1200, height: 864 },
};

// Colours that carry a meaning (good or bad, danger, hungry...). The
// colourblind one uses blue and orange (Okabe-Ito colours), which people
// with red-green colour blindness can tell apart. Text colours are '#...',
// colours for shapes are numbers (0x...).
const PALETTES = {
  normal: {
    label: 'Normal',
    good: '#1ebc73', bad: '#ea4f36',            // +10 / -15 mood...
    danger: '#f68181', warning: '#fbb954',      // alerts, warnings in text
    foodFed: 0x1ebc73, foodHungry: 0xf9c22b, foodStarving: 0xea4f36,
    mark: 0xea4f36,                             // "take down" and "can't place here" marks
    knownEdge: 0x1ebc73, knownText: '#91db69',  // known techs
  },
  colorblind: {
    label: 'Colourblind',
    good: '#56b4e9', bad: '#e69f00',
    danger: '#ff9f40', warning: '#f0e442',
    foodFed: 0x56b4e9, foodHungry: 0xf0e442, foodStarving: 0xd55e00,
    mark: 0xd55e00,
    knownEdge: 0x56b4e9, knownText: '#9fd4f5',
  },
};

// The options in use: the defaults, then what was stored on top.
const options = Object.assign({}, OPTION_DEFAULTS);
try {
  const stored = JSON.parse(localStorage.getItem(OPTIONS_KEY) || 'null');
  if (stored && typeof stored === 'object') {
    for (const key of Object.keys(OPTION_DEFAULTS)) {
      if (key in stored) {
        options[key] = stored[key];
      }
    }
  } else if (localStorage.getItem(OLD_MUTE_KEY) === '1') {
    options.master = 0;   // the old "Sound: Off" carries over
  }
} catch (e) { /* no storage or a broken value: the defaults */ }
if (!UI_SIZES[options.uiSize]) options.uiSize = 'normal';
if (!PALETTES[options.palette]) options.palette = 'normal';
if (!Array.isArray(options.hintsSeen)) options.hintsSeen = [];
if (!Array.isArray(options.quietBanners)) options.quietBanners = [];

// Change one option and remember it.
function setOption(key, value) {
  options[key] = value;
  // (Screenshot mode changes options for one page load: never stored, see shots.js.)
  if (typeof SHOT === 'undefined' || !SHOT) {
    try { localStorage.setItem(OPTIONS_KEY, JSON.stringify(options)); } catch (e) { /* fine */ }
  }
  if (key === 'palette') {
    applyPalette();
  }
}

// The meaningful colours in use (read each time they're drawn, so a change
// shows as things redraw).
const COLORS = {};
function applyPalette() {
  Object.assign(COLORS, PALETTES[options.palette] || PALETTES.normal);
}
applyPalette();

// Turn a colour number (0x2ecc71) into text form ('#2ecc71').
function colorText(n) {
  return '#' + n.toString(16).padStart(6, '0');
}
