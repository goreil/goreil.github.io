// Exact modular arithmetic behind every picture on the page.
// All values are plain integers; N is capped so that x * s never leaves the exact range.

export const MAX_N = 94906265; // N² < 2^53

export const mod = (a, n) => {
  const r = a % n;
  return r < 0 ? r + n : r;
};

export function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Inverse of a modulo n, or null when a and n share a factor. */
export function modInv(a, n) {
  let r0 = n, r1 = mod(a, n), t0 = 0, t1 = 1;
  while (r1) {
    const quotient = Math.floor(r0 / r1);
    [r0, r1] = [r1, r0 - quotient * r1];
    [t0, t1] = [t1, t0 - quotient * t1];
  }
  return r0 === 1 ? mod(t0, n) : null;
}

// ── Multiplier expressions ────────────────────────────────────────────────────────────
// "7/8 + 2", "3^-1", "inv(3)", "-(1/2 + 5)" … evaluated as an exact fraction p/q first,
// so the denominator q (the modulo groups it creates) survives the reduction modulo N.

const bigGcd = (a, b) => {
  if (a < 0n) a = -a;
  while (b) [a, b] = [b, a % b];
  return a;
};
const frac = (n, d) => {
  if (d === 0n) throw new Error("division by zero");
  if (d < 0n) [n, d] = [-n, -d];
  const g = bigGcd(n, d) || 1n;
  return { n: n / g, d: d / g };
};

function tokenize(src) {
  const text = src.replace(/⁻¹/g, "^-1").replace(/[·×∗]/g, "*").replace(/[÷∕]/g, "/").replace(/[−–]/g, "-");
  const tokens = [];
  const pattern = /\s*(?:(\d+)|(inv)\b|([-+*/^()]))/gy;
  let end = 0;
  for (let match; (match = pattern.exec(text)); end = pattern.lastIndex) {
    tokens.push(match[1] ? { num: BigInt(match[1]) } : { op: match[2] || match[3] });
  }
  if (text.slice(end).trim()) throw new Error(`can't read “${text.slice(end).trim()[0]}”`);
  return tokens;
}

function evaluate(tokens) {
  let at = 0;
  const peek = () => tokens[at]?.op;
  const expect = (op) => {
    if (tokens[at++]?.op !== op) throw new Error(`expected “${op}”`);
  };
  const atom = () => {
    const token = tokens[at++];
    if (!token) throw new Error("unfinished expression");
    if (token.num !== undefined) return frac(token.num, 1n);
    if (token.op === "inv") {
      expect("(");
      const inner = sum();
      expect(")");
      return frac(inner.d, inner.n);
    }
    if (token.op === "(") {
      const inner = sum();
      expect(")");
      return inner;
    }
    throw new Error(`unexpected “${token.op}”`);
  };
  const power = () => {
    const base = atom();
    if (peek() !== "^") return base;
    at++;
    const negative = peek() === "-";
    if (negative) at++;
    const exponent = tokens[at++]?.num;
    if (exponent === undefined || exponent > 64n) throw new Error("the exponent must be a small whole number");
    const [n, d] = negative ? [base.d, base.n] : [base.n, base.d];
    return frac(n ** exponent, d ** exponent);
  };
  const unary = () => {
    if (peek() === "-") {
      at++;
      const value = unary();
      return { n: -value.n, d: value.d };
    }
    return power();
  };
  const product = () => {
    let left = unary();
    while (peek() === "*" || peek() === "/") {
      const op = tokens[at++].op;
      const right = unary();
      left = op === "*" ? frac(left.n * right.n, left.d * right.d) : frac(left.n * right.d, left.d * right.n);
    }
    return left;
  };
  function sum() {
    let left = product();
    while (peek() === "+" || peek() === "-") {
      const op = tokens[at++].op;
      const right = product();
      left = frac(op === "+" ? left.n * right.d + right.n * left.d : left.n * right.d - right.n * left.d, left.d * right.d);
    }
    return left;
  }
  const value = sum();
  if (at < tokens.length) throw new Error("unexpected input after the expression");
  return value;
}

/**
 * Parses a multiplier. Returns the exact fraction p/q (lowest terms, q > 0), its residue s
 * modulo N, and the split p/q = k/q + delta with 0 <= k < q: k/q makes the modulo groups,
 * delta shifts every value x by delta * x.
 * Throws an Error with a reader-facing message.
 */
export function parseMultiplier(src, N) {
  const tokens = tokenize(src);
  if (!tokens.length) throw new Error("type a multiplier, e.g. 3 or 1/2 + 4");
  const value = evaluate(tokens);
  const limit = BigInt(MAX_N);
  if (value.d >= limit || value.n >= limit || -value.n >= limit) throw new Error("that number is too large for this toy");
  const p = Number(value.n), q = Number(value.d);
  const inverse = modInv(q, N);
  if (inverse === null) throw new Error(`can't divide by ${q}: it shares a factor with N = ${N}`);
  const k = mod(p, q);
  return { p, q, s: (mod(p, N) * inverse) % N, k, delta: (p - k) / q };
}

