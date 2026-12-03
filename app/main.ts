import { TOTAL, STORE_KEY, localDate, validDate, validAge, weeksForBasis, parseBoard, fillDuration, type Basis, type Board } from './model.js';
import { pencilSignature } from './pencil.js';

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = byId<HTMLFormElement>('setup');
const birth = byId<HTMLInputElement>('birth');
const age = byId<HTMLInputElement>('age');
const count = byId('count');
const grid = byId('grid');
const footer = byId('board-footer');
const reset = byId<HTMLButtonElement>('reset');
const dialog = byId<HTMLDialogElement>('reset-dialog');
const notice = byId('notice');
const format = new Intl.NumberFormat('es-ES', { minimumIntegerDigits: 1 });
const number = (n: number) => n >= 1000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : format.format(n);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let board: Board | null = null;
let drawn = 0;
let animating = false;
let animationId = 0;
try { board = parseBoard(localStorage.getItem(STORE_KEY)); }
catch { inform('Este navegador no permite guardar el tablero.'); }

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
  } catch { inform('No se pudo guardar el cambio en este navegador.'); }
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
  const label = number(n) + (n === 1 ? ' semana' : ' semanas');
  if (count.textContent !== label) count.textContent = label;
  grid.setAttribute('aria-label', number(n) + ' de ' + number(TOTAL) + ' semanas vividas');
}
function refresh() {
  form.hidden = !!board;
  count.hidden = !board;
  footer.hidden = !board;
  birth.max = localDate();
  const shown = board ? weeksForBasis(board.basis) : 0;
  if (!animating) draw(shown);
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
function selectedMode() {
  return new FormData(form).get('mode') === 'age' ? 'age' : 'birth';
}
form.addEventListener('change', () => {
  const useAge = selectedMode() === 'age';
  byId('birth-wrap').hidden = useAge;
  byId('age-wrap').hidden = !useAge;
  birth.disabled = useAge; birth.required = !useAge;
  age.disabled = !useAge; age.required = useAge;
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const now = localDate();
  const basis: Basis = selectedMode() === 'birth'
    ? { kind: 'birth', date: birth.value } : { kind: 'age', years: age.valueAsNumber, on: now };
  if (basis.kind === 'birth' ? !validDate(basis.date) || basis.date > now : !validAge(basis.years)) return;
  const weeks = weeksForBasis(basis, now);
  board = { version: 1, basis, marked: weeks };
  persist(board);
  animateFill(weeks);
  byId('board-title').focus({ preventScroll: true });
});
reset.addEventListener('click', () => { dialog.returnValue = 'cancel'; dialog.showModal(); });
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'reset') return;
  cancelAnimationFrame(animationId);
  animating = false; board = null;
  persist(null); form.reset();
  form.dispatchEvent(new Event('change'));
  refresh(); birth.focus();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && animating) { cancelAnimationFrame(animationId); animating = false; }
  if (!document.hidden) refresh();
});
window.addEventListener('focus', refresh);
setInterval(refresh, 60_000);
refresh();
