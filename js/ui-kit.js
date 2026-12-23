// ui-kit.js - part of Historia (see DESIGN.md for how the files fit together).
//  The UI kit: one theme (fonts, text sizes, colours, paddings) and small
//  makers every screen uses (texts, buttons, tabs, a close X, windows, a
//  row that wraps), so the look is changed in one place. Loaded after
//  settings.js and before settings-menu.js, so the start screen and the
//  Settings page can use it too.
//  Colours that carry a meaning (good, bad, danger...) stay in COLORS
//  (options.js), because the colourblind palette changes them.

const THEME = {
  // Fonts by role: body (panels, buttons), title (titles, names typed in) and
  // map (labels on the map). The fonts themselves are bundled in fonts.js;
  // the ones after the first are used if a font couldn't be loaded.
  fonts: {
    body: "'Alegreya Sans', Arial, sans-serif",
    title: 'Alegreya, Georgia, serif',
    map: "'Alegreya Sans', Arial, sans-serif",
  },
  // Text sizes, in view pixels (few on purpose: a new text picks one of these).
  size: { small: 12, body: 14, heading: 16, section: 18, title: 24, logo: 56 },
  lineSpacing: 3,   // extra room between the lines of a text, in pixels
  // Colours: '#...' for text, numbers (0x...) for shapes.
  color: {
    panel: 0x2e222f,       // panel and window backgrounds
    edge: 0x7f708a,        // panel edges
    windowEdge: 0xf9c22b,  // window edges (banner, menu)
    text: '#ffffff',
    soft: '#c7dcd0',       // ordinary text in panels
    dim: '#9babb2',        // notes, column headings
    faint: '#7f708a',      // greyed-out text (a suggestion, an empty slot)
    title: '#f9c22b',      // titles
    drafted: '#b33831',
    winter: '#8fd3ff',
    dev: '#f79617',        // the dev tools' orange
  },
  panelAlpha: 1,           // how solid panels are (1: nothing under them shows through)
  // Button looks (see paintButton): background and text colour.
  paint: {
    normal: { bg: '#625565', text: '#ffffff' },
    picked: { bg: '#f9c22b', text: '#2e222f' },   // the one chosen, the open panel
    locked: { bg: '#3e3546', text: '#7f708a' },   // can't be used now
    danger: { bg: '#b33831', text: '#ffffff' },   // drafted
    go:     { bg: '#1ebc73', text: '#2e222f' },   // the first answer of a banner
    pale:   { bg: '#9babb2', text: '#2e222f' },   // the other answers
    // Tabs (see uiTabs): dark when not picked; the picked one has no fill
    // (it merges into the panel), coloured text and a line under it.
    tab:    { bg: '#3e3546', text: '#c7dcd0' },
    tabOn:  { bg: null, text: '#f9c22b' },
    devTab: { bg: null, text: '#f79617' },        // the dev tools' open tab
  },
  // Button sizes (see uiButton): text size, padding, bold.
  button: {
    small:  { size: 'small', pad: { x: 6, y: 2 }, bold: false },
    tab:    { size: 'small', pad: { x: 7, y: 3 }, bold: true },    // small tabs and filters
    normal: { size: 'body', pad: { x: 10, y: 4 }, bold: true },
    big:    { size: 'body', pad: { x: 10, y: 6 }, bold: true },
    large:  { size: 'heading', pad: { x: 14, y: 7 }, bold: true },   // banner answers, menu buttons
  },
  gap: 4,          // between buttons in a row
  closeRoom: 30,   // room the close X takes at a panel's top right
  // Which layer things are drawn on (higher = on top).
  depth: { list: 0, panel: 10, dev: 20, info: 50, banner: 100, hint: 900, alert: 900, menu: 1000, note: 1001, tooltip: 2000 },
};

