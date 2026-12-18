// Wires the widgets of the post: each one is a component plus (usually) a goal to reach.
import { createCells } from "./cells.js";
import { createLab } from "./lab.js";
import { bestSplit } from "./math.js";

/**
 * Builds a widget inside <figure id>. `build(body, onUpdate)` creates the component.
 *   goal            what the reader should do; `check(state)` says whether it is done.
 *                   Reaching it reveals every element with data-after="<id>" (for good) and calls
 *                   `solved(api)`; the tick goes away again when the reader leaves the solution.
 *   hints: [...]    one per click on "hint", the last one repeats. A hint is HTML, or a
 *                   function (api) => HTML that may also set up the next step (never the whole puzzle).
 *   status(state)   short progress text next to the goal
 *   player          { next(api), back(api), restart(api), more(state), started(state) }: buttons to
 *                   play, pause and step. `next` plays one step and returns how long (ms) it stays on
 *                   screen while playing; 0 means there was nothing to play.
 *   presets         [{ label, setup }] buttons that load a setup
 */
function widget(id, { goal, build, check, solved, hints, status, player, presets }) {
  const figure = document.getElementById(id);
  figure.innerHTML = `
    ${goal ? `<div class="goal"><span class="goal-mark"></span><span class="goal-text">${goal}</span>${status ? `<span class="goal-status"></span>` : ""}${hints ? `<button type="button" class="link" name="hint">hint</button>` : ""}</div>` : ""}
    ${hints ? `<p class="hint" aria-live="polite" hidden></p>` : ""}
    ${presets ? `<div class="presets">${presets.map((preset, i) => `<button type="button" data-preset="${i}">${preset.label}</button>`).join("")}</div>` : ""}
    ${player ? `<div class="presets player"><button type="button" class="primary" name="play"></button><button type="button" name="back">◀ previous step</button><button type="button" name="next">next step ▶</button><button type="button" name="restart">start over</button></div>` : ""}
    <div class="widget-body"></div>`;
  const statusBox = figure.querySelector(".goal-status");
  const button = (name) => figure.querySelector(`[name="${name}"]`);
  let timer = 0; // the pending step while playing
  const syncPlayer = (state) => {
    button("play").textContent = timer ? "⏸ pause" : "▶ play";
    button("play").disabled = button("next").disabled = !player.more(state);
    button("back").disabled = button("restart").disabled = !player.started(state);
  };
  const onUpdate = (api) => {
    if (statusBox) statusBox.textContent = status(api.state);
    if (player) syncPlayer(api.state);
    if (!check) return;
    const done = Boolean(check(api.state));
    if (done === figure.classList.contains("solved")) return;
    figure.classList.toggle("solved", done);
    if (!done) return;
    for (const node of document.querySelectorAll(`[data-after="${id}"]`)) node.classList.add("revealed");
    // Deferred: the component may still be inside its constructor, before `api` exists here.
    if (solved) queueMicrotask(() => solved(api));
  };
  const api = build(figure.querySelector(".widget-body"), onUpdate);
  let asked = 0;
  figure.querySelector('[name="hint"]')?.addEventListener("click", () => {
    const hint = hints[Math.min(asked++, hints.length - 1)];
    const box = figure.querySelector(".hint");
    box.innerHTML = typeof hint === "function" ? hint(api) : hint;
    box.hidden = false;
  });
  const advance = () => {
    timer = 0;
    const shown = player.more(api.state) && player.next(api);
    if (shown && player.more(api.state)) timer = setTimeout(advance, shown);
    syncPlayer(api.state);
  };
  figure.querySelector(".player")?.addEventListener("click", ({ target: { name } }) => {
    if (!name) return;
    const playing = timer;
    clearTimeout(timer); // every button pauses first
    timer = 0;
    if (name === "play" && !playing) return advance();
    if (name === "next" || name === "back" || name === "restart") player[name](api);
    syncPlayer(api.state);
  });
  figure.querySelector("[data-preset]")?.parentElement.addEventListener("click", (event) => {
    const preset = presets[event.target.dataset.preset];
    if (preset) api.load(preset.setup);
  });
  return api;
}

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const left = ({ cands }) => `${cands.length} left`;
/** All candidates share their remainder mod D: that many low bits of m are known. */
const agree = (cands, D) => cands.every((x) => x % D === cands[0] % D);
const ASK = "Now press <b>Ask the oracle</b>.";

