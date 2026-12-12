// sprites.js - part of Historia (see DESIGN.md for how the files fit together).
//  Sprites: pictures made in a paint program (PNGs in the sprites/ folder),
//  used instead of the shapes drawn in code. A tile picks one with
//  "sprite" in TILES. The PNGs are packed into SPRITE_FILES
//  (data/sprite-files.js) by tools/pack-sprites.js, because a page opened
//  from a file can't load PNG files as textures by itself.
//  A sprite that isn't packed (or fails to load) is simply left out: the
//  tile is drawn in code as before.

// Queue every packed sprite. Called from the start screen's preload(); the
// loaded textures are shared by all scenes.
function loadSprites(scene) {
  for (const [name, data] of Object.entries(SPRITE_FILES)) {
    const key = 'sprite:' + name;
    if (!scene.textures.exists(key)) {
      scene.load.image(key, data);
    }
  }
}

// The texture key of a tile's sprite, or null if it has none (or it didn't
// load): then the tile is drawn in code. A tile that looks "like" another
// uses that one's sprite.
function tileSprite(scene, tile) {
  const name = tile.sprite || (tile.like && TILES[tile.like].sprite);
  const key = name && 'sprite:' + name;
  return key && scene.textures.exists(key) ? key : null;
}
