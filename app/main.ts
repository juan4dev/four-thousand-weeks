import { TOTAL, STORE_KEY, localDate, validDate, weeksForBasis, parseBoard, fillDuration, type Board } from './model.js';
import { pencilSignature } from './pencil.js';

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = byId<HTMLFormElement>('setup');
const birth = byId<HTMLInputElement>('birth');
const summary = byId('board-summary');
const countValue = byId('count-value');
const grid = byId('grid');
const reset = byId<HTMLButtonElement>('reset');
const notice = byId('notice');
const format = new Intl.NumberFormat('en-US');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let board: Board | null = null;
let drawn = 0;
let animating = false;
let animationId = 0;
try { board = parseBoard(localStorage.getItem(STORE_KEY)); }
catch { inform('This browser does not allow the board to be saved.'); }

const cells = Array.from({ length: TOTAL }, () => {
  const cell = document.createElement('span');
  cell.setAttribute('aria-hidden', 'true');
  return cell;
});
grid.append(...cells);

function inform(message: string) {
  notice.textContent = message;
  notice.hidden = !message;
}
function persist(value: Board | null) {
  try {
    if (value) localStorage.setItem(STORE_KEY, JSON.stringify(value));
    else localStorage.removeItem(STORE_KEY);
    inform('');
  } catch { inform('Could not save your changes in this browser.'); }
}
function draw(count: number) {
  while (drawn < count) {
    const cell = cells[drawn];
    if (!cell) break;
    if (!cell.style.getPropertyValue('--pencil-strokes')) {
      const signature = pencilSignature(drawn);
      cell.style.setProperty('--pencil-strokes', signature.mask);
      cell.style.setProperty('--pencil-tilt', signature.tilt + 'deg');
    }
    cell.classList.add('filled');
    drawn++;
  }
  while (drawn > count) cells[--drawn]?.classList.remove('filled');
}
function report(n: number) {
  const label = format.format(n);
  if (countValue.textContent !== label) countValue.textContent = label;
  grid.setAttribute('aria-label', n > TOTAL
    ? label + ' weeks lived; all ' + format.format(TOTAL) + ' squares filled'
    : label + ' of ' + format.format(TOTAL) + ' weeks lived');
}
function syncBirthCaption() {
  birth.toggleAttribute('data-filled', Boolean(birth.value));
}
function refresh() {
  syncBirthCaption();
  form.hidden = !!board;
  summary.hidden = !board;
  birth.max = localDate();
  const shown = board ? weeksForBasis(board.basis) : 0;
  if (!animating) draw(Math.min(shown, TOTAL));
  report(shown);
}
function animateFill(count: number) {
  const duration = fillDuration(count);
  if (!duration || reducedMotion.matches || document.hidden) { refresh(); return; }
  animating = true;
  draw(0);
  refresh();
  let start: number | undefined;
  const step = (now: number) => {
    start ??= now;
    const completion = Math.min(1, (now - start) / duration);
    draw(Math.floor(count * completion));
    if (completion < 1) animationId = requestAnimationFrame(step);
    else { animating = false; refresh(); }
  };
  animationId = requestAnimationFrame(step);
}
birth.addEventListener('input', syncBirthCaption);
form.addEventListener('submit', event => {
  event.preventDefault();
  const now = localDate();
  const date = birth.value;
  if (!validDate(date) || date > now) return;
  const basis = { kind: 'birth', date } as const;
  const weeks = Math.min(weeksForBasis(basis, now), TOTAL);
  board = { version: 1, basis, marked: weeks };
  persist(board);
  animateFill(weeks);
  byId('board-title').focus({ preventScroll: true });
});
reset.addEventListener('click', () => {
  cancelAnimationFrame(animationId);
  animating = false; board = null;
  persist(null); form.reset();
  refresh(); birth.focus();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && animating) { cancelAnimationFrame(animationId); animating = false; }
  if (!document.hidden) refresh();
});
window.addEventListener('focus', refresh);
setInterval(refresh, 60_000);
refresh();

if ('serviceWorker' in navigator) {
  void navigator.serviceWorker.register('./sw.js').catch(() => {});
}
