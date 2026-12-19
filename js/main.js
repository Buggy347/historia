// =====================================================================
//  Historia - a tiny colony sim
//  It opens on a start screen where you pick a place and an era. Then you
//  look after a small village: send villagers to harvest berries, chop
//  trees and build walls; they eat from the stockpile on their own, and
//  the seasons and historical events (like the harvest) test the village.
//
//  The game is split over the files in this folder. index.html loads them
//  in order, and this file comes LAST, because it starts the game using
//  the scenes defined in the others. See DESIGN.md for which file owns what.
// =====================================================================
// ---------------------------------------------------------------------
//  START THE GAME
// ---------------------------------------------------------------------
// The fonts first (fonts.js), so every text is measured with them.
loadFonts().finally(() => new Phaser.Game({
  type: Phaser.AUTO,                   // let Phaser pick the best renderer
  // The canvas: the view size (800 x 576 at the Normal UI size) times
  // SCREEN_ZOOM, the screen's real size (see settings.js).
  width: Math.round(VIEW_WIDTH * SCREEN_ZOOM),
  height: Math.round(VIEW_HEIGHT * SCREEN_ZOOM),
  backgroundColor: '#2e222f',
  // HTML5 Audio can load sound files from file:// (Web Audio can't).
  audio: { disableWebAudio: true },
  // Fit the browser window (keeping the shape), centered.
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  // All the scenes. Only the first one (the start screen) starts by itself.
  // Its Start button starts the colony, which launches the UI on top.
  scene: [StartScene, ColonyScene, UIScene],
}));
