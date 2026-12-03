import './style.css';
import { SnowGlobe } from './globe';
import type { Weather } from './globe';
import { icon } from './icons';
import { printPaper } from './paper';
import { savePostcard } from './postcard';
import globeUrl from './assets/kudowa-globe.webp';
import { stampNames, type Stamp, type Forecast } from './park';
import plowUrl from './assets/goose-plow.webp';
import workerUrl from './assets/caretaker.webp';

function byId<T extends HTMLElement>(id: string) {
  const el = document.getElementById(id);
  if (!el) throw new Error('Missing element ' + id);
  return el as T;
}

const canvas = byId<HTMLCanvasElement>('globe');
const quote = byId('quote');
const count = byId('count');
const soundButton = byId<HTMLButtonElement>('sound');
const shakeButton = byId<HTMLButtonElement>('shake');
const gooseButton = byId<HTMLButtonElement>('goose');
const bookCount = byId('book-count');
const stamps = new Set<Stamp>();
const storageKey = 'snowpost.kudowa.incidents.v1';
try {
  const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  if (Array.isArray(stored))
    for (const key of Object.keys(stampNames) as Stamp[]) if (stored.includes(key)) stamps.add(key);
} catch {
  /* The incident book also works in memory. */
}
function updateBook() {
  for (const row of document.querySelectorAll<HTMLElement>('[data-stamp]')) {
    row.classList.toggle('earned', stamps.has(row.dataset.stamp as Stamp));
    row
      .querySelector('b')!
      .setAttribute(
        'aria-label',
        row.textContent!.trim() + (row.classList.contains('earned') ? ' — earned' : ' — unearned'),
      );
  }
  bookCount.textContent = stamps.size + ' / 3 stamps';
}
updateBook();
const saveButton = byId<HTMLButtonElement>('save');
const notice = byId('notice');
const say = (text: string) => {
  quote.textContent = '“' + text + '”';
};
let shakes = 0;
let audio: AudioContext | undefined;
let soundOn = false;

document.querySelectorAll<HTMLElement>('[data-icon]').forEach((el) => {
  el.innerHTML = icon(el.dataset.icon!);
});
printPaper(document.querySelector<HTMLCanvasElement>('.paper-art')!);

function chime(strong: boolean) {
  if (!audio || audio.state !== 'running' || !soundOn) return;
  const now = audio.currentTime;
  const tones = strong ? [784, 1175, 1568] : [1175, 1568];
  tones.forEach((frequency, i) => {
    const bell = audio!.createOscillator(),
      volume = audio!.createGain(),
      start = now + i * 0.055;
    bell.type = 'sine';
    bell.frequency.value = frequency;
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.036, start + 0.008);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
    bell.connect(volume).connect(audio!.destination);
    bell.start(start);
    bell.stop(start + 0.6);
    bell.onended = () => {
      bell.disconnect();
      volume.disconnect();
    };
  });
}
soundButton.addEventListener('click', async () => {
  if (!soundOn) {
    try {
      audio ??= new AudioContext();
      await audio.resume();
    } catch {
      notice.textContent = 'Sound is unavailable in this browser.';
      return;
    }
  }
  soundOn = !soundOn;
  soundButton.setAttribute('aria-pressed', String(soundOn));
  soundButton.setAttribute('aria-label', soundOn ? 'Disable sound' : 'Enable sound');
  soundButton.innerHTML =
    '<i>' +
    icon(soundOn ? 'volume' : 'muted') +
    '</i><span>Sound ' +
    (soundOn ? 'on' : 'off') +
    '</span>';
  if (soundOn) chime(false);
});

let toastTimer = 0;
function toast(text: string) {
  notice.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (notice.textContent = ''), 3600);
}
function award(stamp: Stamp) {
  if (stamps.has(stamp)) return false;
  stamps.add(stamp);
  updateBook();
  try {
    localStorage.setItem(storageKey, JSON.stringify([...stamps]));
  } catch {
    /* private storage */
  }
  toast('Stamped: ' + stampNames[stamp] + ' · ' + stamps.size + '/3');
  return true;
}

