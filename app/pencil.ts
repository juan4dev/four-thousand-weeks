const strokes = [
  [3, 10, 10, 3],
  [3, 15, 15, 3],
  [4, 20, 20, 4],
  [9, 21, 21, 9],
  [14, 21, 21, 14],
] as const;
const textures = Array.from({ length: 48 }, (_, index) => {
  let seed = Math.imul(index + 1, 0x9e3779b9);
  function vary(amount: number) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return ((seed >>> 0) / 0x100000000 * 2 - 1) * amount;
  }

  const paths = strokes.map(([x1, y1, x2, y2]) => {
    const start = [x1 + vary(1.3), y1 + vary(1.2)] as const;
    const end = [x2 + vary(1.2), y2 + vary(1.3)] as const;
    const control = [(start[0] + end[0]) / 2 + vary(0.9), (start[1] + end[1]) / 2 + vary(0.9)];
    const point = (pair: readonly number[]) => pair.map(value => value.toFixed(2)).join(' ');
    return `<path d="M${point(start)} Q${point(control)} ${point(end)}" stroke-width="${(4.5 + vary(0.7)).toFixed(2)}" opacity="${(0.84 + vary(0.1)).toFixed(2)}"/>`;
  }).join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" preserveAspectRatio="none"><g fill="none" stroke="white" stroke-linecap="round">${paths}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
});

export function pencilSignature(week: number) {
  const pattern = (Math.imul(week + 1, 0x9e3779b9) >>> 24) % textures.length;
  // A prime modulus gives each board position a distinct, stable tilt.
  const tilt = ((week * 1597) % 4099) / 410 - 5;
  return { mask: textures[pattern]!, tilt };
}
