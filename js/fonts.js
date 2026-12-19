// fonts.js - part of Historia (see DESIGN.md for how the files fit together).
//  The game's own fonts, bundled so it works offline: the files are packed
//  into data/font-files.js (FONT_FILES, made by tools/pack-fonts.js) and
//  added to the page here before the game starts (main.js), so every text
//  is measured with the right font. Which font each kind of text uses is
//  THEME.fonts (ui-kit.js). Loaded after data/font-files.js, before ui-kit.js.

// One line per font file: the family name used in THEME.fonts, the file in
// fonts/ and its weight ('400 900' for a font that holds every weight).
const FONT_FACES = [
  { family: 'Alegreya Sans', file: 'AlegreyaSans-Regular.ttf', weight: '400' },
  { family: 'Alegreya Sans', file: 'AlegreyaSans-Bold.ttf', weight: '700' },
  { family: 'Alegreya', file: 'Alegreya[wght].ttf', weight: '400 900' },
];

// Add every font in FONT_FACES to the page. The promise is done when they
// have all loaded or failed (a font that fails falls back to the next one
// in THEME.fonts, like Arial, so the game still starts).
function loadFonts() {
  if (typeof FontFace === 'undefined' || typeof FONT_FILES === 'undefined') {
    return Promise.resolve();
  }
  return Promise.all(FONT_FACES.map((f) => {
    if (!FONT_FILES[f.file]) {
      console.warn(`Font ${f.file} isn't packed: run pack-fonts.bat`);
      return null;
    }
    const face = new FontFace(f.family, `url("${FONT_FILES[f.file]}")`, { weight: f.weight });
    document.fonts.add(face);
    return face.load().catch((e) => console.warn(`Font ${f.file} didn't load`, e));
  }));
}
