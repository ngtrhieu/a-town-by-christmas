// The arithmetic that decides a town. A link holds only a seed and taps, so the plots, the mountain and the river have to come
// out the same in every browser, to the last bit. Only + - * / and Math.sqrt are sure to: each browser rounds Math.sin and its
// like, Math.hypot and ** in its own way. These are made of the sure ones only, after fdlibm (Sun Microsystems, 1993), which is
// within a digit in the last place of what browsers give. Never change what one of them returns: towns already sent would move.

export const hypot = (x: number, y: number) => Math.sqrt(x * x + y * y);

// An angle less the nearest number of quarter turns: which quarter, what is left, and what that left out.
// Good for the few turns there are in a town, not for angles in the millions.
const QUARTER = 1.57079632673412561417, // the first 33 bits of a quarter turn, so that a few times it is still exact
  QUARTER2 = 6.0771005063039659766e-11, // the next 33
  QUARTER3 = 2.02226624879595063154e-21; // and the rest
function quarters(x: number): [n: number, y: number, z: number] {
  if (Math.abs(x) <= Math.PI / 4) return [0, x, 0];
  const n = Math.round(x / (Math.PI / 2)),
    t = x - n * QUARTER,
    w = n * QUARTER2,
    r = t - w,
    v = n * QUARTER3 - (t - r - w),
    y = r - v;
  return [((n % 4) + 4) % 4, y, r - y - v];
}
// Sine and cosine of up to an eighth of a turn, x + y, where y is too small to show in x.
function sine(x: number, y: number) {
  const z = x * x,
    v = z * x,
    r =
      8.33333333332248946124e-3 +
      z *
        (-1.98412698298579493134e-4 +
          z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10)));
  return x - (z * (0.5 * y - v * r) - y - v * -1.66666666666666324348e-1);
}
function cosine(x: number, y: number) {
  const z = x * x,
    r =
      z *
      (4.16666666666666019037e-2 +
        z *
          (-1.38888888888741095749e-3 +
            z *
              (2.48015872894767294178e-5 +
                z * (-2.75573143513906633035e-7 + z * (2.0875723212981748279e-9 + z * -1.13596475577881948265e-11))))),
    h = 0.5 * z,
    w = 1 - h;
  return w + (1 - w - h + (z * r - x * y));
}
export function sin(x: number) {
  const [n, y, z] = quarters(x),
    s = n % 2 ? cosine(y, z) : sine(y, z);
  return n > 1 ? -s : s;
}
export function cos(x: number) {
  const [n, y, z] = quarters(x),
    c = n % 2 ? sine(y, z) : cosine(y, z);
  return n === 1 || n === 2 ? -c : c;
}

// The angle whose tangent is x, for x from 0 up: worked out from the nearest of four angles that are known.
const KNOWN = [
  [4.63647609000806093515e-1, 2.26987774529616870924e-17], // of 1/2, and what that leaves out
  [7.85398163397448278999e-1, 3.06161699786838301793e-17], // of 1
  [9.82793723247329054082e-1, 1.39033110312309984516e-17], // of 3/2
  [1.570796326794896558, 6.12323399573676603587e-17], // of a straight line up
];
function atan(x: number) {
  if (x > 1e19) return Math.PI / 2;
  const k = x < 0.4375 ? -1 : x < 0.6875 ? 0 : x < 1.1875 ? 1 : x < 2.4375 ? 2 : 3,
    t = [x, (2 * x - 1) / (2 + x), (x - 1) / (x + 1), (x - 1.5) / (1 + 1.5 * x), -1 / x][k + 1],
    z = t * t,
    w = z * z,
    odd =
      z *
      (3.33333333333329318027e-1 +
        w *
          (1.42857142725034663711e-1 +
            w *
              (9.09088713343650656196e-2 +
                w * (6.66107313738753120669e-2 + w * (4.97687799461593236017e-2 + w * 1.62858201153657823623e-2))))),
    even =
      w *
      (-1.99999999998764832476e-1 +
        w *
          (-1.1111110405462355788e-1 +
            w * (-7.69187620504482999495e-2 + w * (-5.83357013379057348645e-2 + w * -3.6531572744216915527e-2))));
  if (k < 0) return t - t * (odd + even);
  return KNOWN[k][0] - (t * (odd + even) - KNOWN[k][1] - t);
}
export function atan2(y: number, x: number) {
  const low = y < 0 || Object.is(y, -0),
    left = x < 0 || Object.is(x, -0);
  let a = y === 0 ? 0 : x === 0 ? Math.PI / 2 : atan(Math.abs(y / x));
  if (left && (x || !y)) a = Math.PI - (a - 1.2246467991473532e-16);
  return low ? -a : a;
}

// x to the power of p, for x from 0 to 1. Good to about fifteen digits, which is plenty for the slope of a mountain.
const LN2 = 6.9314718036912381649e-1, // the first bits of it, so that a few times it is still exact
  LN2_REST = 1.90821492927058770002e-10;
export function pow(x: number, p: number) {
  if (x <= 0) return 0;
  // the logarithm: x is 2 to the power of k, times something near 1
  let k = 0;
  for (; x < Math.SQRT1_2; k--) x *= 2;
  const f = x - 1,
    s = f / (2 + f),
    z = s * s,
    R =
      z *
      (6.66666666666673513e-1 +
        z *
          (3.999999999940941908e-1 +
            z *
              (2.857142874366239149e-1 +
                z *
                  (2.222219843214978396e-1 +
                    z * (1.818357216161805012e-1 + z * (1.531383769920937332e-1 + z * 1.479819860511658591e-1)))))),
    h = 0.5 * f * f,
    log = k * LN2 - (h - (s * (h + R) + k * LN2_REST) - f);
  // and back
  const e = p * log,
    n = Math.round(e / Math.LN2),
    hi = e - n * LN2,
    lo = n * LN2_REST,
    r = hi - lo,
    t = r * r,
    c =
      r -
      t *
        (1.66666666666666019037e-1 +
          t *
            (-2.77777777770155933842e-3 +
              t * (6.61375632143793436117e-5 + t * (-1.6533902205465251539e-6 + t * 4.13813679705723846039e-8))));
  let y = 1 - (lo - (r * c) / (2 - c) - hi);
  for (let i = n; i < 0; i++) y /= 2;
  return y;
}
