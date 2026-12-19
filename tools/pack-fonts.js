// tools/pack-fonts.js - part of Historia (see DESIGN.md).
//  Packs every font file (.ttf, .otf, .woff, .woff2) in the fonts/ folder
//  into js/data/font-files.js, so the game can use them when index.html is
//  opened by double-clicking. (Browsers don't let a page opened from a file
//  load font files from disk, but they do allow fonts written inside a
//  script, the same as sprites: see tools/pack-sprites.js.)
//
//  Run it after adding or changing a font:
//    double-click pack-fonts.bat, or type: node tools/pack-fonts.js
//  Then add the font to FONT_FACES in js/fonts.js and reload the game.

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const fontDir = path.join(root, 'fonts');
const outFile = path.join(root, 'js', 'data', 'font-files.js');
const TYPES = { '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2' };

const names = fs.existsSync(fontDir)
  ? fs.readdirSync(fontDir).filter(f => TYPES[path.extname(f).toLowerCase()]).sort()
  : [];

const lines = [];
for (const file of names) {
  const bytes = fs.readFileSync(path.join(fontDir, file));
  console.log(`  ${file}: ${Math.round(bytes.length / 1024)} KB`);
  const type = TYPES[path.extname(file).toLowerCase()];
  lines.push(`  ${JSON.stringify(file)}: 'data:${type};base64,${bytes.toString('base64')}',`);
}

const text = `// data/font-files.js - part of Historia (see DESIGN.md).
//  MADE BY tools/pack-fonts.js: don't edit by hand. It holds every font file
//  in the fonts/ folder, by file name (see FONT_FACES in fonts.js).
const FONT_FILES = {
${lines.join('\n')}
};
`;
fs.writeFileSync(outFile, text);
console.log(`Packed ${names.length} font(s) into js/data/font-files.js. Reload the game to see them.`);
