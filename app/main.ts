import { TOTAL, STORE_KEY, localDate, validDate, validAge, weeksForBasis, nextBoard, parseBoard, fillDuration, type Basis, type Board } from './model.js';
import { pencilSignature } from './pencil.js';

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = byId<HTMLFormElement>('setup');
const birth = byId<HTMLInputElement>('birth');
const age = byId<HTMLInputElement>('age');
const confirm = byId<HTMLButtonElement>('confirm');
const count = byId('count');
const preview = byId('preview');
const grid = byId('grid');
const actions = byId('board-actions');
const mark = byId<HTMLButtonElement>('mark');
const undo = byId<HTMLButtonElement>('undo');
const reset = byId<HTMLButtonElement>('reset');
const dialog = byId<HTMLDialogElement>('reset-dialog');
const notice = byId('notice');
const format = new Intl.NumberFormat('es-ES', { minimumIntegerDigits: 1 });
const number = (n: number) => n >= 1000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : format.format(n);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let board: Board | null = null;
let draft: Board | null = null;
let lastMark: Board | null = null;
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
function draw(count: number, asPreview = false) {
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
  grid.classList.toggle('preview-grid', asPreview);
}
function report(n: number) {
  const state = draft ? 'preseleccionadas' : 'marcadas';
  const label = number(n) + (n === 1 ? ' semana' : ' semanas');
  if (count.textContent !== label) count.textContent = label;
  grid.setAttribute('aria-label', number(n) + ' de ' + number(TOTAL) + ' semanas ' + state);
}
function updateAction() {
  if (!board) return;
  const eligible = weeksForBasis(board.basis);
  mark.disabled = animating || board.marked >= eligible;
  undo.hidden = !lastMark || animating;
  mark.hidden = !animating && mark.disabled;
  const note = byId('mark-note');
  note.hidden = !mark.hidden;
  note.textContent = board.marked === TOTAL ? 'Tablero completo' : 'Sin semanas nuevas';
}
function refresh() {
  form.hidden = !!board || !!draft;
  preview.hidden = !draft;
  actions.hidden = !board;
  reset.hidden = !board;
  birth.max = localDate();
  const shown = draft?.marked ?? board?.marked ?? 0;
  if (!animating) draw(shown, !!draft);
  report(shown);
  updateAction();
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
  draft = { version: 1, basis, marked: weeksForBasis(basis, now) };
  const weeks = draft.marked === 1 ? ' semana' : ' semanas';
  byId('preview-detail').textContent = number(draft.marked) + weeks + (basis.kind === 'age' ? ' aprox.' : '');
  refresh();
  confirm.focus({ preventScroll: true });
});
byId('edit').addEventListener('click', () => {
  draft = null; refresh(); (selectedMode() === 'age' ? age : birth).focus();
});
confirm.addEventListener('click', () => {
  if (!draft) return;
  board = draft; draft = null;
  persist(board);
  animateFill(board.marked);
  byId('board-title').focus({ preventScroll: true });
});
mark.addEventListener('click', () => {
  if (!board || animating) return;
  const next = nextBoard(board);
  if (next === board) { refresh(); return; }
  lastMark = board;
  board = next;
  persist(board);
  refresh();
  if (mark.disabled) undo.focus({ preventScroll: true });
});
undo.addEventListener('click', () => {
  if (!lastMark) return;
  board = lastMark; lastMark = null;
  persist(board);
  refresh();
  (mark.hidden ? byId('board-title') : mark).focus({ preventScroll: true });
});
reset.addEventListener('click', () => { dialog.returnValue = 'cancel'; dialog.showModal(); });
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'reset') return;
  cancelAnimationFrame(animationId);
  animating = false; board = null; draft = null; lastMark = null;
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
