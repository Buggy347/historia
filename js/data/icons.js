// data/icons.js - part of Historia (see DESIGN.md for how the files fit together).
//  The pictures on the top and bottom bars (UI_ICONS), drawn in code from
//  shapes (see drawShapes in items.js), about 20 x 20 pixels around their
//  middle (x and y from -10 to 10). Loaded after items.js (food and farm use
//  item pictures). A new icon is one more entry; a bar button names it with
//  "icon" (BOTTOM_PANELS in bottom-bar.js, the speed buttons in top-bar.js).

const ICON_INK = 0x2e222f;     // dark edges, so icons show on a yellow (picked) button too
const ICON_WHITE = 0xffffff;
const ICON_WOOD = 0xab947a;
const ICON_DARK_WOOD = 0x4c3e24;
const ICON_GOLD = 0xf9c22b;

// A play triangle from x1 to x2, height h (for the speed buttons).
function playIcon(x1, x2, h) {
  return { shape: 'poly', points: [[x1, -h], [x2, 0], [x1, h]], color: ICON_WHITE, outline: ICON_INK };
}

const UI_ICONS = {
  // ----- top bar -----
  menu: [
    { shape: 'rect', x: -8, y: -7, w: 16, h: 3, color: ICON_WHITE, outline: ICON_INK },
    { shape: 'rect', x: -8, y: -1.5, w: 16, h: 3, color: ICON_WHITE, outline: ICON_INK },
    { shape: 'rect', x: -8, y: 4, w: 16, h: 3, color: ICON_WHITE, outline: ICON_INK },
  ],
  pause: [
    { shape: 'rect', x: -6, y: -7, w: 4, h: 14, color: ICON_WHITE, outline: ICON_INK },
    { shape: 'rect', x: 2, y: -7, w: 4, h: 14, color: ICON_WHITE, outline: ICON_INK },
  ],
  speed1: [playIcon(-5, 6, 7)],
  speed2: [playIcon(-8, 0, 6), playIcon(0, 8, 6)],
  speed3: [playIcon(-9, -3, 5), playIcon(-3, 3, 5), playIcon(3, 9, 5)],
  speed5: [
    playIcon(-10, -2, 6), playIcon(-3, 5, 6),
    { shape: 'rect', x: 6, y: -6, w: 3, h: 12, color: ICON_WHITE, outline: ICON_INK },
  ],
  speed10: [
    playIcon(-11, -5, 6), playIcon(-6, 0, 6), playIcon(-1, 5, 6),
    { shape: 'rect', x: 6, y: -6, w: 3, h: 12, color: ICON_WHITE, outline: ICON_INK },
  ],
  // Settlement (hamlet, village, town, city): two houses, a big one in front.
  settlement: [
    { shape: 'poly', points: [[2, -1], [6, -6], [10, -1]], color: 0x9e4539, outline: ICON_INK },
    { shape: 'rect', x: 3, y: -1, w: 6, h: 8, color: ICON_WOOD, outline: ICON_INK },
    { shape: 'poly', points: [[-10, 0], [-3, -8], [4, 0]], color: 0xb33831, outline: ICON_INK },
    { shape: 'rect', x: -8, y: 0, w: 10, h: 9, color: 0xfdcbb0, outline: ICON_INK },
    { shape: 'rect', x: -4, y: 4, w: 3, h: 5, color: ICON_DARK_WOOD },
  ],
  // Stability: a pair of scales.
  stability: [
    { shape: 'rect', x: -1, y: -8, w: 2, h: 14, color: ICON_GOLD },
    { shape: 'rect', x: -5, y: 6, w: 10, h: 2, color: ICON_GOLD },
    { shape: 'line', x1: -8, y1: -5, x2: 8, y2: -5, color: ICON_GOLD, width: 2 },
    { shape: 'line', x1: -8, y1: -5, x2: -10, y2: 1, color: ICON_GOLD },
    { shape: 'line', x1: -8, y1: -5, x2: -6, y2: 1, color: ICON_GOLD },
    { shape: 'line', x1: 8, y1: -5, x2: 6, y2: 1, color: ICON_GOLD },
    { shape: 'line', x1: 8, y1: -5, x2: 10, y2: 1, color: ICON_GOLD },
    { shape: 'rect', x: -11, y: 1, w: 6, h: 2, color: ICON_GOLD },
    { shape: 'rect', x: 5, y: 1, w: 6, h: 2, color: ICON_GOLD },
  ],
  // Political power: a crown.
  power: [
    { shape: 'poly', points: [[-9, 6], [-9, -5], [-5, 0], [0, -8], [5, 0], [9, -5], [9, 6]], color: ICON_GOLD, outline: 0xe6904e },
    { shape: 'rect', x: -9, y: 3, w: 18, h: 3, color: 0xe6904e },
    { shape: 'circle', x: 0, y: 0, r: 1.5, color: 0xb33831 },
  ],
  // Tension (how troubled the times are): two crossed swords.
  tension: [
    { shape: 'line', x1: -5, y1: 5, x2: 8, y2: -8, color: 0xc7dcd0, width: 3 },
    { shape: 'line', x1: 5, y1: 5, x2: -8, y2: -8, color: 0xc7dcd0, width: 3 },
    { shape: 'line', x1: -8, y1: 2, x2: -2, y2: 8, color: ICON_GOLD, width: 2 },
    { shape: 'line', x1: 8, y1: 2, x2: 2, y2: 8, color: ICON_GOLD, width: 2 },
    { shape: 'line', x1: -5, y1: 5, x2: -9, y2: 9, color: ICON_WOOD, width: 3 },
    { shape: 'line', x1: 5, y1: 5, x2: 9, y2: 9, color: ICON_WOOD, width: 3 },
  ],
  get food() { return ITEMS.bread.icon; },   // (it differs by place, see data/local-names.js)

  // ----- bottom bar -----
  // Villagers: two people.
  villagers: [
    { shape: 'poly', points: [[-1, 9], [0, 1], [8, 1], [9, 9]], color: 0x9e4539, outline: ICON_INK },
    { shape: 'circle', x: 4, y: -4, r: 3.5, color: 0xfdcbb0, outline: ICON_INK },
    { shape: 'poly', points: [[-9, 9], [-7, 2], [1, 2], [3, 9]], color: 0x905ea9, outline: ICON_INK },
    { shape: 'circle', x: -3, y: -3, r: 3.5, color: 0xfdcbb0, outline: ICON_INK },
  ],
  // Build: a hammer.
  build: [
    { shape: 'rect', x: -1.5, y: -3, w: 3, h: 12, color: ICON_WOOD, outline: ICON_DARK_WOOD },
    { shape: 'rect', x: -8, y: -8, w: 16, h: 6, color: 0x9babb2, outline: ICON_INK },
  ],
  // Actions: an axe.
  gather: [
    { shape: 'rect', x: -2, y: -8, w: 3, h: 17, color: ICON_WOOD, outline: ICON_DARK_WOOD },
    { shape: 'poly', points: [[1, -7], [9, -10], [9, 1], [1, -2]], color: 0xc7dcd0, outline: ICON_INK },
  ],
  // Areas and Zones: a plot of ground marked out with pegs and a dashed line.
  areas: [
    { shape: 'rect', x: -8, y: -8, w: 16, h: 16, color: 0x5ac54f },
    ...[-4, 2].flatMap((a) => [
      { shape: 'line', x1: a, y1: -8, x2: a + 3, y2: -8, color: ICON_GOLD, width: 2 },
      { shape: 'line', x1: a, y1: 8, x2: a + 3, y2: 8, color: ICON_GOLD, width: 2 },
      { shape: 'line', x1: -8, y1: a, x2: -8, y2: a + 3, color: ICON_GOLD, width: 2 },
      { shape: 'line', x1: 8, y1: a, x2: 8, y2: a + 3, color: ICON_GOLD, width: 2 },
    ]),
    ...[[-8, -8], [8, -8], [-8, 8], [8, 8]].map(([x, y]) =>
      ({ shape: 'rect', x: x - 2, y: y - 2, w: 4, h: 4, color: ICON_WOOD, outline: ICON_DARK_WOOD })),
  ],
  // Production: a crate.
  zone: [
    { shape: 'rect', x: -8, y: -7, w: 16, h: 15, color: ICON_WOOD, outline: ICON_DARK_WOOD },
    { shape: 'line', x1: -8, y1: -7, x2: 8, y2: 8, color: ICON_DARK_WOOD },
    { shape: 'line', x1: 8, y1: -7, x2: -8, y2: 8, color: ICON_DARK_WOOD },
    { shape: 'rect', x: -8, y: -7, w: 16, h: 3, color: 0xe6904e, outline: ICON_DARK_WOOD },
  ],
  // Farm: a sheaf of wheat.
  farm: ITEMS.wheat.icon,
  // Research: an open book.
  research: [
    { shape: 'poly', points: [[-9, -6], [0, -4], [0, 8], [-9, 6]], color: ICON_WHITE, outline: ICON_INK },
    { shape: 'poly', points: [[0, -4], [9, -6], [9, 6], [0, 8]], color: ICON_WHITE, outline: ICON_INK },
    { shape: 'line', x1: -7, y1: -2, x2: -2, y2: -1, color: 0x9babb2 },
    { shape: 'line', x1: -7, y1: 1, x2: -2, y2: 2, color: 0x9babb2 },
    { shape: 'line', x1: 2, y1: -1, x2: 7, y2: -2, color: 0x9babb2 },
    { shape: 'line', x1: 2, y1: 2, x2: 7, y2: 1, color: 0x9babb2 },
  ],
  // Chronicle: a scroll.
  chronicle: [
    { shape: 'rect', x: -6, y: -7, w: 12, h: 14, color: 0xfdcbb0, outline: ICON_DARK_WOOD },
    { shape: 'line', x1: -4, y1: -3, x2: 4, y2: -3, color: 0x9e4539 },
    { shape: 'line', x1: -4, y1: 0, x2: 4, y2: 0, color: 0x9e4539 },
    { shape: 'line', x1: -4, y1: 3, x2: 2, y2: 3, color: 0x9e4539 },
    { shape: 'rect', x: -8, y: -9, w: 16, h: 3, color: ICON_WOOD, outline: ICON_DARK_WOOD },
    { shape: 'rect', x: -8, y: 6, w: 16, h: 3, color: ICON_WOOD, outline: ICON_DARK_WOOD },
  ],
  // Politics: a banner on a pole.
  politics: [
    { shape: 'rect', x: -8, y: -9, w: 2, h: 18, color: ICON_WOOD, outline: ICON_DARK_WOOD },
    { shape: 'poly', points: [[-6, -8], [8, -8], [5, -4], [8, 0], [-6, 0]], color: 0xb33831, outline: 0x6e2727 },
  ],
};