// Kinds of text: a size (a key of THEME.size), a colour (a key of
// THEME.color), bold or not, and the font's role (a key of THEME.fonts;
// body when not given).
THEME.text = {
  tiny:       { size: 'small', color: 'dim' },
  small:      { size: 'small', color: 'soft' },
  body:       { size: 'body', color: 'text' },
  big:        { size: 'body', color: 'text' },
  heading:    { size: 'heading', color: 'text', bold: true },
  large:      { size: 'heading', color: 'text' },
  section:    { size: 'section', color: 'text', bold: true },   // the start screen's "Place", "Era"...
  panelTitle: { size: 'body', color: 'title', bold: true },
  title:      { size: 'title', color: 'title', bold: true, font: 'title' },
};

// A text style of one kind (see THEME.text), with "extra" on top
// (for example { color: COLORS.good, wordWrap: { width: 200 } }).
function uiStyle(kind, extra) {
  const k = THEME.text[kind] || THEME.text.body;
  const style = {
    fontFamily: THEME.fonts[k.font || 'body'],
    fontSize: THEME.size[k.size] + 'px',
    color: THEME.color[k.color],
    lineSpacing: THEME.lineSpacing,
    resolution: TEXT_RESOLUTION,   // drawn at the screen's real size: sharp (see settings.js)
  };
  if (k.bold) {
    style.fontStyle = 'bold';
  }
  return Object.assign(style, extra);
}

// A text style for labels on the map (plan numbers, stack counts, damage
// numbers...): the map font, bold, with a dark outline so it reads on any
// ground. size is a key of THEME.size. Drawn fine enough to stay sharp
// fully zoomed in (MAX_ZOOM).
function mapStyle(size, extra) {
  return Object.assign({
    fontFamily: THEME.fonts.map,
    fontSize: THEME.size[size] + 'px',
    fontStyle: 'bold',
    color: THEME.color.text,
    stroke: '#2e222f',
    strokeThickness: 3,
    resolution: SCREEN_ZOOM * MAX_ZOOM,
  }, extra);
}

