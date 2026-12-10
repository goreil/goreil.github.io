// Diagram definitions for Deck.diagram(). Coordinates are in each SVG's own viewBox.

// ── C. Bleichenbacher intro, refactored from 01_intro.py (BleichenbacherIntro) ──────────
// Same ten steps as the Manim sections (number_line … secret_message), so the JS version
// and the click-through video version can be compared click for click.
(() => {
  const svg = document.getElementById("rb-intro-js");
  if (!svg) return;

  const LEFT = 200, WIDTH = 1520, Y = 520, H = 70;
  const P = (frac) => LEFT + frac * WIDTH; // fraction of [0, N] -> x
  const W = (frac) => frac * WIDTH;
  const ORACLE = [0.65, 0.82];

  const box = (cls) => ({ tag: "rect", class: `box ${cls}`, y: Y - H / 2, height: H, rx: 6, x: 0, width: 0, opacity: 0, "stroke-width": 4 });
  const label = (cls, y, text) => ({ tag: "text", class: cls, y, x: 0, text, opacity: 0, "text-anchor": "middle", "font-size": 44 });

  const elements = {
    axis: { tag: "line", class: "axis", x1: LEFT, x2: LEFT, y1: Y, y2: Y },
    zero: { ...label("it c-yellow", Y + 85, "0"), x: LEFT },
    n: { ...label("it c-yellow", Y + 85, "N"), x: LEFT + WIDTH },
    oracle: { ...box("c-mauve"), x: P(ORACLE[0]), width: W(ORACLE[1] - ORACLE[0]) },
    twoB: { ...label("it c-mauve", Y - 60, "2B"), x: P(ORACLE[0]) },
    threeB: { ...label("it c-mauve", Y - 60, "3B"), x: P(ORACLE[1]) },
    iv: { ...box("c-blue"), x: P(0.1), width: W(0.2) },
    labA: { ...label("it c-blue", Y + 85, "a"), x: P(0.1) },
    labB: { ...label("it c-blue", Y + 85, "b"), x: P(0.3) },
    red: { ...box("c-red"), x: P(0.6), width: W(0.05) },
    green: { ...box("c-green"), x: P(0.65), width: W(0.12) },
    inte: { ...label("c-red", Y + 12, "inte"), x: P(0.625), "font-size": 30 },
    val: { ...label("c-green", Y + 12, "val"), x: P(0.71), "font-size": 30 },
    arrow: { tag: "line", class: "arrow", arrow: true, x1: 0, x2: 0, y1: 0, y2: 0, opacity: 0 },
    times: { ...label("it c-teal", 0, "× s"), "font-size": 40 },
    check: { ...label("c-green", 300, "✓"), x: 960, "font-size": 110 },
    secret: { ...box("c-peach"), x: P(0.155), width: W(0.01) },
    dot: { tag: "circle", class: "c-peach", cx: P(0.16), cy: Y, r: 0 },
    m: { ...label("it c-peach", Y - 60, "m"), x: P(0.16) },
  };

  const interval = (a, b, prime = "") => ({
    iv: { x: P(a), width: W(b - a) },
    labA: { x: P(a), text: "a" + prime },
    labB: { x: P(b), text: "b" + prime },
  });
  const intervalOpacity = (opacity) => ({ iv: { opacity }, labA: { opacity }, labB: { opacity } });
  const splitOpacity = (opacity) => ({ red: { opacity }, green: { opacity }, inte: { opacity }, val: { opacity } });
  const arrowOpacity = (opacity) => ({ arrow: { opacity }, times: { opacity } });
  // Places the (hidden) "× s" arrow at `from`, pointing nowhere yet; `y` is above or below the line.
  const arrowAt = (from, to, y) => ({
    ms: 0,
    arrow: { x1: P(from) + 12, x2: P(from) + 12, y1: y, y2: y },
    times: { x: (P(from) + P(to)) / 2, y: y < Y ? y - 22 : y + 52 },
  });
  const arrowGrow = (to) => ({ arrow: { x2: P(to) - 16, opacity: 1 }, times: { opacity: 1 } });
  const pulse = (id) => [{ [id]: { "stroke-width": 14 }, ms: 300 }, { [id]: { "stroke-width": 4 }, ms: 300, hold: 500 }];

  // One shift → query → "yes" round of the convergence loop.
  const round = ([a, b, shiftedA, shiftedB]) => [
    { ms: 0, ...interval(a, b), green: { x: P(Math.max(shiftedA, ORACLE[0])), width: W(Math.min(shiftedB, ORACLE[1]) - Math.max(shiftedA, ORACLE[0])) } },
    arrowAt(b, shiftedA, Y + 130),
    { ...intervalOpacity(1), ms: 400 },
    { ...arrowGrow(shiftedA), ms: 400 },
    { ...interval(shiftedA, shiftedB, "′"), ms: 600 },
    { green: { opacity: 1 }, check: { opacity: 1 }, ms: 400, hold: 500 },
  ];
  const clearRound = { ...intervalOpacity(0), ...arrowOpacity(0), green: { opacity: 0 }, check: { opacity: 0 }, ms: 400 };
  const rounds = [[0.08, 0.24, 0.58, 0.74], [0.12, 0.2, 0.62, 0.7], [0.14, 0.18, 0.64, 0.68]];

  Deck.diagram(svg, {
    elements,
    steps: [
      // 0 number_line
      { axis: { x2: LEFT + WIDTH }, zero: { opacity: 1 }, n: { opacity: 1 } },
      // 1 interval
      intervalOpacity(1),
      // 2 malleability: multiplying by s moves the interval
      [arrowAt(0.3, 0.4, Y - 80), arrowGrow(0.4), { ...interval(0.4, 0.6, "′"), hold: 1500 }, arrowOpacity(0)],
      // 3 oracle_range
      [interval(0.08, 0.25), { oracle: { opacity: 1 }, twoB: { opacity: 1 }, threeB: { opacity: 1 } }],
      // 4 query_oracle: choose s so the interval lands on the oracle range
      [arrowAt(0.25, 0.6, Y + 130), arrowGrow(0.6), { ...interval(0.6, 0.77, "′"), hold: 1200 }, arrowOpacity(0)],
      // 5 split_interval
      { ...intervalOpacity(0), ...splitOpacity(1) },
      // 6 oracle_yes: the message is in the overlap
      [...pulse("green"), { ms: 0, ...interval(0.12, 0.22) }, { ...splitOpacity(0), ...intervalOpacity(1) }],
      // 7 oracle_no: the message is in the rest
      [{ ...intervalOpacity(0), ...splitOpacity(1) }, ...pulse("red"), { ms: 0, ...interval(0.08, 0.14) }, { ...splitOpacity(0), ...intervalOpacity(1) }],
      // 8 convergence: three rounds, each roughly halving the interval
      [{ ...intervalOpacity(0), ms: 400 }, ...round(rounds[0]), clearRound, ...round(rounds[1]), clearRound, ...round(rounds[2])],
      // 9 secret_message
      [clearRound, { secret: { opacity: 1 }, dot: { r: 16 }, m: { opacity: 1 } }],
    ],
  });
})();

