// Deck runtime: click-driven steppers, tweened SVG diagrams, theme toggle.
// Everything is plain script (no modules, no fetch) so index.html works when opened from file://.

const Deck = (() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const steppers = new Map(); // host element -> show(index, { animate })

  // ── Steppers ──────────────────────────────────────────────────────
  // A stepper turns one element into `count` click-through steps. It adds count-1 hidden
  // reveal.js fragments, so the normal next/previous keys (and the speaker view) drive it.
  // show(i, { animate }) is called with animate=false when a step is entered backwards.
  function steps(host, count, show) {
    for (let i = 1; i < count; i++) {
      const marker = document.createElement("span");
      marker.className = "fragment step-marker";
      marker.dataset.step = i;
      host.appendChild(marker);
    }
    steppers.set(host, show);
  }

  function enterSlide(slide) {
    if (slide.querySelector("video[data-play-on-advance]")) Reveal.navigateFragment(-1);
    for (const [host, show] of steppers) {
      if (!slide.contains(host)) continue;
      const index = host.querySelectorAll(":scope > .step-marker.visible").length;
      show(index, { animate: index === 0 });
    }
  }

  // reveal.js reports several fragments at once when it jumps (e.g. Reveal.slide or the
  // overview), so act once per stepper on the furthest step: highest shown, lowest hidden.
  function onFragment(event, shown) {
    const target = new Map();
    for (const fragment of event.fragments) {
      if (!fragment.classList.contains("step-marker")) continue;
      const host = fragment.parentElement;
      const step = Number(fragment.dataset.step) - (shown ? 0 : 1);
      const known = target.get(host);
      if (known === undefined || (shown ? step > known : step < known)) target.set(host, step);
    }
    for (const [host, step] of target) steppers.get(host)(step, { animate: shown && event.fragments.length === 1 });
  }

  // ── Tweened SVG diagrams ──────────────────────────────────────────
  // diagram(svg, { elements, steps }):
  //   elements: { id: { tag, class, ...initial props } }
  //   steps:    [ change, change, ... ]   one entry per click
  //             change = { id: { prop: value } }  merged onto the previous step's state,
  //             or an array of such changes played as timed frames within one click
  //             (a frame may set `hold: ms` to wait before the next frame, and `ms` to
  //             override the tween duration; `ms: 0` repositions hidden elements instantly).
  // Props are SVG attributes (including `class`), plus `text`. Numbers are tweened, the rest is set.
  // Elements with `arrow: true` get an arrowhead; the marker lives inside this SVG because
  // markers defined on another (hidden) slide do not render.
  function diagram(svg, { elements, steps: stepList, duration = 700 }) {
    const nodes = {};
    const live = {}; // values currently on screen
    const markerId = `${svg.id}-arrowhead`;
    svg.insertAdjacentHTML(
      "afterbegin",
      `<defs><marker id="${markerId}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path class="arrowhead" d="M0 0 L10 5 L0 10 Z"/></marker></defs>`
    );
    for (const [id, spec] of Object.entries(elements)) {
      const { tag, arrow, ...props } = spec;
      nodes[id] = svg.appendChild(document.createElementNS(SVG_NS, tag));
      if (arrow) nodes[id].setAttribute("marker-end", `url(#${markerId})`);
      live[id] = {};
      for (const [prop, value] of Object.entries(props)) apply(id, prop, value);
    }

    function apply(id, prop, value) {
      live[id][prop] = value;
      if (prop === "text") nodes[id].textContent = value;
      else nodes[id].setAttribute(prop, value);
    }

    const snapshot = (state) => {
      const copy = {};
      for (const id in state) copy[id] = { ...state[id] };
      return copy;
    };
    const merge = (state, change) => {
      const next = snapshot(state);
      for (const id in change) if (id !== "hold" && id !== "ms") Object.assign(next[id], change[id]);
      return next;
    };

    // Precompute the full state after every frame of every step, so any step can be
    // shown directly (jumping backwards, or entering the slide from the following one).
    let state = snapshot(live);
    const frames = stepList.map((change) =>
      (Array.isArray(change) ? change : [change]).map((frame) => {
        state = merge(state, frame);
        return { state, hold: frame.hold || 0, ms: frame.ms ?? duration };
      })
    );

    let run = 0; // cancels a running tween when a new step starts

    function tween(target, ms) {
      const mine = ++run;
      const moves = [];
      for (const id in target) {
        for (const prop in target[id]) {
          const from = live[id][prop];
          const to = target[id][prop];
          if (from === to) continue;
          if (ms > 0 && typeof from === "number" && typeof to === "number") moves.push([id, prop, from, to]);
          else apply(id, prop, to);
        }
      }
      return new Promise((resolve) => {
        if (!moves.length) return resolve(true);
        const start = performance.now();
        const tick = (now) => {
          if (mine !== run) return resolve(false);
          const t = Math.min(1, (now - start) / ms);
          const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          for (const [id, prop, from, to] of moves) apply(id, prop, from + (to - from) * eased);
          if (t < 1) requestAnimationFrame(tick);
          else resolve(true);
        };
        requestAnimationFrame(tick);
      });
    }

    async function show(index, { animate }) {
      const list = frames[index];
      if (!animate) return tween(list[list.length - 1].state, 0);
      for (const frame of list) {
        if (!(await tween(frame.state, frame.ms))) return;
        if (frame.hold) {
          const mine = run;
          await new Promise((resolve) => setTimeout(resolve, frame.hold));
          if (mine !== run) return;
        }
      }
    }

    steps(svg.parentElement, frames.length, show);
  }

  // ── Theme ─────────────────────────────────────────────────────────
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("deck-theme", theme);
  }
  function initTheme() {
    const requested = new URLSearchParams(location.search).get("theme");
    setTheme(requested || localStorage.getItem("deck-theme") || "dark");
  }

  function start() {
    initTheme();
    for (const video of document.querySelectorAll("video[data-play-on-advance]")) {
      steps(video.parentElement, 2, (step) => {
        if (step === 1) {
          video.play();
        } else {
          video.pause();
          video.currentTime = 0;
        }
      });
    }
    Reveal.initialize({
      width: 1920,
      height: 1080,
      margin: 0,
      center: false,
      hash: true,
      controls: false,
      progress: true,
      slideNumber: "c/t",
      transition: "none",
      plugins: [RevealNotes],
    }).then(() => {
      Reveal.addKeyBinding({ keyCode: 84, key: "T", description: "Toggle light/dark theme" }, () =>
        setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light")
      );
      Reveal.on("slidechanged", (event) => enterSlide(event.currentSlide));
      Reveal.on("fragmentshown", (event) => onFragment(event, true));
      Reveal.on("fragmenthidden", (event) => onFragment(event, false));
      enterSlide(Reveal.getCurrentSlide());
    });
  }

  return { steps, diagram, start };
})();