// ── Part 1: the secret, visible ───────────────────────────────────────────────────────
widget("w-point", {
  goal: "With <i>s</i> = 1 the secret <i>m</i> = 19 sits in the window. Drag the slider to find another <i>s</i> that puts it there.",
  build: (body, onUpdate) => createLab(body, {
    N: 97, B: 8, candidates: [19], secret: 19, showSecret: true, zoom: false, lanes: 1,
    controls: ["slider"], slider: { min: 1, max: 96 }, onUpdate,
    readout: ({ mult, hits }) => `<p><i>m</i> · <i>s</i> = 19 · ${mult.s} = ${19 * mult.s}, and ${19 * mult.s} mod 97 = <b class="${hits ? "yes" : "no"}">${(19 * mult.s) % 97}</b>. The oracle would say <b class="${hits ? "yes" : "no"}">${hits ? "YES" : "NO"}</b>.</p>`,
  }),
  check: ({ mult, hits }) => mult.s !== 1 && hits === 1,
  hints: [
    "Each step of <i>s</i> moves the dot 19 further. At <i>s</i> = 5 it sits at 95, right before the end of the line at 97. Where does one more step take it?",
    (api) => {
      api.setMultiplier("6");
      return "19 · 6 = 114. That is 17 past the end of the line, so the dot wraps around to 17: inside the window.";
    },
  ],
});

// ── Part 2: classic narrowing ─────────────────────────────────────────────────────────
// The reader does the coarse cuts the slider can reach; the second box plays the fine ones.
// The secret is chosen so that the hinted route keeps the candidates in one interval: the leading
// digits that the smallest and the largest candidate share then grow question by question.
const CLASSIC = { N: 10007, B: 625, secret: 1431, lanes: 1, bits: { width: 11, bounds: true } };
const CLASSIC_GOAL = 40, SLIDER_MAX = 80;

/** Where the hinted route leaves the reader: what the second box shows until they get there themselves. */
function hintedRoute() {
  const inWindow = (x, s) => (x * s) % CLASSIC.N >= 2 * CLASSIC.B && (x * s) % CLASSIC.N < 3 * CLASSIC.B;
  let cands = range(2 * CLASSIC.B, 3 * CLASSIC.B - 1);
  while (cands.length > CLASSIC_GOAL) {
    const { s } = bestSplit(cands, CLASSIC.N, 2 * CLASSIC.B, 3 * CLASSIC.B, SLIDER_MAX);
    const answer = inWindow(CLASSIC.secret, s);
    cands = cands.filter((x) => inWindow(x, s) === answer);
  }
  return cands;
}

widget("w-classic", {
  goal: `Shrink the list to ${CLASSIC_GOAL} candidates or fewer: pick a multiplier, ask the oracle, repeat.`,
  status: left,
  build: (body, onUpdate) => createLab(body, {
    ...CLASSIC, interval: [1250, 1874], expr: "7",
    controls: ["slider", "ask", "undo", "reveal"], slider: { min: 1, max: SLIDER_MAX }, onUpdate,
  }),
  check: ({ cands }) => cands.length <= CLASSIC_GOAL,
  solved: (api) => finish.load({ candidates: api.state.cands, expr: "1" }),
  hints: [
    (api) => {
      const { cands, N, lo, hi } = api.state;
      if (cands.length <= CLASSIC_GOAL) return "You are there. The box below takes over.";
      const { s, rest } = bestSplit(cands, N, lo, hi, SLIDER_MAX);
      if (!rest) return "No multiplier on this slider can split what is left. Press <b>undo</b> and try another route.";
      api.setMultiplier(String(s));
      return `Try <i>s</i> = ${s}: it is the most even split this slider has, ${rest} candidates against ${cands.length - rest}. ${ASK}`;
    },
  ],
});

// A step is half a question: load the next multiplier, or ask the oracle about it. Which half
// comes next shows in the picture: only a multiplier that has not been asked yet splits the
// candidates, because after an answer they all sit on the same side of it.
const splits = ({ cands, hits }) => hits > 0 && hits < cands.length;
const finish = widget("w-finish", {
  goal: "Press play, or go step by step, and watch the multipliers.",
  status: left,
  player: {
    more: ({ cands }) => cands.length > 1,
    started: (state) => state.questions > 0 || splits(state),
    next: (api) => {
      const { state } = api;
      if (splits(state)) {
        api.ask();
        return 3400; // the way back takes 2300 of it
      }
      const { s, rest } = bestSplit(state.cands, state.N, state.lo, state.hi, 1000, true);
      if (!rest) return 0;
      api.setMultiplier(String(s));
      return 3400; // the animation takes 1850 of it
    },
    back: (api) => {
      const { state } = api;
      if (splits(state)) api.setMultiplier(state.log.at(-1)?.expr ?? "1", false);
      else api.undo();
    },
    restart: (api) => api.load({ expr: "1" }),
  },
  build: (body, onUpdate) => createLab(body, {
    ...CLASSIC, candidates: hintedRoute(), controls: ["value", "reveal"], onUpdate,
  }),
  check: ({ cands }) => cands.length === 1,
});

