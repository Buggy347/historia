// sound.js - part of Historia (see DESIGN.md for how the files fit together).
//  Sounds: loading the files in SOUNDS (settings.js) and playing them.
//  The game runs from file:// (double-clicked index.html), so main.js tells
//  Phaser to use HTML5 Audio, which can load files from there.
//  If a sound file is missing, the game just stays quiet.

// Mute is the player's own setting (like a game option), kept in the
// browser apart from the save games.
const SOUND_MUTE_KEY = 'historia-sound-muted';
let soundMuted = false;
try { soundMuted = localStorage.getItem(SOUND_MUTE_KEY) === '1'; } catch (e) { /* no storage: sound on */ }

// When the last interface sound played (ms). Two sounds from one click
// (for example "open" from a panel button, then the general "click") would
// overlap, so the second one within SOUNDS.gap is skipped.
let lastSoundTime = -Infinity;

// Queue every sound file in SOUNDS. Called from a scene's preload();
// the loaded sounds are shared by all scenes.
function loadSounds(scene) {
  for (const [key, sound] of Object.entries(SOUNDS.list)) {
    if (!scene.cache.audio.exists(key)) {
      scene.load.audio(key, sound.file);
    }
  }
}

// Play one sound by its key in SOUNDS.list. Does nothing when muted, when
// the key is unknown, or when its file couldn't be loaded.
function playSound(scene, key) {
  const sound = SOUNDS.list[key];
  if (soundMuted || !sound || !scene.cache.audio.exists(key)) {
    return;
  }
  const now = performance.now();
  if (now - lastSoundTime < SOUNDS.gap) {
    return;
  }
  lastSoundTime = now;
  try {
    scene.sound.play(key, { volume: SOUNDS.volume * (sound.volume ?? 1) });
  } catch (e) { /* a sound that won't play is never worth a crash */ }
}

// Make every click on a button in this scene play the "click" sound.
// Buttons are the things with a hand cursor; panel backgrounds (also
// clickable, so clicks don't reach the map) stay quiet.
// (Phaser sends 'gameobjectdown' after the button's own pointerdown, so a
// button that plays its own sound wins, and the click is skipped.)
function clickSounds(scene) {
  scene.input.on('gameobjectdown', (pointer, thing) => {
    if (thing.input && thing.input.cursor === 'pointer') {
      playSound(scene, 'click');
    }
  });
}

// Turn sound on or off, and remember it.
function setSoundMuted(muted) {
  soundMuted = muted;
  try { localStorage.setItem(SOUND_MUTE_KEY, muted ? '1' : '0'); } catch (e) { /* fine */ }
}
