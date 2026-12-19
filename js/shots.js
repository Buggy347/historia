// shots.js - part of Historia (see DESIGN.md for how the files fit together).
//  Screenshot mode, for tools/screenshots.js: the tool opens the game with
//  index.html?shot=NAME&size=normal|small|smaller&seed=N&villagers=N
//  and the game opens that screen by itself. Without "shot" in the address,
//  nothing here does anything.
//  Loaded right after options.js and BEFORE settings.js, because the UI size
//  must be set before VIEW_WIDTH and VIEW_HEIGHT are worked out.

// The shot asked for in the address, or null in a normal game.
//   name:      what to show (see runShot): 'colony', 'build', 'research:classical',
//              'dev:Time', 'menu:settings', 'info', 'banner', 'start', 'start:settings'...
//   size:      a key of UI_SIZES
//   seed:      the same seed gives the same map, so pictures compare
//   villagers: how many grown-ups to add (dev tools' Add villagers)
const SHOT = (() => {
  let params;
  try {
    params = new URLSearchParams(window.location.search);
  } catch (e) {
    return null;
  }
  const name = params.get('shot');
  if (!name) {
    return null;
  }
  return {
    name: name,
    size: params.get('size') || 'normal',
    seed: Number(params.get('seed')) || 1,
    villagers: Number(params.get('villagers')) || 0,
  };
})();

// For this one page load (nothing is stored, see setOption): the size asked
// for, no hints, no sound, not fullscreen, and a seeded Math.random
// (mulberry32), so the map and names are the same every time.
if (SHOT) {
  if (UI_SIZES[SHOT.size]) {
    options.uiSize = SHOT.size;
  }
  options.hints = false;
  options.master = 0;
  options.fullscreen = false;
  let seed = SHOT.seed >>> 0;
  Math.random = function () {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The shot's name split at the first ':' ('dev:Time' -> ['dev', 'Time']).
function shotParts() {
  const at = SHOT.name.indexOf(':');
  return at < 0 ? [SHOT.name, ''] : [SHOT.name.slice(0, at), SHOT.name.slice(at + 1)];
}

// The start screen (called at the end of StartScene.create): shots named
// start... stay here ('start:settings' opens Settings); any other shot
// starts a new game straight away.
function runStartShot(scene) {
  if (!SHOT) {
    return;
  }
  const [what, page] = shotParts();
  if (what !== 'start') {
    scene.startGame();
  } else if (page === 'settings') {
    scene.openSettings();
  }
}

// The game (called at the end of UIScene.create): open the screen the shot
// names. Shortly after the start, so the colony has run a frame first.
//   colony            nothing opened
//   PANEL, PANEL:Tab  a bottom-bar panel (a key of ui.panels), and its tab
//                     or group (the panel's showTab, if it has one)
//   dev, dev:Tab      the dev tools, on that tab
//   menu, menu:page   the pause menu, on that page (main, load, controls...)
//   info, info:Tab    the info window for the first villager (and its tab)
//   banner            a question banner (Hannibal's recruiters)
function runShot(ui) {
  if (!SHOT) {
    return;
  }
  ui.time.delayedCall(100, () => {
    const colony = ui.colony;
    if (SHOT.villagers > 0) {
      colony.devAddVillagers(SHOT.villagers);
    }
    const [what, tab] = shotParts();
    if (ui.panels[what]) {
      ui.togglePanel(what);
      const panel = ui.panels[what];
      if (tab && panel.showTab) {
        panel.showTab(tab);
      }
    } else if (what === 'dev') {
      ui.toggleDevPanel();
      if (tab && ui.devTabNames.includes(tab)) {
        ui.showDevTab(ui.devTabNames.indexOf(tab));
      }
    } else if (what === 'menu') {
      ui.openMenu();
      if (tab) {
        ui.showMenuPage(tab);
      }
    } else if (what === 'info') {
      const v = colony.villagers[0];
      if (v) {
        colony.select(v);
        ui.openInfo(v);
        if (tab && ui.showInfoTab) {
          ui.showInfoTab(tab);
        }
      }
    } else if (what === 'banner') {
      colony.showChoice('hannibalRecruits');
    }
  });
}