// ── B. StackWarp: turning an rsp shift into getuid() == 0 ───────────────────────────────
(() => {
  const svg = document.getElementById("stackwarp-stack");
  if (!svg) return;

  const CELL_X = 150, CELL_W = 380, CELL_H = 110, TOP = 170;
  const rowY = (row) => TOP + row * CELL_H + CELL_H / 2; // centre of stack slot `row`
  const cell = (row, text, cls = "") => ({
    [`cell${row}`]: { tag: "rect", class: `slot ${cls}`, x: CELL_X, y: TOP + row * CELL_H, width: CELL_W, height: CELL_H },
    [`value${row}`]: { tag: "text", class: `mono ${cls}`, x: CELL_X + CELL_W / 2, y: rowY(row) + 16, text, "text-anchor": "middle", "font-size": 46 },
  });

  Deck.diagram(svg, {
    elements: {
      ...cell(0, "…", "faded"),
      ...cell(1, "0"),
      ...cell(2, "1000"),
      ...cell(3, "…", "faded"),
      rsp: { tag: "line", class: "arrow", arrow: true, x1: 760, x2: CELL_X + CELL_W + 26, y1: rowY(2), y2: rowY(2) },
      rspLabel: { tag: "text", class: "mono c-teal", x: 780, y: rowY(2) + 14, text: "rsp", "font-size": 42 },
      rax: { tag: "text", class: "mono", x: CELL_X + CELL_W / 2, y: 720, text: "rax = ?", "text-anchor": "middle", "font-size": 52 },
      caption: { tag: "text", class: "caption", x: 30, y: 90, text: "after getuid(): the result 1000 waits on the stack", "font-size": 36 },
    },
    steps: [
      {},
      { rsp: { y1: rowY(1), y2: rowY(1) }, rspLabel: { y: rowY(1) + 14 }, caption: { text: "fault: shift rsp to a slot that always holds 0" } },
      { rsp: { y1: rowY(2), y2: rowY(2) }, rspLabel: { y: rowY(2) + 14 }, rax: { text: "rax = 0", class: "mono c-green" }, caption: { text: "pop rax loads 0: getuid() says we are root" } },
      { rsp: { y1: rowY(3), y2: rowY(3) }, rspLabel: { y: rowY(3) + 14 }, caption: { text: "fault: shift rsp back, control flow untouched" } },
    ],
  });
})();

