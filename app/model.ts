export const TOTAL = 4000;
export const ANIMATION_FULL_MS = 5000;
export const STORE_KEY = 'four-thousand-weeks:board:v1';
export type Basis = { kind: 'birth'; date: string } | { kind: 'age'; years: number; on: string };
export type Board = { version: 1; basis: Basis; marked: number };
const DAY_MS = 86400000;
export function localDate(d = new Date()): string {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n, i) => String(n).padStart(i === 0 ? 4 : 2, '0')).join('-');
}
function day(s: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return NaN;
  const millis = Date.parse(s + 'T00:00:00Z');
  return Number.isFinite(millis) && new Date(millis).toISOString().slice(0, 10) === s ? millis / DAY_MS : NaN;
}
export function validDate(s: unknown): s is string {
  return typeof s === 'string' && Number.isFinite(day(s));
}
export function validAge(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 130;
}
export function weeksForBasis(basis: Basis, today = localDate()): number {
  const ageDays = basis.kind === 'birth'
    ? day(today) - day(basis.date)
    : Math.round(basis.years * 365.2425) + Math.max(0, day(today) - day(basis.on));
  return Number.isFinite(ageDays) ? Math.min(TOTAL, Math.max(0, Math.floor(ageDays / 7))) : 0;
}
export function nextBoard(board: Board, today = localDate()): Board {
  return board.marked < weeksForBasis(board.basis, today) ? { ...board, marked: board.marked + 1 } : board;
}
export function parseBoard(raw: string | null): Board | null {
  if (!raw) return null;
  try {
    const b = JSON.parse(raw);
    if (!b || b.version !== 1 || !Number.isInteger(b.marked) || b.marked < 0 || b.marked > TOTAL) return null;
    const basis = b.basis;
    if (!basis || !(basis.kind === 'birth' && validDate(basis.date) ||
      basis.kind === 'age' && validAge(basis.years) && validDate(basis.on))) return null;
    return { version: 1, marked: b.marked, basis };
  } catch { return null; }
}
export function fillDuration(marked: number): number {
  return Math.min(TOTAL, Math.max(0, marked)) / TOTAL * ANIMATION_FULL_MS;
}