// ── Part 3: stretching ────────────────────────────────────────────────────────────────
widget("w-stretch", {
  goal: "Land the whole interval inside the window.",
  presets: [
    { label: "a narrow interval: 100 to 140", setup: { interval: [100, 140], expr: "1" } },
    { label: "a wider one: 100 to 170", setup: { interval: [100, 170], expr: "1" } },
    { label: "a narrow one far away: 20 to 28", setup: { interval: [20, 28], expr: "1" } },
  ],
  build: (body, onUpdate) => createLab(body, {
    N: 10007, B: 625, interval: [100, 140], secret: 123, lanes: 1,
    controls: ["slider", "replay"], slider: { min: 1, max: 80 }, onUpdate,
    readout: ({ mult, cands, hits }) => {
      const width = cands[cands.length - 1] - cands[0];
      return `<p>The interval was ${width} wide. Times ${mult.s}, it is <b>${width * mult.s}</b> wide; the window is 625 wide. <b class="${hits === cands.length ? "yes" : "no"}">${hits} of ${cands.length}</b> candidates are inside.</p>`;
    },
  }),
  check: ({ cands, hits }) => hits === cands.length,
  hints: [
    "Start with the narrow interval. It begins at 100 and the window begins at 1250: roughly how many times does 100 go into 1250?",
    (api) => {
      api.load({ interval: [100, 140], expr: "1" });
      api.setMultiplier("13");
      return "Times 13, the interval runs from 1300 to 1820. It is 520 wide now, which just fits the 625-wide window.";
    },
  ],
});

// ── Part 4: dividing sorts by remainder ───────────────────────────────────────────────
const blocks = (slots, groups) => {
  const order = [];
  slots.forEach((slot, x) => (order[slot] = x % groups));
  return order.filter((group, i) => i && group !== order[i - 1]).length + 1;
};
widget("w-sort", {
  goal: "Find the <i>s</i> that sorts the tokens: all even numbers on the left, all odd ones on the right.",
  build: (body, onUpdate) => createCells(body, { N: 11, groups: 2, controls: "s", onUpdate }),
  check: ({ slots }) => blocks(slots, 2) === 2,
  hints: [
    "You are looking for a number that behaves like one half: <i>s</i> × 2 should come out as 1. On this line 12 is the same as 1, because 12 is one step past the end.",
    (api) => {
      api.set({ s: 6 });
      return "6 × 2 = 12, and 12 is 1 on this line. So 6 is one half.";
    },
  ],
});
widget("w-sort3", {
  goal: "Now sort them by their remainder mod 3, into three tidy blocks.",
  build: (body, onUpdate) => createCells(body, { N: 11, groups: 3, controls: "s", onUpdate }),
  check: ({ slots }) => blocks(slots, 3) === 3,
  hints: [
    "This time you need one third: <i>s</i> × 3 should come out as 1, which on this line is also 12.",
    (api) => {
      api.set({ s: 4 });
      return "4 × 3 = 12, and 12 is 1 on this line. So 4 is one third.";
    },
  ],
});
widget("w-divide", {
  build: (body) => createCells(body, { N: 13, groups: 2, s: 7, controls: "divide", divisors: [2, 3, 4, 5, 6] }),
});

// ── Parts 5 to 9: one example, read bit by bit ────────────────────────────────────────
// 96 candidates on the line of part 2. The hidden m = 1779 fixes every answer, so each
// widget starts where the previous one ends: all, then the odd ones, then those ≡ 3 (mod 4).
const BAR = { N: 10007, B: 625, secret: 1779, bits: { width: 11 } };
const ALL = range(1731, 1826);
const sharing = (D) => ALL.filter((x) => x % D === BAR.secret % D);

widget("w-wish", {
  goal: "Slide the window to a place where it catches one whole group and nothing of the other.",
  build: (body, onUpdate) => createLab(body, {
    ...BAR, bits: null, candidates: ALL, expr: "1/2", lanes: 2, controls: ["window", "replay", "labels"], onUpdate,
  }),
  check: ({ clean }) => clean !== null,
  hints: [
    "Dividing by 2 dropped the even candidates around 890 and the odd ones around 5,890. Put the window over either of them.",
    (api) => {
      api.setWindow(600);
      return "Here the window holds all 48 even candidates and not a single odd one.";
    },
  ],
});

widget("w-nudge", {
  goal: "Pick <i>δ</i> so that one whole group is in the window and the other one is completely outside. Then ask the oracle.",
  build: (body, onUpdate) => createLab(body, {
    ...BAR, candidates: ALL, lanes: 2, askClean: true,
    controls: ["kd", "ask", "replay", "undo", "labels"], kd: { D: 2, fixedK: true, deltaMax: 12 }, onUpdate,
  }),
  check: ({ cands, questions }) => questions > 0 && agree(cands, 2),
  hints: [
    "Every notch of <i>δ</i> pushes each candidate about 1,800 steps to the right (its own value, once more). Whatever passes the right end wraps around to the left. Follow the even group: it starts near 890.",
    (api) => {
      api.setMultiplier({ delta: 6 });
      return `<i>δ</i> = 6 carries the even group once around the line and into the window. ${ASK}`;
    },
  ],
});