/** Text form of k/D + delta, the shape every bottom-up query has. */
export const formatQuery = ({ k, D, delta }) => (delta ? `${k}/${D} + ${delta}` : `${k}/${D}`);

/**
 * The simplest fraction p/q (2 <= q <= maxQ, smallest |p|·q) that equals s modulo N, or
 * null. Only fractions determined uniquely by s (2·|p|·q < N) count.
 */
export function asFraction(s, N, maxQ = 32) {
  let best = null;
  for (let q = 2; q <= maxQ; q++) {
    if (gcd(q, N) !== 1) continue;
    let p = (s * q) % N;
    if (p > N / 2) p -= N;
    const size = Math.abs(p) * q;
    if (2 * size < N && gcd(p, q) === 1 && (!best || size < best.size)) best = { p, q, size };
  }
  return best && { p: best.p, q: best.q };
}

// ── What a multiplier does to a set of candidates ─────────────────────────────────────

/**
 * Splits an arithmetic progression of n points, u0 + j·step, on the circle of length N
 * into the stretches between wrap-arounds. Works for real-valued u0 and step (animation).
 * Each piece: { lo, hi } in [0, N) and the index range j0..j1 it covers.
 */
export function wrapSegments(u0, step, n, N) {
  if (n === 1 || step === 0) {
    const at = mod(u0, N);
    return [{ lo: at, hi: at, j0: 0, j1: n - 1 }];
  }
  const rising = step > 0;
  const base = rising ? u0 : u0 + (n - 1) * step;
  const stride = Math.abs(step);
  const index = (j) => (rising ? j : n - 1 - j);
  const first = Math.floor(base / N), last = Math.floor((base + (n - 1) * stride) / N);
  const pieces = [];
  for (let wrap = first; wrap <= last; wrap++) {
    const from = Math.max(0, Math.ceil((wrap * N - base) / stride));
    const to = Math.min(n - 1, Math.ceil(((wrap + 1) * N - base) / stride) - 1);
    if (from > to) continue;
    const a = index(from), b = index(to);
    pieces.push({ lo: base + from * stride - wrap * N, hi: base + to * stride - wrap * N, j0: Math.min(a, b), j1: Math.max(a, b) });
  }
  return pieces;
}

/** Number of wrap-arounds an arithmetic progression of n points makes (cheap pre-check). */
export const wrapCount = (step, n, N) => Math.floor((Math.abs(step) * (n - 1)) / N) + 1;

/**
 * Groups sorted candidates by residue modulo q and cuts each group into arithmetic runs.
 * A run { x0, d, n } is x0, x0+d, …; multiplying by p/q sends it to another arithmetic
 * progression: u0 = x0·s mod N, then steps of p·d/q.
 * `clean` is the residue v when the window [lo, hi) catches exactly the group x ≡ v (mod q).
 */
export function analyze(cands, { p, q, s }, N, lo, hi) {
  const hit = new Uint8Array(cands.length);
  const groups = new Map();
  let hits = 0;
  for (let i = 0; i < cands.length; i++) {
    const x = cands[i], y = (x * s) % N;
    const v = x % q;
    let group = groups.get(v);
    if (!group) groups.set(v, (group = { xs: [], hits: 0 }));
    group.xs.push(x);
    if (y >= lo && y < hi) {
      hit[i] = 1;
      hits++;
      group.hits++;
    }
  }
  const classes = [...groups.keys()].sort((a, b) => a - b).map((v) => ({
    v,
    size: groups.get(v).xs.length,
    hits: groups.get(v).hits,
    runs: runsOf(groups.get(v).xs).map((run) => ({ ...run, u0: (run.x0 * s) % N, step: p * (run.d / q) })),
  }));
  // A clean question: the window catches one whole group and nothing else.
  const full = classes.filter((group) => group.hits === group.size);
  const clean = classes.length > 1 && full.length === 1 && full[0].hits === hits ? full[0].v : null;
  return { classes, hit, hits, clean };
}

/** Maximal runs with the smallest gap that occurs in the sorted list xs. */
export function runsOf(xs) {
  let gap = Infinity;
  for (let i = 1; i < xs.length; i++) gap = Math.min(gap, xs[i] - xs[i - 1]);
  const runs = [];
  for (let i = 0; i < xs.length; ) {
    let end = i;
    while (end + 1 < xs.length && xs[end + 1] - xs[end] === gap) end++;
    runs.push({ x0: xs[i], d: end > i ? gap : 0, n: end - i + 1 });
    i = end + 1;
  }
  return runs;
}

