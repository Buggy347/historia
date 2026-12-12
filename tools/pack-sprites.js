// tools/pack-sprites.js - part of Historia (see DESIGN.md).
//  Packs every PNG in the sprites/ folder into js/data/sprite-files.js, so
//  the game can use them when index.html is opened by double-clicking.
//  (Browsers don't let a page opened from a file turn PNG files on disk into
//  textures, but they do allow pictures written inside a script.)
//
//  Run it after adding or changing a sprite:
//    double-click pack-sprites.bat, or type: node tools/pack-sprites.js
//  Then reload the game.

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const spriteDir = path.join(root, 'sprites');
const outFile = path.join(root, 'js', 'data', 'sprite-files.js');
const TILE_SIZE = 32;   // keep in step with TILE_SIZE in settings.js

const names = fs.existsSync(spriteDir)
  ? fs.readdirSync(spriteDir).filter(f => f.toLowerCase().endsWith('.png')).sort()
  : [];

const lines = [];
for (const file of names) {
  const key = file.slice(0, -4);   // grass.png -> grass
  const bytes = fs.readFileSync(path.join(spriteDir, file));
  // A PNG's width and height are in its header (bytes 16-23).
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  const note = width === TILE_SIZE && height === TILE_SIZE ? '' : `  (warning: ${width} x ${height}, tiles are ${TILE_SIZE} x ${TILE_SIZE})`;
  console.log(`  ${file}: ${width} x ${height}${note}`);
  lines.push(`  ${JSON.stringify(key)}: 'data:image/png;base64,${bytes.toString('base64')}',`);
}

const text = `// data/sprite-files.js - part of Historia (see DESIGN.md).
//  MADE BY tools/pack-sprites.js: don't edit by hand. It holds every PNG in
//  the sprites/ folder, by file name without ".png" (see the "sprite" of a
//  tile in TILES, and sprites.js).
const SPRITE_FILES = {
${lines.join('\n')}
};
`;
fs.writeFileSync(outFile, text);
console.log(`Packed ${names.length} sprite(s) into js/data/sprite-files.js. Reload the game to see them.`);