function honk() {
  if (!soundOn || !audio || audio.state !== 'running') return;
  const now = audio.currentTime;
  const horn = audio.createOscillator(),
    filter = audio.createBiquadFilter(),
    level = audio.createGain();
  horn.type = 'sawtooth';
  horn.frequency.setValueAtTime(340, now);
  horn.frequency.exponentialRampToValueAtTime(210, now + 0.2);
  filter.type = 'bandpass';
  filter.frequency.value = 920;
  filter.Q.value = 1.3;
  level.gain.setValueAtTime(0.001, now);
  level.gain.exponentialRampToValueAtTime(0.12, now + 0.025);
  level.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
  horn.connect(filter).connect(level).connect(audio.destination);
  horn.start(now);
  horn.stop(now + 0.26);
  horn.onended = () => {
    horn.disconnect();
    filter.disconnect();
    level.disconnect();
  };
}
async function loadImage(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}
async function start() {
  shakeButton.disabled = saveButton.disabled = gooseButton.disabled = true;
  const [globe, worker, plow] = await Promise.all([
    loadImage(globeUrl),
    loadImage(workerUrl),
    loadImage(plowUrl),
  ]);
  const portrait = byId<HTMLCanvasElement>('portrait');
  const portraitCtx = portrait.getContext('2d')!;
  const faceSize = worker.naturalWidth * 0.78;
  portraitCtx.drawImage(worker, worker.naturalWidth * 0.02, 0, faceSize, faceSize, 0, 4, 140, 140);
  const plowThumb = new Image();
  plowThumb.src = plowUrl;
  plowThumb.alt = '';
  plowThumb.className = 'plow-thumb';
  gooseButton.querySelector('i')!.replaceWith(plowThumb);
  const scene = new SnowGlobe(canvas, globe, worker, say, plow, award, (busy) => {
    gooseButton.querySelector('span')!.textContent = busy ? 'Honk!' : 'Call the goose';
    gooseButton.setAttribute('aria-label', busy ? 'Honk the horn' : 'Call the goose');
  });
  const forecasts = document.querySelectorAll<HTMLInputElement>('input[name="forecast"]');
  for (const option of forecasts) {
    option.addEventListener('change', () => {
      if (option.checked) scene.park.setForecast(option.value as Forecast);
    });
    if (option.checked) scene.park.setForecast(option.value as Forecast);
  }
  gooseButton.addEventListener('click', () => {
    scene.park.dispatch();
    honk();
  });
  canvas.addEventListener('focus', () => {
    if (canvas.matches(':focus-visible')) scene.keyboardAim(0);
  });
  canvas.addEventListener('blur', () => scene.hideAim());
  canvas.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      scene.keyboardAim(event.key === 'ArrowLeft' ? -24 : 24);
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) {
        scene.dropAtAim();
        chime(false);
      }
    }
  });
  function shake(weather: Weather, direction = 1) {
    scene.shake(weather, direction);
    count.textContent = String(++shakes).padStart(2, '0');
    chime(weather === 'storm');
  }
  shakeButton.addEventListener('click', () => shake('storm', shakes % 2 === 0 ? 1 : -1));
  let drag:
    | {
        id: number;
        x: number;
        y: number;
        startX: number;
        distance: number;
        start: number;
        direction: number;
      }
    | undefined;
  canvas.addEventListener('pointerdown', (event) => {
    if (drag || event.button !== 0) return;
    scene.hideAim();
    canvas.setPointerCapture(event.pointerId);
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      distance: 0,
      start: performance.now(),
      direction: 1,
    };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x,
      dy = event.clientY - drag.y;
    drag.distance += Math.hypot(dx, dy);
    if (Math.abs(dx) > 1) drag.direction = Math.sign(dx);
    drag.x = event.clientX;
    drag.y = event.clientY;
    scene.setTilt(event.clientX - drag.startX);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const { distance, start, direction } = drag;
    const duration = Math.max(1, performance.now() - start);
    const strong = distance > canvas.clientWidth * 0.45 || (distance > 35 && distance / duration > 0.65);
    if (distance < 7) {
      const hit = scene.dropAt(event.clientX, event.clientY);
      if (hit === 'goose') honk();
      else if (hit === 'drop') chime(false);
    } else shake(strong ? 'storm' : 'dusting', direction);
    drag = undefined;
    scene.setTilt(0);
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = undefined;
    scene.setTilt(0);
  });
  saveButton.addEventListener('click', async () => {
    saveButton.disabled = true;
    try {
      await document.fonts.ready;
      await savePostcard(
        canvas,
        quote.textContent ?? '',
        shakes,
        scene.park.forecast,
        [...stamps].map((key) => stampNames[key]),
      );
      toast('Postcard ready to keep.');
    } catch {
      toast('Couldn’t save the postcard. Please try again.');
    } finally {
      saveButton.disabled = false;
    }
  });
  shakeButton.disabled = saveButton.disabled = gooseButton.disabled = false;
}
void start().catch(() => {
  notice.textContent = 'The globe couldn’t load. Refresh to try again.';
});