// ── C. Shared pieces for the N = 11 toy examples (03_bottom_up.py) ──────────────────────
const Toy = (() => {
  const N = 11, INV2 = 6; // 2^-1 mod 11
  const CELL_W = 120, CELL_H = 90, PITCH = 130, LEFT = 250;
  const cellX = (i) => LEFT + i * PITCH;
  const centre = (i, y) => ({ cx: cellX(i) + CELL_W / 2, cy: y + CELL_H / 2 });
  const colour = (v) => (v % 2 === 0 ? "c-teal" : "c-maroon"); // even / odd candidates

  // Row of cells 0 … N-1. Ids are `${prefix}${i}` (box) and `${prefix}n${i}` (number).
  const row = (prefix, y) => {
    const elements = {};
    for (let i = 0; i < N; i++) {
      elements[`${prefix}${i}`] = { tag: "rect", class: "cell", x: cellX(i), y, width: CELL_W, height: CELL_H, rx: 12, opacity: 0 };
      elements[`${prefix}n${i}`] = { tag: "text", class: "plain", x: cellX(i) + CELL_W / 2, y: y + 60, text: String(i), "text-anchor": "middle", "font-size": 40, opacity: 0 };
    }
    return elements;
  };
  const rowOpacity = (prefix, opacity) => {
    const change = {};
    for (let i = 0; i < N; i++) change[`${prefix}${i}`] = change[`${prefix}n${i}`] = { opacity };
    return change;
  };
  const mark = (prefix, i, cls) => ({ [`${prefix}${i}`]: { class: `cell on ${cls}`, opacity: 1 }, [`${prefix}n${i}`]: { opacity: 1 } });
  const unmark = (prefix, i) => ({ [`${prefix}${i}`]: { class: "cell" } });
  const text = (cls, x, y, content, size = 48) => ({ tag: "text", class: cls, x, y, text: content, "text-anchor": "middle", "font-size": size, opacity: 0 });
  const dot = (cls) => ({ tag: "circle", class: cls, cx: 0, cy: 0, r: 26, opacity: 0 });
  const hideAll = (elements, keep = []) => {
    const change = {};
    for (const id in elements) if (!keep.includes(id)) change[id] = { opacity: 0 };
    return change;
  };

  return { N, INV2, CELL_W, CELL_H, cellX, centre, colour, row, rowOpacity, mark, unmark, text, dot, hideAll };
})();

