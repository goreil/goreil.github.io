// The number-line lab: a set of candidate plaintexts on top, their exact images under a
// multiplier s below, the oracle window, and the yes/no question that narrows the set.
import { MAX_N, analyze, asFraction, formatQuery, gcd, knownBits, mod, modInv, nextQuery, parseMultiplier, runsOf, wrapCount, wrapSegments } from "./math.js";

const MAX_W = 960, MIN_W = 320, PAD_L = 50, PAD_R = 34;
const LANE_H = 20, BAR_H = 10, ZOOM_H = 58, ZOOM_MAX = 100;
const MAX_CANDS = 200000, MAX_SHAPES = 1500, MAX_WRAPS = 48;
const PALETTE = 8;

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const fmt = (value) => (Number.isInteger(value) ? String(value) : value.toFixed(1));
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * cfg: {
 *   N, B | window: [lo, hi)   the modulus and the oracle window ([2B, 3B) when B is given)
 *   interval: [a, b], odd     initial candidates (odd: only odd numbers)
 *   candidates: [...]         or an explicit sorted list instead of an interval
 *   secret                    the hidden m
 *   expr                      initial multiplier text
 *   lanes                     rows available for the image pieces (default 4)
 *   zoom                      show single numbers above the line when few remain (default true)
 *   bits: { width, secret, bounds }
 *                             bit strip; `secret` low bits are marked as the part we want,
 *                             `bounds` adds the smallest and largest candidate in binary
 *   readout(state)            replaces the default text under the line (returns HTML)
 *   showSecret, handles       m visible / interval and m draggable
 *   askClean                  the oracle can only be asked clean questions (one whole group in the window)
 *   controls: [...]           "expr" "slider" "value" "kd" "window" "ask" "solve" "undo" "reset" "replay" "reveal" "labels" "setup"
 *                             ("value": s is shown but set from outside)
 *   slider: { min, max }, kd: { D | Ds: [...], deltaMax, fixedK }  (fixedK: no slider for k)
 *   onUpdate(api)
 * }
 */
