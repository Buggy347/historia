// tools/screenshots.js - part of Historia (see DESIGN.md).
//  Takes pictures of the game's screens with headless Chrome (or Edge), at
//  every UI size, so the UI can be checked without clicking through it.
//  Needs Node 18 or newer, and nothing to install.
//
//  Run it:
//    double-click screenshots.bat, or type: node tools/screenshots.js
//  Options:
//    node tools/screenshots.js build dev:Time     only these shots (names from SHOTS)
//    node tools/screenshots.js --size small       one size (normal, small, smaller or all)
//    node tools/screenshots.js --out somewhere    another folder (default: screenshots)
//  The pictures go to screenshots/<size>/<name>.png. If Chrome isn't found,
//  set CHROME to its path (set CHROME=C:\...\chrome.exe).
//
//  How it works: the game reads ?shot=NAME&size=... from its address and
//  opens that screen by itself (see js/shots.js); Chrome waits a few seconds
//  of game time and saves what's on screen.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

// Every shot (see runShot in js/shots.js for what the names mean).
// Extra address options go after a '?': 'villagers?villagers=12'.
const SHOTS = [
  'start', 'start:settings',
  'colony',
  'villagers', 'villagers?villagers=12', 'villagers:work', 'villagers:work?villagers=12',
  'build', 'build:structure', 'build:production', 'gather', 'gather:plants',
  'zone', 'zone:field', 'production', 'production:stock', 'production:flow', 'production:livestock',
  'research', 'research:prehistory', 'research:classical', 'research:medieval',
  'research:earlyModern', 'research:modern',
  'chronicle', 'chronicle:people', 'politics', 'politics:policies',
  'info', 'info:home', 'info:knows',
  'menu', 'menu:load', 'menu:save', 'menu:controls', 'menu:settings', 'menu:quit',
  'banner',
  'dev:Time', 'dev:Events', 'dev:Timeline', 'dev:Effects', 'dev:Village',
  'dev:Stock', 'dev:World', 'dev:Research', 'dev:Politics',
];

// The UI sizes (keep in step with UI_SIZES in js/options.js).
const SIZES = {
  normal: [800, 576],
  small: [1000, 720],
  smaller: [1200, 864],
};

const WAIT_MS = 8000;      // game time before the picture is taken (less: a busy PC may miss the screen)
const PARALLEL = 4;        // browsers at once
const TIMEOUT_MS = 60000;  // give up on one picture after this

const root = path.join(__dirname, '..');

// Read the arguments: shot names, --size, --out.
function readArgs() {
  const args = process.argv.slice(2);
  const wanted = [];
  let size = 'all';
  let out = path.join(root, 'screenshots');
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--size') {
      size = args[++i];
    } else if (args[i] === '--out') {
      out = path.resolve(args[++i]);
    } else {
      wanted.push(args[i]);
    }
  }
  const sizes = size === 'all' ? Object.keys(SIZES) : [size];
  for (const s of sizes) {
    if (!SIZES[s]) {
      throw new Error('Unknown size "' + s + '" (normal, small, smaller or all)');
    }
  }
  return { shots: wanted.length ? wanted : SHOTS, sizes, out };
}

// Find Chrome or Edge: CHROME first, then the usual places.
function findBrowser() {
  const local = process.env.LOCALAPPDATA || '';
  const places = [
    process.env.CHROME,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(local, 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  const found = places.find((p) => p && fs.existsSync(p));
  if (!found) {
    throw new Error('Chrome or Edge not found. Set CHROME to its path.');
  }
  return found;
}

// A shot's file name: 'dev:Time' -> 'dev_Time', 'villagers?villagers=12' -> 'villagers-villagers-12'.
function fileName(shot) {
  return shot.replace(/:/g, '_').replace(/[?&=]/g, '-') + '.png';
}

// The game's address for one shot at one size.
function shotUrl(shot, size) {
  const at = shot.indexOf('?');
  const name = at < 0 ? shot : shot.slice(0, at);
  const extra = at < 0 ? '' : '&' + shot.slice(at + 1);
  const page = 'file:///' + path.join(root, 'index.html').replace(/\\/g, '/');
  return page + '?shot=' + encodeURIComponent(name) + '&size=' + size + '&seed=1' + extra;
}

// Take one picture. Resolves with an error text, or null when it worked.
function takeShot(browser, shot, size, out, worker) {
  const [width, height] = SIZES[size];
  const file = path.join(out, size, fileName(shot));
  // Each browser at once needs its own profile folder.
  const profile = path.join(os.tmpdir(), 'historia-shots-' + worker);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file)) {
    fs.unlinkSync(file);
  }
  const args = [
    '--headless=new',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--mute-audio',
    '--force-device-scale-factor=1',
    '--window-size=' + width + ',' + height,
    '--user-data-dir=' + profile,
    '--virtual-time-budget=' + WAIT_MS,
    '--screenshot=' + file,
    shotUrl(shot, size),
  ];
  return new Promise((resolve) => {
    const child = spawn(browser, args, { stdio: 'ignore' });
    const timer = setTimeout(() => child.kill(), TIMEOUT_MS);
    child.on('error', (e) => {
      clearTimeout(timer);
      resolve(e.message);
    });
    child.on('exit', () => {
      clearTimeout(timer);
      resolve(fs.existsSync(file) ? null : 'no picture made');
    });
  });
}

async function main() {
  const { shots, sizes, out } = readArgs();
  const browser = findBrowser();
  const jobs = [];
  for (const size of sizes) {
    for (const shot of shots) {
      jobs.push({ shot, size });
    }
  }
  console.log('Taking ' + jobs.length + ' pictures with ' + path.basename(browser) + ' into ' + out);
  const failed = [];
  let next = 0;
  let done = 0;
  const work = async (worker) => {
    while (next < jobs.length) {
      const job = jobs[next++];
      const error = await takeShot(browser, job.shot, job.size, out, worker);
      done++;
      console.log('[' + done + '/' + jobs.length + '] ' + job.size + '/' + fileName(job.shot) + (error ? '  FAILED: ' + error : ''));
      if (error) {
        failed.push(job.size + '/' + job.shot);
      }
    }
  };
  const workers = [];
  for (let i = 0; i < Math.min(PARALLEL, jobs.length); i++) {
    workers.push(work(i));
  }
  await Promise.all(workers);
  console.log(failed.length ? 'Failed: ' + failed.join(', ') : 'All done.');
  process.exitCode = failed.length ? 1 : 0;
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