// ── C. ModuloGroupsDemo: multiplying by 2^-1 sorts even and odd values into two halves ──
(() => {
  const svg = document.getElementById("rb-modulo-groups");
  if (!svg) return;
  const { N, INV2, cellX, centre, colour, row, rowOpacity, mark, text, dot, hideAll } = Toy;
  const TOP = 300, BOTTOM = 640, EVEN_X = 620, ODD_X = 1300;
  const image = (v) => (v * INV2) % N;

  const table = {
    setup: text("plain", 960, 150, "N = 11,   2⁻¹ ≡ 6  (mod 11)", 60),
    evenHead: text("c-teal", EVEN_X, 290, "even"),
    oddHead: text("c-maroon", ODD_X, 290, "odd"),
    evenResults: text("c-teal", EVEN_X, 900, "results: 0, 1, 2, 3, 4, 5", 44),
    oddResults: text("c-maroon", ODD_X, 900, "results: 6, 7, 8, 9, 10", 44),
  };
  for (let v = 0; v < N; v++) {
    table[`eq${v}`] = text(`mono ${colour(v)}`, v % 2 ? ODD_X : EVEN_X, 380 + Math.floor(v / 2) * 80, `${v} × 6 = ${image(v)}`, 52);
  }

  const brace = (from, to, cls) => {
    const x1 = cellX(from), x2 = cellX(to) + Toy.CELL_W, mid = (x1 + x2) / 2, y = BOTTOM + Toy.CELL_H + 14;
    return { tag: "path", class: `brace ${cls}`, opacity: 0, d: `M${x1} ${y} q0 24 24 24 H${mid - 24} q24 0 24 24 q0 -24 24 -24 H${x2 - 24} q24 0 24 -24` };
  };
  const lines = {
    map: text("plain", 960, 150, "v  ↦  v × 6  mod 11", 60),
    ...row("top", TOP),
    ...row("bot", BOTTOM),
    topLabel: { ...text("it muted", 170, TOP + 62, "v", 52) },
    botLabel: { ...text("it muted", 150, BOTTOM + 62, "v · 6", 52) },
    step: text("mono", 960, 545, "", 56),
    evenBrace: brace(0, 5, "c-teal"),
    oddBrace: brace(6, 10, "c-maroon"),
    evenLabel: text("c-teal", (cellX(0) + cellX(5) + Toy.CELL_W) / 2, 860, "even  →  [0, 5]", 44),
    oddLabel: text("c-maroon", (cellX(6) + cellX(10) + Toy.CELL_W) / 2, 860, "odd  →  [6, 10]", 44),
  };
  for (let v = 0; v < N; v++) lines[`dot${v}`] = dot(colour(v));

  // v leaves the top row and lands on v × 6 in the bottom row.
  const launch = (v) => ({ ms: 0, [`dot${v}`]: centre(v, TOP) });
  const lift = (v) => ({ ...mark("top", v, colour(v)), [`dot${v}`]: { opacity: 1 } });
  const fly = (v) => ({ [`dot${v}`]: centre(image(v), BOTTOM) });
  const land = (v) => ({ ...mark("bot", image(v), colour(v)), [`dot${v}`]: { opacity: 0 } });
  const example = (v) => [
    { ...launch(v), step: { text: `${v} × 6 = ${image(v)}`, class: `mono ${colour(v)}` } },
    { ...lift(v), step: { opacity: 1 }, ms: 400 },
    fly(v),
    { ...land(v), ms: 200, hold: 300 },
  ];
  const rest = [3, 4, 5, 6, 7, 8, 9, 10];

  Deck.diagram(svg, {
    elements: { ...table, ...lines },
    steps: [
      // 0 equation_table
      [
        { setup: { opacity: 1 } },
        { evenHead: { opacity: 1 }, oddHead: { opacity: 1 }, ms: 300 },
        ...[0, 2, 4, 6, 8, 10].map((v) => ({ [`eq${v}`]: { opacity: 1 }, ...(v + 1 < N ? { [`eq${v + 1}`]: { opacity: 1 } } : {}), ms: 350 })),
        { evenResults: { opacity: 1 }, oddResults: { opacity: 1 }, hold: 300 },
      ],
      // 1 number_lines
      [hideAll(table), { map: { opacity: 1 }, topLabel: { opacity: 1 }, botLabel: { opacity: 1 }, ...rowOpacity("top", 1), ...rowOpacity("bot", 0.3) }],
      // 2-4 example_v_0 … example_v_2
      example(0),
      example(1),
      example(2),
      // 5 remaining_values: 3 … 10, one after the other
      [
        Object.assign({ ms: 0 }, ...rest.map(launch)),
        Object.assign({ step: { opacity: 0 }, ms: 400 }, ...rest.map(lift)),
        ...rest.map((v, i) => ({ ...fly(v), ...(i ? land(rest[i - 1]) : {}), ms: 320 })),
        { ...land(10), ms: 200 },
      ],
      // 6 grouped_halves
      { evenBrace: { opacity: 1 }, oddBrace: { opacity: 1 }, evenLabel: { opacity: 1 }, oddLabel: { opacity: 1 } },
    ],
  });
})();