// The canvas is SCREEN_ZOOM times the view size (settings.js). A scene that
// lays things out in view pixels (the start screen, the UI on top of the
// map) zooms its camera to match, so it fills the canvas.
function useViewCamera(scene) {
  scene.cameras.main.setZoom(SCREEN_ZOOM).centerOn(VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
}

// Where the mouse is, in view pixels (pointer.x and pointer.y are canvas
// pixels, SCREEN_ZOOM times bigger). Use it to check the mouse against the
// UI's areas; the map's camera takes canvas pixels (getWorldPoint).
function viewPoint(pointer) {
  return { x: pointer.x / SCREEN_ZOOM, y: pointer.y / SCREEN_ZOOM };
}

// A text of one kind at (x, y), shown in title case (sentences stay as they
// are: see title-case.js). extra: more style, and plain: true for a text that
// must stay as written (a story, a name someone typed, a message over
// several lines).
function uiText(scene, x, y, text, kind, extra) {
  const { plain, ...style } = extra || {};
  const label = scene.add.text(x, y, text, uiStyle(kind, style));
  return plain ? label : titled(label);
}

// A button: a text with a background that calls onClick when clicked.
// opts: size (a key of THEME.button), width (a fixed width, text centred),
// align, pad and bold (instead of the size's), paint (see paintButton),
// origin ([x, y]), plain (true: not in title case, see uiText). It keeps the hand cursor: clickSounds (sound.js) plays
// the click for things with one.
function uiButton(scene, x, y, label, onClick, opts = {}) {
  const preset = THEME.button[opts.size || 'normal'];
  const bold = opts.bold !== undefined ? opts.bold : preset.bold;
  const style = uiStyle(preset.size, { fontStyle: bold ? 'bold' : 'normal', padding: opts.pad || preset.pad });
  if (opts.textSize) {
    style.fontSize = THEME.size[opts.textSize] + 'px';
  }
  if (opts.width) {
    style.fixedWidth = opts.width;
    style.align = opts.align || 'center';
  } else if (opts.align) {
    style.align = opts.align;
  }
  const button = scene.add.text(x, y, label, style);
  if (!opts.plain) {
    titled(button);   // (before it's made clickable: that takes its size)
  }
  button.setInteractive({ useHandCursor: true });
  if (opts.origin) {
    button.setOrigin(opts.origin[0], opts.origin[1]);
  }
  if (onClick) {
    button.on('pointerdown', onClick);
  }
  return paintButton(button, opts.paint || 'normal');
}

// A picture from UI_ICONS (data/icons.js; a key, or a list of shapes) with
// its middle at (x, y): a Graphics, so it can be moved and hidden.
function uiIcon(scene, x, y, icon) {
  const g = scene.add.graphics({ x: x, y: y });
  drawShapes(g, typeof icon === 'string' ? UI_ICONS[icon] : icon, 0, 0);
  return g;
}

// A square button with a picture (see uiIcon) instead of a word: give it a
// tooltip with its name (addTooltip). opts: width, height, origin, paint.
// Painted like any button (paintButton); button.icon is the picture, kept
// in the button's middle by button.placeIcon() (call it after moving it).
function uiIconButton(scene, x, y, icon, onClick, opts = {}) {
  const width = opts.width || 32;
  const height = opts.height || 26;
  const button = scene.add.text(x, y, ' ', uiStyle('body', { fixedWidth: width, fixedHeight: height }))
    .setInteractive({ useHandCursor: true });
  if (opts.origin) {
    button.setOrigin(opts.origin[0], opts.origin[1]);
  }
  if (onClick) {
    button.on('pointerdown', onClick);
  }
  paintButton(button, opts.paint || 'normal');
  button.icon = uiIcon(scene, 0, 0, icon);
  button.placeIcon = () => {
    const c = button.getCenter();
    button.icon.setPosition(Math.round(c.x), Math.round(c.y));
    return button;
  };
  return button.placeIcon();
}

// A small blue dot with its middle at (x, y), for the corner of a button or
// tab: "something to do here". Hidden until setVisible(true).
function uiBadge(scene, x, y) {
  return scene.add.circle(x, y, 4, 0x4d9be6).setStrokeStyle(1.5, 0x2e222f).setVisible(false);
}

// Colour a button for its state: 'normal', 'picked', 'locked', 'danger',
// 'go', 'pale', 'tab', 'tabOn' or 'devTab' (see THEME.paint). Only redraws when the state changes, so
// it can be called every frame.
function paintButton(button, state) {
  if (button.paintState === state) {
    return button;
  }
  const p = THEME.paint[state] || THEME.paint.normal;
  button.paintState = state;
  return button.setBackgroundColor(p.bg).setColor(p.text);
}

// Put things (texts, buttons: origin at their top left) in rows from (x, y),
// left to right, starting a new row when the next one would pass "width".
// center: each row is centred in the width (then give a real width).
// Returns the height they take.
function layoutFlow(items, { x = 0, y = 0, width = Infinity, gap = THEME.gap, rowGap = THEME.gap, center = false } = {}) {
  let left = x;
  let top = y;
  let rowHeight = 0;
  let row = [];
  const centerRow = () => {
    if (center && row.length > 0) {
      const last = row[row.length - 1];
      const shift = (x + width - (last.x + last.width)) / 2;
      row.forEach((item) => item.setX(Math.round(item.x + shift)));
    }
    row = [];
  };
  for (const item of items) {
    if (left > x && left + item.width > x + width) {
      centerRow();
      left = x;
      top += rowHeight + rowGap;
      rowHeight = 0;
    }
    item.setPosition(left, top);
    row.push(item);
    left += item.width + gap;
    rowHeight = Math.max(rowHeight, item.height);
  }
  centerRow();
  return items.length > 0 ? top + rowHeight - y : 0;
}

// The line under the picked tab: a thin bar in "color", hidden until
// placeTabLine puts it under a button (added to "container", if given).
function uiTabLine(scene, container, color) {
  const line = scene.add.rectangle(0, 0, 1, 2, colorNumber(color))
    .setOrigin(0, 0).setVisible(false);
  if (container) {
    container.add(line);
  }
  return line;
}

// Put the tab line under this button (origin at its top left), or hide it
// (no button, or a hidden one).
function placeTabLine(line, button) {
  const shown = !!button && button.visible;
  line.setVisible(shown);
  if (shown) {
    line.setPosition(button.x, button.y + button.height - 2).setSize(button.width, 2);
  }
}

// A row of tabs: one button per label (added to "container", if given).
// Clicking one picks it (no fill, yellow text, a yellow line under it: so
// tabs never look like the yellow choices under them) and calls
// onPick(index, label). opts (optional): width (the row wraps past it),
// picked (the picked tab's look, see paintButton; 'tabOn' if not given, the
// line takes its text colour), and the buttons' look (size, textSize, bold,
// pad: see uiButton).
// Returns { buttons, select(index), picked, height }.
function uiTabs(scene, container, x, y, labels, onPick, opts = {}) {
  const tabs = { buttons: [], picked: -1, height: 0 };
  const pickedPaint = opts.picked || 'tabOn';
  const line = uiTabLine(scene, null, THEME.paint[pickedPaint].text);
  tabs.select = (index) => {
    tabs.picked = index;
    tabs.buttons.forEach((b, i) => paintButton(b, i === index ? pickedPaint : 'tab'));
    placeTabLine(line, tabs.buttons[index]);
  };
  const look = Object.assign({}, opts);
  delete look.width;
  delete look.picked;
  tabs.buttons = labels.map((label, i) => uiButton(scene, 0, 0, label, () => {
    tabs.select(i);
    if (onPick) {
      onPick(i, label);
    }
  }, look));
  tabs.buttons.forEach((b) => paintButton(b, 'tab'));
  tabs.height = layoutFlow(tabs.buttons, { x, y, gap: 6, width: opts.width || Infinity });
  if (container) {
    container.add([...tabs.buttons, line]);
  }
  return tabs;
}

// The close X at a panel's or window's top right: (x, y) is its top right
// corner.
function uiCloseButton(scene, x, y, onClose) {
  return uiButton(scene, x, y, '✕', onClose, { size: 'small', textSize: 'body', bold: true, pad: { x: 6, y: 2 }, origin: [1, 0] });
}

// A window: a box (clicks on it don't reach the map), a title, and a close X
// if onClose is given. opts: x, y, width, height, title, titleAlign ('center':
// a big title in the middle; 'left': a panel title), alpha, edge (a colour),
// edgeWidth, depth. Returns { container, box, title, close, width, height,
// resize(width, height) }.
function uiWindow(scene, opts) {
  const o = Object.assign({ x: 0, y: 0, titleAlign: 'center', alpha: 0.95, edge: THEME.color.windowEdge, edgeWidth: 2 }, opts);
  const container = scene.add.container(o.x, o.y);
  if (o.depth !== undefined) {
    container.setDepth(o.depth);
  }
  const box = scene.add.rectangle(0, 0, o.width, o.height, THEME.color.panel, o.alpha)
    .setOrigin(0, 0)
    .setStrokeStyle(o.edgeWidth, o.edge)
    .setInteractive();
  container.add(box);
  const win = { container: container, box: box, title: null, close: null, width: o.width, height: o.height };
  const centred = o.titleAlign === 'center';
  if (o.title !== undefined) {
    win.title = centred
      ? uiText(scene, o.width / 2, 20, o.title, 'title').setOrigin(0.5, 0)
      : uiText(scene, 10, 6, o.title, 'panelTitle');
    container.add(win.title);
  }
  if (o.onClose) {
    win.close = uiCloseButton(scene, o.width - 5, 5, o.onClose);
    container.add(win.close);
  }
  win.resize = (width, height) => {
    win.width = width;
    win.height = height;
    box.setSize(width, height);
    box.input.hitArea.setSize(width, height);   // where it catches clicks
    if (win.title && centred) {
      win.title.setX(width / 2);
    }
    if (win.close) {
      win.close.setX(width - 5);
    }
  };
  return win;
}

// A '#rrggbb' colour as a number, for shapes (0xrrggbb).
function colorNumber(text) {
  return parseInt(text.slice(1, 7), 16);
}

// A window in the middle of the screen over a dark layer that catches every
// click (the pause menu, Settings and Load on the start screen). Like
// uiWindow, plus: layer (the container holding both: show, hide or destroy
// it) and fit(height, width): make the window that tall (and wide, if given;
// at most the screen) and put it back in the middle.
function uiModal(scene, opts) {
  const o = Object.assign({ height: 100, depth: THEME.depth.menu, shade: 0.55, alpha: 0.97 }, opts);
  const layer = scene.add.container(0, 0).setDepth(o.depth);
  layer.add(scene.add.rectangle(0, 0, VIEW_WIDTH, VIEW_HEIGHT, THEME.color.panel, o.shade)
    .setOrigin(0, 0)
    .setInteractive());
  const win = uiWindow(scene, { width: o.width, height: o.height, title: o.title, alpha: o.alpha });
  layer.add(win.container);
  win.layer = layer;
  win.fit = (height, width) => {
    const w = Math.min(Math.ceil(width || o.width), VIEW_WIDTH - 16);
    const h = Math.min(Math.ceil(height), VIEW_HEIGHT - 16);
    win.resize(w, h);
    win.container.setPosition(Math.round((VIEW_WIDTH - w) / 2), Math.max(8, Math.round((VIEW_HEIGHT - h) / 2)));
  };
  win.fit(o.height);
  return win;
}

// A box to type a name in (the village's name, a newborn's): the player types
// (letters, digits, spaces, ' - and .; Backspace; up to maxLength) and a caret
// blinks. While it's empty it shows a grey suggestion. Enter calls onEnter,
// Esc calls onEscape. Keys only count while it's visible (setVisible) and
// "active" (if given) returns true. opts: x (its centre), width, maxLength,
// suggestion, onEnter, onEscape, active. Returns { box, label, objects (to put
// in a container), height, value() (the typed text, or the suggestion if
// none), typed() (only what was typed), setSuggestion(text), clear(), at(y) (its top), setVisible(on) }.
function uiTextBox(scene, opts) {
  const o = Object.assign({ x: 0, width: 300, maxLength: 24, suggestion: '' }, opts);
  const height = 32;
  const box = scene.add.rectangle(o.x, 0, o.width, height, 0x313638).setStrokeStyle(2, THEME.color.windowEdge);
  const label = uiText(scene, o.x, 0, '', 'section', { fontFamily: THEME.fonts.title, fontStyle: 'normal', plain: true })
    .setOrigin(0.5);
  let typed = '';
  let suggestion = o.suggestion;
  let caretOn = true;
  let visible = true;
  const show = () => {
    if (typed.length === 0) {
      label.setText((caretOn ? '|' : ' ') + suggestion).setColor(THEME.color.faint);
    } else {
      label.setText(typed + (caretOn ? '|' : ' ')).setColor(THEME.color.text);
    }
  };
  scene.time.addEvent({ delay: 500, loop: true, callback: () => {
    caretOn = !caretOn;
    show();
  } });
  const onKey = (event) => {
    if (!visible || (o.active && !o.active())) return;
    if (event.key === 'Enter') {
      if (o.onEnter) o.onEnter();
      return;
    }
    if (event.key === 'Escape') {
      if (o.onEscape) o.onEscape();
      return;
    }
    if (event.key === 'Backspace') {
      typed = typed.slice(0, -1);
    } else if (event.key.length === 1 && /[\p{L}\p{N} '\-.]/u.test(event.key) && typed.length < o.maxLength) {
      typed += event.key;
    } else {
      return;
    }
    event.preventDefault();
    caretOn = true;
    show();
  };
  scene.input.keyboard.on('keydown', onKey);
  // (Keyboard listeners outlive a scene restart: take it off.)
  scene.events.once('shutdown', () => scene.input.keyboard.off('keydown', onKey));
  show();
  return {
    box: box, label: label, objects: [box, label], height: height,
    value: () => typed.trim() || suggestion,
    typed: () => typed.trim(),
    setSuggestion: (text) => { suggestion = text; show(); },
    clear: () => { typed = ''; caretOn = true; show(); },
    at: (y) => { box.setY(y + height / 2); label.setY(y + height / 2); },
    setVisible: (on) => { visible = on; box.setVisible(on); label.setVisible(on); },
  };
}

// Is (x, y) inside the rectangle { x, y, width, height }?
function rectContains(rect, x, y) {
  return !!rect && x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
}

// The line under a list that scrolls: "1-12 of 20   (mouse wheel to scroll)".
// first: the first row showing (from 0), shown: how many show.
function scrollLabel(first, shown, total) {
  return (first + 1) + '-' + Math.min(total, first + shown) + ' of ' + total + '   (mouse wheel to scroll)';
}

// Blocks one under the other that scroll a whole block at a time (a panel
// tab that can grow taller than the screen, like the Politics tabs).
// A block is { parts: [game objects], place(y): put its parts with their top
// at y and return the block's height, hidden: true to leave it out }.
// The blocks from number "first" on go down from "top" while they fit in
// "room" pixels; the others hide. Returns { first (kept in range), last (the
// most "first" can be), shown, count (blocks not left out), height (what they
// all take) }.
function layoutBlocks(blocks, first, top, room) {
  const live = blocks.filter((b) => !b.hidden);
  blocks.filter((b) => b.hidden).forEach((b) => b.parts.forEach((p) => p.setVisible(false)));
  const heights = live.map((b) => b.place(top));
  const height = heights.reduce((sum, h) => sum + h, 0);
  // The furthest it scrolls: until the last blocks just fill the room.
  let last = live.length;
  let used = 0;
  while (last > 0 && used + heights[last - 1] <= room) {
    used += heights[last - 1];
    last--;
  }
  last = Math.min(last, Math.max(0, live.length - 1));
  first = Math.max(0, Math.min(first, last));
  let y = top;
  let full = false;
  let shown = 0;
  live.forEach((b, i) => {
    // (The first block always shows, even if it's taller than the room.)
    const show = i >= first && !full && (y + heights[i] <= top + room || i === first);
    if (i >= first && !show) {
      full = true;
    }
    if (show) {
      b.place(y);
      y += heights[i];
      shown++;
    }
    b.parts.forEach((p) => p.setVisible(show));
  });
  return { first: first, last: last, shown: shown, count: live.length, height: height };
}

// Put "text" in a label, cut short with "…" if it's wider than maxWidth.
// (Finds the longest start that fits by halving, so long texts stay quick.)
// (Put in title case whole, then cut: cut first, a sentence would lose its period.)
function fitText(label, text, maxWidth) {
  const put = label.setPlain || ((t) => label.setText(t));
  if (label.setPlain) {
    text = titleCase(text);
  }
  put(text);
  if (label.width <= maxWidth || text.length <= 1) {
    return label;
  }
  let fits = 0;                 // the longest start known to fit
  let tooLong = text.length;    // the shortest start known not to fit
  while (tooLong - fits > 1) {
    const mid = Math.floor((fits + tooLong) / 2);
    put(text.slice(0, mid).trimEnd() + '…');
    if (label.width <= maxWidth) {
      fits = mid;
    } else {
      tooLong = mid;
    }
  }
  put(text.slice(0, Math.max(1, fits)).trimEnd() + '…');
  return label;
}

// The room panels have, from the UI size (VIEW_WIDTH, VIEW_HEIGHT):
//   x:       their left edge
//   full:    the width of a wide panel (Villagers, Research, Chronicle: they
//            go over the villager list)
//   left:    the width left of the villager list
//   tallest: the most a panel's height can be (from under the top bar to
//            just above the bottom bar)
//   tall:    a big panel's height (Research, Chronicle), clear of the cards
//            at the top left
function panelArea() {
  const x = 8;
  return {
    x: x,
    full: VIEW_WIDTH - 2 * x,
    left: VIEW_WIDTH - VILLAGER_LIST_WIDTH - 8 - x - 8,
    tallest: VIEW_HEIGHT - BOTTOM_BAR_HEIGHT - 4 - TOP_BAR_HEIGHT - 8,
    tall: VIEW_HEIGHT - BOTTOM_BAR_HEIGHT - TOP_BAR_HEIGHT - 70,
  };
}