widget("w-mod4", {
  goal: "Same game with 1/4 + <i>δ</i>: one whole group in the window, the other one outside. Then ask.",
  build: (body, onUpdate) => createLab(body, {
    ...BAR, candidates: sharing(2), lanes: 2, askClean: true,
    controls: ["kd", "ask", "replay", "undo", "labels"], kd: { D: 4, fixedK: true, deltaMax: 12 }, onUpdate,
  }),
  check: ({ cands, questions }) => questions > 0 && agree(cands, 4),
  hints: [
    "There are again two groups: the candidates with remainder 1 and those with remainder 3 when divided by 4. This time a small <i>δ</i> is enough.",
    (api) => {
      api.setMultiplier({ delta: 2 });
      return `<i>δ</i> = 2 brings the group with remainder 3 into the window. ${ASK}`;
    },
  ],
});

widget("w-mod8", {
  goal: "Once more with 1/8 + <i>δ</i>: push a group into the window. Does it fit?",
  build: (body, onUpdate) => createLab(body, {
    ...BAR, candidates: sharing(4), lanes: 2,
    controls: ["kd", "replay", "labels"], kd: { D: 8, fixedK: true, deltaMax: 12 }, onUpdate,
  }),
  check: ({ hits }) => hits > 0,
  hints: [
    (api) => {
      api.setMultiplier({ delta: 7 });
      return "<i>δ</i> = 7 is the first push that reaches the window. Look at how wide the group has become on the way.";
    },
  ],
});

widget("w-aim", {
  goal: "Now with both knobs: one whole group in the window, the other one outside. Then ask.",
  build: (body, onUpdate) => createLab(body, {
    ...BAR, candidates: sharing(4), lanes: 2, askClean: true,
    controls: ["kd", "ask", "replay", "undo", "labels"], kd: { D: 8, deltaMax: 6 }, onUpdate,
  }),
  check: ({ cands, questions }) => questions > 0 && agree(cands, 8),
  hints: [
    "Leave <i>δ</i> at 0 and step through <i>k</i>. The groups jump to new places and stay narrow. Look for a <i>k</i> that leaves a group a short push before the window, and remember that the right end of the line connects to the left end.",
    (api) => {
      api.setMultiplier({ k: 5, delta: 0 });
      return "<i>k</i> = 5 parks a group at the far right end of the line. A small push will carry it around the corner.";
    },
    (api) => {
      api.setMultiplier({ k: 5, delta: 1 });
      return `5/8 + 1: the whole group is in the window, stretched by a factor of only 1.6. ${ASK}`;
    },
  ],
});

widget("w-loop", {
  goal: "Read <i>m</i> from the bottom: press <b>Suggest a question</b>, then <b>Ask the oracle</b>, until one candidate is left.",
  status: left,
  build: (body, onUpdate) => createLab(body, {
    ...BAR, candidates: ALL, secret: 1801, expr: "1", lanes: 2, bits: { width: 11, secret: 4 },
    controls: ["expr", "solve", "ask", "replay", "undo", "labels", "reveal"], onUpdate,
  }),
  check: ({ cands }) => cands.length === 1,
  hints: [
    (api) => {
      if (api.state.cands.length < 2) return "Done: one candidate is left.";
      api.suggest();
      return `A question is loaded: the note under the line says what it asks. ${ASK}`;
    },
  ],
});

// ── Part 10: the lab ──────────────────────────────────────────────────────────────────
widget("w-lab", {
  presets: [
    { label: "the bottom-up example", setup: { N: 10007, B: 625, interval: [1731, 1826], odd: false, secret: 1779, expr: "1/2" } },
    { label: "the classic start", setup: { N: 10007, B: 625, interval: [1250, 1874], odd: false, secret: CLASSIC.secret, expr: "7" } },
    { label: "a big line", setup: { N: 1000003, B: 62500, interval: [12001, 14999], odd: true, secret: 13337, expr: "1/4" } },
    { label: "a small line", setup: { N: 211, B: 13, interval: [3, 20], odd: false, secret: 11, expr: "1/3" } },
  ],
  build: (body) => createLab(body, {
    N: 10007, B: 625, interval: [1731, 1826], secret: 1779, expr: "1/2", lanes: 8, bits: { secret: 4 }, handles: true,
    controls: ["setup", "expr", "ask", "solve", "replay", "undo", "labels", "reveal"],
  }),
});