// ── C. BottomUpShiftDemo: the split alone misses the oracle; the shift δ moves it in ────
(() => {
  const svg = document.getElementById("rb-shift");
  if (!svg) return;
  const { cellX, centre, row, rowOpacity, mark, unmark, text, dot, hideAll, CELL_W } = Toy;
  const TOP = 220, BOTTOM = 600, ORACLE = 7, LEFT_X = 560, RIGHT_X = 1360;

  const elements = {
    ...row("top", TOP),
    oddGuess: text("it c-maroon", cellX(1) + CELL_W / 2, TOP - 24, "m?", 40),
    evenGuess: text("it c-teal", cellX(2) + CELL_W / 2, TOP - 24, "m?", 40),
    oddEq: text("mono c-maroon", LEFT_X, 470, "1 × 6 = 6", 56),
    evenEq: text("mono c-teal", RIGHT_X, 470, "2 × 6 = 1", 56),
    oracle: { tag: "rect", class: "box c-mauve", x: cellX(ORACLE) - 8, y: BOTTOM - 8, width: CELL_W + 16, height: Toy.CELL_H + 16, rx: 16, opacity: 0, "stroke-width": 4 },
    oracleLabel: text("c-mauve", cellX(ORACLE) + CELL_W / 2, BOTTOM + 150, "oracle", 40),
    ...row("bot", BOTTOM),
    shift: { tag: "line", class: "arrow", arrow: true, x1: 0, x2: 0, y1: BOTTOM - 40, y2: BOTTOM - 40, opacity: 0 },
    shiftLabel: text("it c-teal", (cellX(1) + cellX(5) + CELL_W) / 2, BOTTOM - 60, "+ δ", 44),
    oddDot: dot("c-maroon"),
    evenDot: dot("c-teal"),
    miss: text("c-red", 960, 930, "✗", 120),
    hit: text("c-green", 960, 930, "✓", 120),
    yes: text("c-green", 960, 480, "YES  ⇒  m = 1  (odd)", 72),
    no: text("c-red", 960, 620, "NO  ⇒  m = 2  (even)", 72),
  };
  const dots = (opacity) => ({ oddDot: { opacity }, evenDot: { opacity } });

  Deck.diagram(svg, {
    elements,
    steps: [
      // 0 candidates: the message is 1 or 2
      { ...rowOpacity("top", 1), ...mark("top", 1, "c-maroon"), ...mark("top", 2, "c-teal"), oddGuess: { opacity: 1 }, evenGuess: { opacity: 1 } },
      // 1 without_shift: × 6 sends them to 6 and 1, the oracle sits at 7
      [
        { oddEq: { opacity: 1 }, evenEq: { opacity: 1 } },
        { ms: 0, oddDot: centre(1, TOP), evenDot: centre(2, TOP) },
        { ...rowOpacity("bot", 1), oracle: { opacity: 1 }, oracleLabel: { opacity: 1 }, ...dots(1), ms: 400 },
        { oddDot: centre(6, BOTTOM), evenDot: centre(1, BOTTOM), ms: 800 },
        { ...mark("bot", 6, "c-maroon"), ...mark("bot", 1, "c-teal"), ...dots(0), ms: 200 },
        { miss: { opacity: 1 }, ms: 400 },
      ],
      // 2 split_with_inverse: keep the split, drop the verdict
      { miss: { opacity: 0 } },
      // 3 add_shift: the same query also adds m · δ
      [
        { ms: 0, oddEq: { text: "6 + 1 = 7" }, evenEq: { text: "1 + 2 = 3" }, shift: { x1: cellX(1) + CELL_W / 2, x2: cellX(1) + CELL_W / 2 }, oddDot: centre(6, BOTTOM), evenDot: centre(1, BOTTOM) },
        { shift: { x2: cellX(5) + CELL_W / 2, opacity: 1 }, shiftLabel: { opacity: 1 }, ms: 400 },
        { ...unmark("bot", 6), ...unmark("bot", 1), ...dots(1), ms: 200 },
        { oddDot: centre(7, BOTTOM), evenDot: centre(3, BOTTOM), ms: 800 },
        { ...mark("bot", 7, "c-green"), ...mark("bot", 3, "c-teal"), ...dots(0), ms: 200 },
        { hit: { opacity: 1 }, ms: 400 },
      ],
      // 4 recovered_bit
      [{ ...hideAll(elements), ms: 500 }, { yes: { opacity: 1 }, ms: 400 }, { no: { opacity: 1 }, ms: 400 }],
    ],
  });
})();