/**
 * Which bits of the secret the candidate set pins down, for a `width`-bit display.
 * high: leading bits shared by all candidates; low: trailing bits shared by all.
 */
export function knownBits(cands, width) {
  if (!cands.length) return { high: 0, low: 0 };
  const min = cands[0], max = cands[cands.length - 1];
  if (min === max) return { high: width, low: width };
  let high = 0;
  while (high < width && Math.floor(min / 2 ** (width - high - 1)) === Math.floor(max / 2 ** (width - high - 1))) high++;
  let spread = 0;
  for (let i = 1; i < cands.length; i++) spread = gcd(spread, cands[i] - min);
  let low = 0;
  while (spread % 2 === 0) {
    spread /= 2;
    low++;
  }
  return { high, low };
}

/**
 * The classic twenty-questions move: the whole multiplier 2 <= s <= maxS whose YES/NO split
 * of the candidates is closest to half and half (the smallest such s). `rest` is the size of
 * the smaller side; 0 means no multiplier in range tells any two candidates apart.
 * `tidy` prefers, among the splits that remove at least a quarter either way, the one that
 * leaves the fewest separate stretches of candidates, so that the set stays a bar.
 */
export function bestSplit(cands, N, lo, hi, maxS, tidy = false) {
  let best = { s: 1, rest: 0, pieces: Infinity };
  for (let s = 2; s <= maxS; s++) {
    // Per answer (NO, YES): how many candidates it keeps, in how many stretches, ending where.
    const kept = [0, 0], stretches = [0, 0], last = [-2, -2];
    for (const x of cands) {
      const y = (x * s) % N;
      const side = y >= lo && y < hi ? 1 : 0;
      kept[side]++;
      if (last[side] !== x - 1) stretches[side]++;
      last[side] = x;
    }
    const rest = Math.min(kept[0], kept[1]);
    if (!rest) continue;
    const pieces = tidy && 4 * rest >= cands.length ? Math.max(stretches[0], stretches[1]) : Infinity;
    if (pieces < best.pieces || (pieces === best.pieces && rest > best.rest)) best = { s, rest, pieces };
  }
  return best;
}

// ── Bottom-up query search ────────────────────────────────────────────────────────────

/**
 * Finds a multiplier k/D + delta that lands exactly the candidates ≡ v (mod D) in the
 * oracle window [lo, hi) and every other candidate outside it. Every proposal is checked
 * against the full candidate list, so a returned query is a certified yes/no test.
 * Returns the least-stretching one: { k, D, delta, v, expr } or null.
 */
export function findQuery(cands, D, v, N, lo, hi) {
  const inverse = modInv(D, N);
  const target = cands.filter((x) => x % D === v);
  if (inverse === null || !target.length || target.length === cands.length || target[0] === 0) return null;
  const xMin = target[0], xMax = target[target.length - 1];
  const isClean = (s) => cands.every((x) => {
    const y = (x * s) % N;
    return (y >= lo && y < hi) === (x % D === v);
  });
  let best = null;
  for (let k = 1; k < D; k++) {
    if (gcd(k, D) !== 1) continue;
    const base = (k * inverse) % N;
    const start = (xMin * base) % N, span = (k * (xMax - xMin)) / D;
    for (const wrap of [0, N]) {
      const low = Math.max(0, Math.ceil((lo + wrap - start) / xMin));
      const high = Math.floor((hi - 1 + wrap - start - span) / xMax);
      if (low > high) continue;
      const stretch = k + low * D;
      if (best && stretch >= best.stretch) continue;
      for (let delta = low; delta <= Math.min(high, low + 8); delta++) {
        if (!isClean((base + delta) % N)) continue;
        if (!best || k + delta * D < best.stretch) best = { k, D, delta, v, stretch: k + delta * D };
        break;
      }
    }
  }
  return best && { ...best, expr: formatQuery(best) };
}

/**
 * The next bottom-up question for a candidate set: doubles the modulus that is already
 * known (all candidates agree modulo g), jumping further when no clean query exists yet.
 */
export function nextQuery(cands, N, lo, hi) {
  if (cands.length < 2) return null;
  let known = 0;
  for (let i = 1; i < cands.length; i++) known = gcd(known, cands[i] - cands[0]);
  for (const jump of [2, 4, 8, 16]) {
    const D = known * jump;
    if (D >= N || gcd(D, N) !== 1) continue;
    let best = null;
    for (const v of new Set(cands.map((x) => x % D))) {
      const query = findQuery(cands, D, v, N, lo, hi);
      if (query && (!best || query.stretch < best.stretch)) best = query;
    }
    if (best) return best;
  }
  return null;
}