export function createLab(root, cfg) {
  const has = (name) => cfg.controls.includes(name);
  const lanes = cfg.lanes ?? 4;
  const st = {
    N: cfg.N,
    B: cfg.B ?? null,
    lo: cfg.B ? 2 * cfg.B : cfg.window[0],
    hi: cfg.B ? 3 * cfg.B : cfg.window[1],
    a: cfg.interval?.[0] ?? 1,
    b: cfg.interval?.[1] ?? 1,
    given: cfg.candidates ?? null,
    odd: !!cfg.odd,
    m: cfg.secret,
    expr: cfg.expr ?? (cfg.kd ? "" : "1"),
    showSecret: !!cfg.showSecret,
    labels: "group",
    kd: cfg.kd ? { k: cfg.kd.k ?? 1, D: cfg.kd.D ?? cfg.kd.Ds[0], delta: cfg.kd.delta ?? 0 } : null,
    cands: [],
    history: [],
    log: [],
    mult: null,
    error: null,
    note: null,
    verdict: null,
    an: null,
  };

  root.classList.add("lab");
  root.innerHTML = `
    <div class="lab-controls"></div>
    <div class="lab-stage"><svg role="img" aria-label="Number line with the candidates and where the multiplier sends them"></svg><div class="lab-tip" hidden></div></div>
    <div class="lab-readout" aria-live="polite"></div>
    <div class="lab-bits"></div>
    <ol class="lab-log"></ol>`;
  const controls = root.querySelector(".lab-controls");
  const svg = root.querySelector("svg");
  const tip = root.querySelector(".lab-tip");
  const readout = root.querySelector(".lab-readout");
  const bitsBox = root.querySelector(".lab-bits");
  const logBox = root.querySelector(".lab-log");
  const field = (name) => controls.querySelector(`[name="${name}"]`);

  // ── Controls ──────────────────────────────────────────────────────────────────────
  const rows = [];
  if (has("setup")) {
    rows.push(`<div class="row setup">
      <label>N <input name="N" type="number" min="5" max="${MAX_N}"></label>
      <label>window width <input name="B" type="number" min="1"></label>
      <label>candidates from <input name="a" type="number" min="1"></label>
      <label>to <input name="b" type="number" min="1"></label>
      <label class="check"><input name="odd" type="checkbox"> odd only</label>
      <label>secret m <input name="m" type="number" min="1"></label>
      <button name="shuffle" type="button">new secret</button>
    </div>`);
  }
  if (has("expr") || has("slider") || has("value")) {
    rows.push(`<div class="row">
      <span class="sym">s =</span>
      ${has("expr") ? `<input name="expr" class="expr" type="text" spellcheck="false" autocomplete="off" aria-label="multiplier s">` : `<output name="sval" class="sval"></output>`}
      ${has("slider") ? `<input name="slider" type="range" min="${cfg.slider.min}" max="${cfg.slider.max}" step="1" aria-label="multiplier s">` : ""}
    </div>`);
  }
  if (has("kd")) {
    rows.push(`<div class="row kd">
      <span class="sym">s = <output name="kdexpr" class="sval"></output></span>
      ${cfg.kd.Ds ? `<label>D <select name="D">${cfg.kd.Ds.map((D) => `<option>${D}</option>`).join("")}</select></label>` : ""}
      ${cfg.kd.fixedK ? "" : `<label>k <input name="k" type="range" min="0" step="1"><output name="kval"></output></label>`}
      <label>δ <input name="delta" type="range" min="0" max="${cfg.kd.deltaMax}" step="1"><output name="dval"></output></label>
    </div>`);
  }
  if (has("window")) {
    rows.push(`<div class="row"><label class="wide">move the window <input name="win" type="range" min="0" max="${cfg.N - (st.hi - st.lo)}" step="${Math.max(1, Math.round(cfg.N / 400))}"></label></div>`);
  }
  const buttons = [
    has("ask") && `<button name="ask" type="button" class="primary">Ask the oracle</button><span class="verdict" aria-live="polite"></span>`,
    has("solve") && `<button name="solve" type="button">Suggest a question</button>`,
    has("replay") && `<button name="replay" type="button">▶ replay</button>`,
    has("undo") && `<button name="undo" type="button">undo</button>`,
    (has("ask") || has("setup") || has("reset")) && `<button name="reset" type="button">reset</button>`,
    has("reveal") && `<label class="check"><input name="reveal" type="checkbox"> show the secret</label>`,
    has("labels") && `<label>label by <select name="labels"><option value="group">group</option><option value="source">original values</option><option value="image">landing spot</option></select></label>`,
  ].filter(Boolean);
  if (buttons.length) rows.push(`<div class="row actions">${buttons.join("")}</div>`);
  controls.innerHTML = rows.join("");

  const unitsOf = (D) => {
    const units = [];
    for (let k = 1; k < D; k++) if (gcd(k, D) === 1) units.push(k);
    return units;
  };

  controls.addEventListener("input", (event) => {
    const { name, value } = event.target;
    if (name === "expr") setExpr(value, { animate: false, keepText: true });
    else if (name === "slider") setExpr(value, { animate: false });
    else if (name === "k" || name === "delta" || name === "D") readKd(false);
    else if (name === "win") setWindow(Number(value));
    else if (name === "reveal") {
      st.showSecret = event.target.checked;
      refresh();
    } else if (name === "labels") {
      st.labels = value;
      refresh();
    }
  });
  controls.addEventListener("change", (event) => {
    const { name } = event.target;
    if (name === "expr" || name === "slider") refresh({ animate: true });
    else if (name === "k" || name === "delta" || name === "D") readKd(true);
    else if (["N", "B", "a", "b", "odd", "m"].includes(name)) readSetup();
  });
  controls.addEventListener("keydown", (event) => {
    if (event.target.name === "expr" && event.key === "Enter") refresh({ animate: true });
  });
  controls.addEventListener("click", (event) => {
    const name = event.target.name;
    if (name === "ask") ask();
    else if (name === "solve") solve();
    else if (name === "replay") refresh({ animate: true });
    else if (name === "undo") undo();
    else if (name === "reset") reset();
    else if (name === "shuffle") {
      st.m = st.cands[Math.floor(Math.random() * st.cands.length)] ?? st.m;
      reset();
    }
  });
  readout.addEventListener("click", (event) => {
    if (event.target.dataset.expr) setExpr(event.target.dataset.expr, { animate: true });
  });

  function readKd(animate) {
    if (field("D")) st.kd.D = Number(field("D").value);
    const units = unitsOf(st.kd.D);
    if (field("k")) st.kd.k = units[clamp(Number(field("k").value), 0, units.length - 1)];
    st.kd.delta = Number(field("delta").value);
    setExpr(formatQuery(st.kd), { animate });
  }

  function readSetup() {
    const read = (name) => Math.floor(Number(field(name).value));
    const N = clamp(read("N") || 5, 5, MAX_N);
    const B = clamp(read("B") || 1, 1, Math.floor(N / 3));
    const a = clamp(read("a") || 1, 1, N - 1);
    const b = clamp(read("b") || 1, a, Math.min(N - 1, a + MAX_CANDS));
    Object.assign(st, { N, B, lo: 2 * B, hi: 3 * B, a, b, odd: field("odd").checked, m: read("m") });
    reset();
  }

  // ── State changes ─────────────────────────────────────────────────────────────────
  function seed() {
    if (st.given) {
      st.cands = st.given; // never mutated: every answer filters into a new list
      st.a = st.cands[0];
      st.b = st.cands[st.cands.length - 1];
    } else {
      st.cands = [];
      // Never leave an empty set: widen b until it holds at least two candidates.
      st.a = clamp(st.a, 1, st.N - 2);
      st.b = clamp(Math.max(st.b, st.a + (st.odd ? 3 : 1)), st.a + 1, st.N - 1);
      for (let x = st.a; x <= st.b; x++) if (!st.odd || x % 2) st.cands.push(x);
    }
    if (st.cands.length && !st.cands.includes(st.m)) {
      st.m = st.cands.reduce((best, x) => (Math.abs(x - st.m) < Math.abs(best - st.m) ? x : best));
    }
    st.history = [];
    st.log = [];
    st.verdict = null;
    st.note = null;
  }

  function setExpr(text, { animate = false, keepText = false } = {}) {
    st.expr = text;
    st.note = null;
    st.verdict = null; // the last answer belonged to another question
    refresh({ animate, keepText });
  }

  function reset() {
    seed();
    refresh();
  }

  /** Moves the oracle window (same width) so that it starts at `lo`. */
  function setWindow(lo) {
    Object.assign(st, { lo, hi: lo + st.hi - st.lo, B: null });
    refresh();
  }

  const canAsk = () => st.cands.length > 1 && !(cfg.askClean && st.an.clean === null);

  function ask() {
    if (!canAsk()) return;
    const image = (st.m * st.mult.s) % st.N;
    const yes = image >= st.lo && image < st.hi;
    st.history.push({ cands: st.cands, log: st.log });
    const rest = st.cands.filter((_, i) => !!st.an.hit[i] === yes);
    const gone = st.cands.filter((_, i) => !!st.an.hit[i] !== yes);
    answer = {
      gone: analyze(gone, st.mult, st.N, st.lo, st.hi).classes,
      ranks: new Map(st.an.classes.map((group, rank) => [group.v, rank])),
      before: `<g class="zoom">${zoomParts()}</g><g class="top">${topParts()}</g>`,
    };
    st.log = [...st.log, { expr: st.error ? String(st.mult.s) : st.expr.trim(), yes, before: st.cands.length, after: rest.length }];
    st.cands = rest;
    st.verdict = yes;
    st.note = null;
    flash = yes ? "yes" : "no";
    refresh();
  }

  function undo() {
    const last = st.history.pop();
    if (!last) return;
    Object.assign(st, last, { verdict: null, note: null });
    refresh();
  }

  function solve() {
    const query = nextQuery(st.cands, st.N, st.lo, st.hi);
    if (!query) {
      st.note = st.cands.length < 2
        ? "Nothing left to ask: one candidate remains."
        : "No clean bottom-up question from here: the candidates are spread too wide to fit one group into the window. Narrow them first.";
      refresh();
      return;
    }
    st.expr = query.expr;
    const bits = Math.log2(query.D);
    st.note = `This asks: is m ≡ ${query.v} (mod ${query.D})?${Number.isInteger(bits) ? ` In binary: does m end in ${query.v.toString(2).padStart(bits, "0")}?` : ""}`;
    refresh({ animate: true });
  }

  function refresh({ animate = false, keepText = false } = {}) {
    try {
      st.mult = parseMultiplier(st.expr, st.N);
      st.error = null;
    } catch (error) {
      st.error = error.message;
      st.mult ??= parseMultiplier("1", st.N);
    }
    st.an = analyze(st.cands, st.mult, st.N, st.lo, st.hi);
    syncControls(keepText);
    cancelAnimationFrame(frame);
    const judged = answer;
    answer = null;
    if (judged && !reducedMotion()) playAnswer(judged);
    else if (animate && !st.error && !reducedMotion()) play();
    else drawStage();
    drawReadout();
    drawBits();
    drawLog();
    cfg.onUpdate?.(api);
  }

  function syncControls(keepText) {
    const set = (name, value) => {
      const input = field(name);
      if (input && document.activeElement !== input) input.value = value;
    };
    if (field("expr") && !keepText) field("expr").value = st.expr;
    if (field("sval")) field("sval").textContent = st.expr;
    if (field("slider") && /^\s*\d+\s*$/.test(st.expr)) field("slider").value = Number(st.expr);
    if (st.kd) {
      if (field("k")) {
        const units = unitsOf(st.kd.D);
        field("k").max = units.length - 1;
        field("k").value = Math.max(0, units.indexOf(st.kd.k));
        field("kval").textContent = st.kd.k;
      }
      field("delta").value = st.kd.delta;
      field("dval").textContent = st.kd.delta;
      field("kdexpr").textContent = `${st.kd.k}/${st.kd.D} + ${st.kd.delta}`;
    }
    set("win", st.lo);
    for (const name of ["N", "B", "a", "b", "m"]) set(name, st[name]);
    if (field("odd")) field("odd").checked = st.odd;
    if (field("reveal")) field("reveal").checked = st.showSecret;
    if (field("ask")) field("ask").disabled = !canAsk();
    if (field("solve")) field("solve").disabled = st.cands.length < 2;
    if (field("undo")) field("undo").disabled = !st.history.length;
    const verdict = controls.querySelector(".verdict");
    if (verdict) {
      verdict.className = `verdict ${st.verdict === null ? "" : st.verdict ? "yes" : "no"}`;
      verdict.textContent = st.verdict === null ? "" : st.verdict ? "YES" : "NO";
    }
  }

  // ── Drawing ───────────────────────────────────────────────────────────────────────
  const zoomH = cfg.zoom === false ? 0 : ZOOM_H;
  const yTop = zoomH + 32, yLanes = yTop + 46, yBot = yLanes + lanes * LANE_H + 8, H = yBot + 46;
  // The viewBox follows the rendered width, so text keeps its real size on narrow screens.
  let W = MAX_W, LW = W - PAD_L - PAD_R;
  const fit = () => {
    const width = clamp(Math.round(svg.clientWidth) || MAX_W, MIN_W, MAX_W);
    if (width === W && svg.hasAttribute("viewBox")) return false;
    W = width;
    LW = W - PAD_L - PAD_R;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    return true;
  };
  fit();
  new ResizeObserver(() => fit() && drawStage()).observe(svg);
  const X = (value) => PAD_L + (value / st.N) * LW;
  const laneY = (rank) => yLanes + (rank % lanes) * LANE_H + LANE_H / 2;
  const colour = (v, rank) => (st.mult.q === 1 ? "kx" : `k${(st.mult.q <= PALETTE ? v : rank) % PALETTE}`);
  let geo = null; // zoom-strip geometry of the last static drawing
  let flash = ""; // "yes" | "no": the window flashes once, in the drawing right after an answer
  let answer = null; // { gone, ranks, before }: the picture an answer was given on, until the next drawing plays it back
  let frame = 0;

  const bar = (lo, hi, y, cls, data = "") => {
    let x = X(lo), width = X(hi) - x;
    if (width < 3) {
      x -= (3 - width) / 2;
      width = 3;
    }
    return `<rect class="${cls}" x="${x.toFixed(2)}" y="${(y - BAR_H / 2).toFixed(2)}" width="${width.toFixed(2)}" height="${BAR_H}" rx="2" ${data}/>`;
  };

  function frameParts() {
    const { N, lo, hi } = st;
    const zeroFits = X(lo) - 3 - String(lo).length * 7 > PAD_L + 8;
    return `
      <rect class="oracle" x="${X(lo)}" y="${yLanes - 8}" width="${X(hi) - X(lo)}" height="${yBot - yLanes + 16}" rx="4"/>
      <line class="axis" x1="${PAD_L}" x2="${PAD_L + LW}" y1="${yTop}" y2="${yTop}"/>
      <line class="axis" x1="${PAD_L}" x2="${PAD_L + LW}" y1="${yBot}" y2="${yBot}"/>
      <text class="row-title" x="8" y="${yTop + 5}">x</text>
      <text class="row-title" x="8" y="${yBot + 5}">x·s</text>
      <text class="tick" x="${PAD_L + LW}" y="${yTop + 18}" text-anchor="end">N = ${N}</text>
      ${zeroFits ? `<text class="tick" x="${PAD_L}" y="${yBot + 18}" text-anchor="middle">0</text>` : ""}
      <text class="tick" x="${PAD_L + LW}" y="${yBot + 18}" text-anchor="middle">${N}</text>
      <text class="tick oracle-tick" x="${X(lo) - 3}" y="${yBot + 18}" text-anchor="end">${lo}</text>
      <text class="tick oracle-tick" x="${X(hi) + 3}" y="${yBot + 18}">${hi}</text>
      <text class="oracle-label" x="${(X(lo) + X(hi)) / 2}" y="${yBot + 36}" text-anchor="middle">the oracle says YES in here</text>`;
  }

  function topParts() {
    const { cands, an } = st;
    const parts = [];
    if (!cands.length) return "";
    const min = cands[0], max = cands[cands.length - 1];
    const runs = runsOf(cands);
    if (runs.length > 400) parts.push(bar(min, max, yTop, "cand comb"));
    else for (const run of runs) parts.push(bar(run.x0, run.x0 + (run.n - 1) * run.d, yTop, "cand"));
    // Candidates the oracle would say YES to, as stretches with no NO-candidate in between.
    const hitBars = [];
    for (let i = 0; i < cands.length && hitBars.length <= 800; i++) {
      if (!an.hit[i]) continue;
      let end = i;
      while (end + 1 < cands.length && an.hit[end + 1]) end++;
      hitBars.push(bar(cands[i], cands[end], yTop, "hit"));
      i = end;
    }
    if (hitBars.length <= 800) parts.push(...hitBars);
    parts.push(`<text class="bound" x="${X(min) - 6}" y="${yTop - 11}" text-anchor="end">${min}</text>`);
    if (max !== min) parts.push(`<text class="bound" x="${X(max) + 6}" y="${yTop - 11}">${max}</text>`);
    if (cfg.handles) {
      for (const which of ["a", "b"]) {
        parts.push(`<rect class="handle" data-drag="${which}" x="${X(st[which]) - (which === "a" ? 11 : 0)}" y="${yTop + 9}" width="11" height="16" rx="3"><title>drag to move this end of the interval</title></rect>`);
      }
    }
    return parts.join("");
  }

  function zoomParts() {
    geo = null;
    const { cands, an, mult } = st;
    if (cfg.zoom === false || !cands.length) return "";
    const min = cands[0], max = cands[cands.length - 1], count = max - min + 1;
    if (count > ZOOM_MAX) {
      return `<text class="zoom-hint" x="${PAD_L + LW / 2}" y="26" text-anchor="middle">${W < 600 ? `${cands.length} candidates (zoom appears below ${ZOOM_MAX})` : `${cands.length} candidates: once fewer than ${ZOOM_MAX} numbers span them, each one shows up here`}</text>`;
    }
    const cell = Math.min(30, LW / count), width = cell * count;
    const x0 = clamp(X((min + max) / 2) - width / 2, PAD_L, PAD_L + LW - width);
    geo = { min, cell, x0 };
    const parts = [
      `<line class="lens" x1="${x0}" y1="35" x2="${X(min)}" y2="${yTop - 7}"/>`,
      `<line class="lens" x1="${x0 + width}" y1="35" x2="${X(max)}" y2="${yTop - 7}"/>`,
    ];
    const rank = new Map(an.classes.map((group, i) => [group.v, i]));
    const size = Math.min(12, (cell - 4) / (0.68 * String(max).length)); // digits must fit the cell
    let at = 0;
    for (let x = min; x <= max; x++) {
      const isCand = cands[at] === x;
      const v = x % mult.q;
      const cls = isCand ? `cell ${colour(v, rank.get(v))}${x === st.m && st.showSecret ? " secret" : ""}` : "cell out";
      const left = x0 + (x - min) * cell;
      parts.push(`<rect class="${cls}" data-x="${x}" x="${left + 0.5}" y="6" width="${Math.max(1, cell - 1)}" height="26" rx="${Math.min(4, cell / 4)}"/>`);
      if (isCand && an.hit[at]) parts.push(`<rect class="cell-hit" x="${left + 0.5}" y="34" width="${Math.max(1, cell - 1)}" height="3"/>`);
      if (size >= 7) parts.push(`<text class="cell-num${isCand ? "" : " out"}" x="${left + cell / 2}" y="${19 + size / 3}" text-anchor="middle" font-size="${size.toFixed(1)}">${x}</text>`);
      if (isCand) at++;
    }
    return parts.join("");
  }

  /** Pieces of one run on the bottom line; position and spacing may be real-valued. */
  function runParts(run, u0, step, y, cls, data, withDots) {
    const { N } = st;
    if (wrapCount(step, run.n, N) > MAX_WRAPS) {
      if (run.n > 600) return [`<rect class="${cls} smear" x="${PAD_L}" y="${y - BAR_H / 2}" width="${LW}" height="${BAR_H}" ${data}/>`];
      const dots = [];
      for (let j = 0; j < run.n; j++) dots.push(`<circle class="${cls} dot" cx="${X(mod(u0 + j * step, N)).toFixed(2)}" cy="${y}" r="2.2" data-x="${run.x0 + j * run.d}"/>`);
      return dots;
    }
    const parts = [];
    for (const piece of wrapSegments(u0, step, run.n, N)) {
      parts.push(bar(piece.lo, piece.hi, y, cls, `${data} data-j0="${piece.j0}" data-j1="${piece.j1}"`));
      const points = piece.j1 - piece.j0 + 1;
      if (withDots && points <= 64 && (points === 1 || (X(Math.abs(step)) - X(0)) >= 7)) {
        for (let j = piece.j0; j <= piece.j1; j++) {
          parts.push(`<circle class="${cls} dot" cx="${X(mod(u0 + j * step, N)).toFixed(2)}" cy="${y}" r="3.2" data-x="${run.x0 + j * run.d}"/>`);
        }
      }
    }
    return parts;
  }

  function imageParts() {
    const { an, N, mult } = st;
    const parts = [];
    const labelled = an.classes.length <= lanes && (st.labels !== "group" || mult.q > 1);
    an.classes.some((group, rank) => {
      const y = laneY(rank), cls = `piece ${colour(group.v, rank)}`;
      let widest = null;
      group.runs.forEach((run, r) => {
        const shapes = runParts(run, run.u0, run.step, y, cls, `data-c="${rank}" data-r="${r}"`, true);
        parts.push(...shapes);
        if (wrapCount(run.step, run.n, N) > MAX_WRAPS) return;
        for (const piece of wrapSegments(run.u0, run.step, run.n, N)) {
          if (!widest || piece.hi - piece.lo > widest.hi - widest.lo) widest = { ...piece, run };
        }
      });
      if (labelled && widest) {
        const { run } = widest;
        const text = st.labels === "group" ? `≡ ${group.v} (mod ${mult.q})`
          : st.labels === "source" ? (widest.j0 === widest.j1 ? `x = ${run.x0 + widest.j0 * run.d}` : `x: ${run.x0 + widest.j0 * run.d}…${run.x0 + widest.j1 * run.d}`)
          : widest.lo === widest.hi ? `${widest.lo}` : `${widest.lo}…${widest.hi}`;
        const right = X(widest.hi) + 7, fits = right + text.length * 6.4 < W - 4;
        parts.push(`<text class="piece-label ${colour(group.v, rank)}" x="${fits ? right : X(widest.lo) - 7}" y="${y + 4}" text-anchor="${fits ? "start" : "end"}">${esc(text)}</text>`);
      }
      return parts.length > MAX_SHAPES;
    });
    if (parts.length > MAX_SHAPES) {
      parts.length = MAX_SHAPES;
      parts.push(`<text class="zoom-hint" x="${PAD_L + LW / 2}" y="${yLanes - 14}" text-anchor="middle">too many pieces to draw them all: showing the first ${MAX_SHAPES}</text>`);
    }
    return parts.join("");
  }

  function secretParts() {
    if (!st.showSecret || !st.cands.length) return "";
    const { m, mult, N, an } = st;
    const image = (m * mult.s) % N;
    const rank = an.classes.findIndex((group) => group.v === m % mult.q);
    const y = laneY(Math.max(0, rank));
    return `
      <line class="secret-link" x1="${X(m)}" y1="${yTop}" x2="${X(image)}" y2="${y}"/>
      <circle class="secret-dot" cx="${X(m)}" cy="${yTop}" r="5.5" ${cfg.handles ? 'data-drag="m"' : ""} data-x="${m}"/>
      <circle class="secret-dot" cx="${X(image)}" cy="${y}" r="5.5" data-x="${m}"/>
      <text class="secret-label" x="${X(m)}" y="${yTop + 22}" text-anchor="middle">m</text>`;
  }

  function drawStage() {
    svg.setAttribute("class", flash);
    flash = "";
    svg.innerHTML = `${frameParts()}<g class="zoom">${zoomParts()}</g><g class="top">${topParts()}</g><g class="images">${imageParts()}</g><g class="secret">${secretParts()}</g><g class="overlay"></g>`;
  }

  // Animation: first the groups drop to where k/q puts them (the split), then the shift
  // delta slides every value x further by delta·x (for whole multipliers: the stretch).
  function play() {
    const { mult, N, an } = st;
    const whole = mult.q === 1;
    const base = whole ? 1 : (mult.k * modInv(mult.q, N)) % N;
    const shift = whole ? mult.p - 1 : mult.delta;
    const moves = [];
    an.classes.forEach((group, rank) => {
      for (const run of group.runs) {
        moves.push({ run, y: laneY(rank), cls: `piece ${colour(group.v, rank)}`, u0: (run.x0 * base) % N, step: whole ? run.d : mult.k * (run.d / mult.q) });
      }
    });
    if (moves.length > 300) return drawStage();
    svg.innerHTML = `${frameParts()}<g class="zoom">${zoomParts()}</g><g class="top">${topParts()}</g><g class="images"></g>`;
    const layer = svg.querySelector(".images");
    const DROP = 650, PAUSE = shift ? 250 : 0, SLIDE = shift ? 950 : 0;
    const start = performance.now();
    const tick = (now) => {
      const elapsed = now - start;
      if (elapsed >= DROP + PAUSE + SLIDE) return drawStage();
      const drop = ease(clamp(elapsed / DROP, 0, 1));
      const slide = SLIDE ? ease(clamp((elapsed - DROP - PAUSE) / SLIDE, 0, 1)) : 0;
      const parts = [];
      for (const move of moves) {
        const { run } = move;
        const u0 = run.x0 + drop * (move.u0 - run.x0) + slide * shift * run.x0;
        const step = run.d + drop * (move.step - run.d) + slide * shift * run.d;
        parts.push(...runParts(run, u0, step, yTop + drop * (move.y - yTop), move.cls, "", false));
      }
      layer.innerHTML = parts.join("");
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  // The way back, after an answer: what it rules out fades where it landed, and the rest
  // returns to the top line, onto the candidates it came from. Only then do the images of the
  // narrowed set fade back in below, so that nothing seems to jump down again.
  function playAnswer({ gone, ranks, before }) {
    const kept = st.an.classes;
    const count = (classes) => classes.reduce((sum, group) => sum + group.runs.length, 0);
    if (count(kept) + count(gone) > 300) return drawStage();
    // t = 1: on the bottom line, where the multiplier put them; t = 0: back at their own values.
    const shapes = (classes, t) => {
      const parts = [];
      for (const group of classes) {
        const rank = ranks.get(group.v), cls = `piece ${colour(group.v, rank)}`;
        for (const run of group.runs) {
          parts.push(...runParts(run, run.x0 + t * (run.u0 - run.x0), run.d + t * (run.step - run.d), yTop + t * (laneY(rank) - yTop), cls, "", false));
        }
      }
      return parts.join("");
    };
    svg.setAttribute("class", flash);
    flash = "";
    svg.innerHTML = `${frameParts()}${before}<g class="fading">${shapes(gone, 1)}</g><g class="images"></g>`;
    const fading = svg.querySelector(".fading"), layer = svg.querySelector(".images");
    const FADE = 650, RISE = 950, HOLD = 250, SETTLE = 450;
    const start = performance.now();
    let images = null; // the final drawing's bottom line, once the pieces are back on top
    const tick = (now) => {
      const elapsed = now - start;
      if (elapsed >= FADE + RISE) {
        if (!images) {
          drawStage();
          images = svg.querySelector(".images");
        }
        const shown = clamp((elapsed - FADE - RISE - HOLD) / SETTLE, 0, 1);
        if (shown === 1) return images.removeAttribute("opacity");
        images.setAttribute("opacity", shown);
      } else {
        fading.setAttribute("opacity", 1 - clamp(elapsed / FADE, 0, 1));
        layer.innerHTML = shapes(kept, 1 - ease(clamp((elapsed - FADE) / RISE, 0, 1)));
      }
      frame = requestAnimationFrame(tick);
    };
    tick(start);
  }

  /** How wide the widest group lands: its spread on the top line times the stretch |p|/q. */
  function landedWidth() {
    const { mult, an } = st;
    let span = 0;
    for (const { runs } of an.classes) {
      const last = runs[runs.length - 1];
      span = Math.max(span, last.x0 + (last.n - 1) * last.d - runs[0].x0);
    }
    return Math.round((span * Math.abs(mult.p)) / mult.q);
  }

  function drawReadout() {
    const { mult, N, cands, an } = st;
    if (cfg.readout) return void (readout.innerHTML = cfg.readout(api.state));
    const lines = [];
    if (st.error) lines.push(`<p class="error">${esc(st.error)}</p>`);
    else {
      const whole = mult.q === 1, factor = Math.abs(mult.p) / mult.q, width = landedWidth(), room = st.hi - st.lo;
      const effect = whole ? "" : `sorts the candidates into ${an.classes.length} group${an.classes.length > 1 ? "s" : ""} by <i>x</i> mod ${mult.q}`;
      const fraction = whole && N >= 50 && mult.s > 1 ? asFraction(mult.s, N) : null;
      const hint = fraction ? ` <button type="button" class="link" data-expr="${fraction.p}/${fraction.q}">psst: ${mult.s} is also ${fraction.p}/${fraction.q} here</button>` : "";
      lines.push(`<p><i>s</i> ≡ <b>${mult.s}</b> (mod ${N})${effect ? `, which ${effect}` : ""}.${hint}</p>`);
      if (cands.length > 1 && factor !== 1 && width) {
        const what = whole ? "The interval" : an.classes.length > 1 ? "The widest group" : "The group";
        const change = factor > 1 ? `stretched ×${fmt(factor)}` : `squeezed to ${fmt(factor * 100)}%`;
        // A group has to fit the window whole; a classic interval is cut by it, so no verdict there.
        const tooWide = !whole && width > room;
        lines.push(`<p>${what} is ${change}: now <b class="${tooWide ? "no" : ""}">${width}</b> wide. The window is ${room} wide${tooWide ? `, so it <b class="no">cannot fit</b>` : ""}.</p>`);
      }
    }
    if (cands.length === 1) lines.push(`<p class="found">One candidate left: <b>m = ${cands[0]}</b>${st.log.length ? `, after ${st.log.length} question${st.log.length > 1 ? "s" : ""}` : ""}.</p>`);
    else if (cands.length) {
      const clean = an.clean !== null ? ` <span class="clean">A clean question: YES exactly when <i>m</i> ≡ ${an.clean} (mod ${mult.q}).</span>`
        : mult.q > 1 && an.classes.length === 1 ? ` <span class="note">They are all in the same group now, so this multiplier has nothing left to tell.</span>`
        : cfg.askClean ? ` <span class="note">Not a question yet: the window has to hold one whole group and nothing of the other.</span>` : "";
      lines.push(`<p>${cands.length} candidates. A YES would leave <b class="yes">${an.hits}</b>, a NO would leave <b class="no">${cands.length - an.hits}</b>.${clean}</p>`);
    }
    if (st.note) lines.push(`<p class="note">${esc(st.note)}</p>`);
    readout.innerHTML = lines.join("");
  }

  // Bits of m in binary, with the reason next to them: the top bits are the digits that the
  // smallest and the largest candidate share, the bottom bits are the shared remainder.
  function drawBits() {
    if (!cfg.bits || !st.cands.length) return;
    const { width = Math.floor(Math.log2(st.b)) + 1, secret = 0, bounds = false } = cfg.bits;
    const { high, low } = knownBits(st.cands, width);
    const min = st.cands[0], max = st.cands[st.cands.length - 1], found = st.cands.length === 1;
    const digit = (x, i) => Math.floor(x / 2 ** i) % 2;
    const binary = (x) => x.toString(2).padStart(width, "0");
    const row = (label, cell) => {
      let cells = "";
      for (let i = width - 1; i >= 0; i--) cells += cell(i);
      return `<div class="bit-line"><span class="bit-label">${label}</span><div class="bit-row">${cells}</div></div>`;
    };
    const rows = [];
    if (bounds && !found) {
      for (const [name, x] of [["smallest candidate", min], ["largest candidate", max]]) {
        rows.push(row(`${name}: ${x} =`, (i) => `<span class="bit ${width - 1 - i < high ? "high" : "plain"}">${digit(x, i)}</span>`));
      }
    }
    rows.push(row(found ? `<i>m</i> = ${min} =` : "<i>m</i> =", (i) => {
      const known = found ? " found" : i < low ? " low" : width - 1 - i < high ? " high" : "";
      const shown = known ? digit(min, i) : st.showSecret ? digit(st.m, i) : "?";
      return `<span class="bit${known}${i < secret ? " wanted" : ""}">${shown}</span>`;
    }));
    const facts = [];
    if (found) facts.push(`One candidate is left, so all ${width} binary digits of <i>m</i> are known.`);
    else {
      if (high) facts.push(`Every number from ${min} to ${max} starts with <b class="high">${binary(min).slice(0, high)}</b> in binary, so <i>m</i> does too.`);
      else if (bounds) facts.push(`The smallest and the largest candidate differ in their very first digit, so no leading digit of <i>m</i> is certain yet.`);
      if (low) facts.push(`Every candidate leaves the remainder ${min % 2 ** low} when divided by ${2 ** low}, so <i>m</i> ends in <b class="low">${binary(min).slice(width - low)}</b>.`);
      if (!high && !low && !bounds) facts.push(`No binary digit of <i>m</i> is certain yet.`);
      if (secret) facts.push(low >= secret ? `<b class="yes">The underlined part is complete.</b>` : `Underlined: the ${secret} bits we are after.`);
    }
    bitsBox.className = `lab-bits${bounds ? " bounds" : ""}`;
    bitsBox.innerHTML = `${rows.join("")}<p class="bit-caption">${facts.join(" ")}</p>`;
  }

  function drawLog() {
    logBox.innerHTML = st.log.map((entry) =>
      `<li><code>${esc(entry.expr)}</code> <b class="${entry.yes ? "yes" : "no"}">${entry.yes ? "YES" : "NO"}</b> <span>${entry.before} → ${entry.after}</span></li>`).join("");
    logBox.hidden = !st.log.length;
  }

  // ── Hover and drag ────────────────────────────────────────────────────────────────
  const toView = (event) => {
    const box = svg.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * W, y: ((event.clientY - box.top) / box.height) * H };
  };
  const cellOutline = (x, cls) => (geo && x >= geo.min ? `<rect class="ring ${cls}" x="${geo.x0 + (x - geo.min) * geo.cell + 0.5}" y="6" width="${Math.max(1, geo.cell - 1)}" height="26" rx="3"/>` : "");

  function hover(event) {
    const overlay = svg.querySelector(".overlay");
    const target = event.target;
    if (!overlay) return;
    const { mult, N, an, lo, hi } = st;
    let html = "", marks = "";
    if (target.dataset?.x !== undefined) {
      const x = Number(target.dataset.x), image = (x * mult.s) % N;
      const rank = an.classes.findIndex((group) => group.v === x % mult.q);
      const cls = rank < 0 ? "kx" : colour(x % mult.q, rank);
      html = `<b>x = ${x}</b>${x === st.m && st.showSecret ? " (the secret)" : ""}<br>${x} · s mod ${N} = <b>${image}</b>${image >= lo && image < hi ? " ✓ in the window" : ""}${mult.q > 1 ? `<br><span class="${cls}">≡ ${x % mult.q} (mod ${mult.q})</span>` : ""}`;
      marks = `<circle class="ring ${cls}" cx="${X(x)}" cy="${yTop}" r="7"/>${rank < 0 ? "" : `<circle class="ring ${cls}" cx="${X(image)}" cy="${laneY(rank)}" r="7"/>`}${cellOutline(x, cls)}`;
    } else if (target.dataset?.c !== undefined) {
      const rank = Number(target.dataset.c), group = an.classes[rank], run = group.runs[Number(target.dataset.r)];
      const j0 = Number(target.dataset.j0 ?? 0), j1 = Number(target.dataset.j1 ?? run.n - 1), count = j1 - j0 + 1;
      const first = run.x0 + j0 * run.d, last = run.x0 + j1 * run.d;
      const cls = colour(group.v, rank);
      const list = count <= 5 ? Array.from({ length: count }, (_, j) => first + j * run.d).join(", ") : `${first}, ${first + run.d}, … , ${last}`;
      const ends = [(first * mult.s) % N, (last * mult.s) % N].sort((a, b) => a - b);
      html = `${mult.q > 1 ? `<b class="${cls}">x ≡ ${group.v} (mod ${mult.q})</b><br>` : ""}x: ${list}${count > 1 ? ` (${count} values, ${run.d} apart)` : ""}<br>lands on ${count > 1 ? `${ends[0]} … ${ends[1]}, ${fmt(Math.abs(run.step))} apart` : ends[0]}`;
      marks = `<line class="ring ${cls}" x1="${X(first)}" x2="${Math.max(X(last), X(first) + 3)}" y1="${yTop + 11}" y2="${yTop + 11}"/>`;
      if (geo && count <= ZOOM_MAX) for (let j = j0; j <= j1; j++) marks += cellOutline(run.x0 + j * run.d, cls);
    }
    overlay.innerHTML = marks;
    tip.hidden = !html;
    if (html) {
      tip.innerHTML = html;
      const stage = svg.parentElement.getBoundingClientRect();
      tip.style.left = `${clamp(event.clientX - stage.left + 14, 0, stage.width - tip.offsetWidth - 4)}px`;
      tip.style.top = `${event.clientY - stage.top + 18}px`;
    }
  }

  let drag = null;
  svg.addEventListener("pointerdown", (event) => {
    drag = event.target.dataset?.drag ?? null;
    if (!drag) return;
    svg.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  svg.addEventListener("pointermove", (event) => {
    if (!drag) return hover(event);
    const value = clamp(Math.round(((toView(event).x - PAD_L) / LW) * st.N), 1, st.N - 1);
    if (drag === "a") st.a = Math.max(Math.min(value, st.b - 1), st.b - MAX_CANDS);
    else if (drag === "b") st.b = Math.min(Math.max(value, st.a + 1), st.a + MAX_CANDS);
    else st.m = value;
    reset();
  });
  const release = () => (drag = null);
  svg.addEventListener("pointerup", release);
  svg.addEventListener("pointercancel", release);
  svg.addEventListener("pointerleave", () => {
    tip.hidden = true;
    const overlay = svg.querySelector(".overlay");
    if (overlay) overlay.innerHTML = "";
  });

  const api = {
    get state() {
      return { N: st.N, lo: st.lo, hi: st.hi, cands: st.cands, mult: st.mult, error: st.error, hits: st.an.hits, clean: st.an.clean, questions: st.log.length, log: st.log, kd: st.kd };
    },
    /** Sets the multiplier; for labs driven by k/D + δ controls pass { k, D, delta } instead of text. */
    setMultiplier(value, animate = true) {
      if (typeof value === "string") return setExpr(value, { animate });
      Object.assign(st.kd, value);
      setExpr(formatQuery(st.kd), { animate });
    },
    /** Replaces the setup (any of N, B, interval | candidates, odd, secret, expr) and starts over. */
    load(setup) {
      const { interval, candidates, secret, B, ...rest } = setup;
      Object.assign(st, rest);
      if (interval) [st.a, st.b, st.given] = [...interval, null];
      if (candidates) st.given = candidates;
      if (secret !== undefined) st.m = secret;
      if (B) Object.assign(st, { B, lo: 2 * B, hi: 3 * B });
      reset();
    },
    ask,
    undo,
    setWindow,
    suggest: solve,
    reset,
  };

  if (st.kd && !st.expr) st.expr = formatQuery(st.kd);
  seed();
  refresh();
  return api;
}
