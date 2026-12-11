// A tiny world (N around 11) where every number is a token you can watch move:
// the top row is x, the bottom row shows where x · s mod N lands.
import { modInv } from "./math.js";

/**
 * cfg: {
 *   N, s                 modulus and initial multiplier
 *   groups               colour tokens by x mod groups
 *   controls: "s" | "divide"
 *       "s":      slider for s in 1 … N−1
 *       "divide": buttons ÷2 ÷3 … (cfg.divisors); sets s = D⁻¹ and colours by x mod D
 *   onUpdate(api)
 * }
 */
export function createCells(root, cfg) {
  const { N } = cfg;
  const st = { s: cfg.s ?? 1, groups: cfg.groups ?? 2 };

  const numbers = Array.from({ length: N }, (_, x) => x);
  root.classList.add("cells");
  root.style.setProperty("--n", N);
  root.innerHTML = `
    <div class="cells-controls"></div>
    <div class="cells-board">
      <span class="cells-title">x</span>
      <div class="cells-row top">${numbers.map((x) => `<span class="token" data-x="${x}" style="--slot:${x}">${x}</span>`).join("")}</div>
      <span class="cells-title">x·s</span>
      <div class="cells-row bottom">
        ${numbers.map((slot) => `<span class="slot" style="--slot:${slot}"><small>${slot}</small></span>`).join("")}
        ${numbers.map((x) => `<span class="token" data-x="${x}">${x}</span>`).join("")}
      </div>
    </div>
    <p class="cells-readout" aria-live="polite"></p>`;
  const controls = root.querySelector(".cells-controls");
  const readout = root.querySelector(".cells-readout");
  const tokens = [...root.querySelectorAll(".token")];

  if (cfg.controls === "s") {
    controls.innerHTML = `<label><span class="sym">s =</span> <output class="sval"></output> <input name="s" type="range" min="1" max="${N - 1}" step="1" aria-label="multiplier s"></label>`;
  } else if (cfg.controls === "divide") {
    controls.innerHTML = `<span class="sym">divide by</span> ${cfg.divisors.map((D) => `<button type="button" name="divide" value="${D}">${D}</button>`).join("")}
      <span class="sym">, i.e. multiply by s = <output class="sval"></output></span>`;
  }

  controls.addEventListener("input", (event) => {
    if (event.target.name !== "s") return;
    st.s = Number(event.target.value);
    update();
  });
  controls.addEventListener("click", (event) => {
    if (event.target.name !== "divide") return;
    st.groups = Number(event.target.value);
    st.s = modInv(st.groups, N);
    update();
  });

  const image = (x) => (x * st.s) % N;

  function update() {
    for (const token of tokens) {
      const x = Number(token.dataset.x);
      const bottom = token.parentElement.classList.contains("bottom");
      token.className = `token k${x % st.groups}`;
      token.style.setProperty("--slot", bottom ? image(x) : x);
    }
    const slider = controls.querySelector('[name="s"]');
    if (slider) slider.value = st.s;
    for (const output of controls.querySelectorAll(".sval")) output.textContent = st.s;
    for (const button of controls.querySelectorAll('[name="divide"]')) button.classList.toggle("on", Number(button.value) === st.groups);
    const inverse = modInv(st.s, N);
    const product = st.s * inverse;
    readout.innerHTML = inverse > 1 && inverse <= 6
      ? `<b>${st.s}</b> is 1/${inverse} in this world: ${st.s} × ${inverse} = ${product} = ${Math.floor(product / N) > 1 ? `${Math.floor(product / N)}·` : ""}${N} + 1 ≡ 1 (mod ${N}).`
      : `Every token <i>x</i> sits at <i>x</i> · ${st.s} mod ${N}.`;
    cfg.onUpdate?.(api);
  }

  const api = {
    get state() {
      return { N, s: st.s, groups: st.groups, slots: numbers.map(image) };
    },
    set(values) {
      Object.assign(st, values);
      update();
    },
  };
  update();
  return api;
}
