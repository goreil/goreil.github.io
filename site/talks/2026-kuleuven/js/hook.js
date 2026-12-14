// One sheet, one pen. Stroke lengths drive both the ink reveal and the position of the nib.
(() => {
    const svg = document.getElementById("hook-sketch");
    const paper = document.getElementById("hook-paper");
    const pencil = document.getElementById("hook-pencil");
    const body = pencil.querySelector(".pencil-body");
    const shadow = pencil.querySelector(".pencil-shadow");
    const title = document.getElementById("hook-description");
    const captions = [title.textContent,
        "A colleague slides the scrap across the desk. The student tips the chair back and sips from a mug instead of taking it.",
        "The colleague takes the scrap to a long listing headed SSH. Two weeks tick by; the checks they want outgrow the page onto a fold-out.",
        "All of it ends in a dead screen, which one finger on the power switch does just as well. A friend pulls up a chair and slides the scrap over; the mug goes down.",
        "On the student's side of the desk, beside the fold-out plan: the scrap, seven lines of Hello World, and a (gdb) prompt."
    ];
    const cues = captions.map(() => []);
    let ops = cues[0], frame, tipX, tipY, flip = 0;
    const ease = t => t * t * (3 - 2 * t);
    const mix = (a, b, t) => a + (b - a) * t;
    function element(tag, parent, attrs = {}) {
        const node = document.createElementNS(svg.namespaceURI, tag);
        for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
        parent.appendChild(node);
        return node;
    }
    function tip(x, y, lift = 0) {
        tipX = x; tipY = y;
        pencil.setAttribute("visibility", "visible");
        pencil.setAttribute("transform", `translate(${x} ${y})`);
        const pose = `rotate(${flip * 172 - lift * 9}) translate(${-81 * flip} ${114 * flip})`;
        body.setAttribute("transform", pose);
        shadow.setAttribute("transform", `translate(${2 + lift * 8} ${3 + lift * 8}) ${pose}`);
    }
    function hide() { pencil.setAttribute("visibility", "hidden"); tipX = undefined; }
    // end/reset never need path geometry. They also work on skipped or interrupted cues.
    function op(ms, paint, end = () => paint(1), reset, begin) {
        ops.push({ ms, paint, end, reset, begin });
    }
    const noop = () => {};
    const pause = ms => op(ms, noop, noop);
    function fly(destination, ms) {
        let x, y, dest;
        op(ms, t => {
            const u = ease(t), lift = Math.sin(Math.PI * t);
            tip(mix(x, dest.x, u), mix(y, dest.y, u) - 12 * lift, lift);
        }, noop, null, () => {
            dest = destination();
            x = tipX ?? dest.x + 95; y = tipX === undefined ? dest.y - 115 : tipY;
        });
    }
    function exit() {
        let x, y;
        op(300, t => { if (x !== undefined) tip(x + 185 * t, mix(y, -45, ease(t)), t); }, hide, null,
            () => { x = tipX; y = tipY; });
    }
    // Matrices include static lettering transforms, articulated limbs, and the camera.
    // Measured against an untransformed child: browsers disagree on getCTM() of the outermost <svg>.
    const sheet = svg.querySelector(":scope > rect");
    const toSheet = node => sheet.getCTM().inverse().multiply(node.getCTM());
    function path(d, color, width, parent) {
        return element("path", parent, { d, stroke: `var(--${color})`, "stroke-width": width });
    }
    function ink(node, fraction) {
        node.setAttribute("visibility", fraction <= 0 ? "hidden" : "visible");
        node.setAttribute("stroke-dashoffset", 1 - fraction);
    }
    function stroke(d, color = "fg", width = 3, parent = paper, ms) {
        const node = path(d, color, width, parent);
        node.setAttribute("pathLength", 1);
        node.setAttribute("stroke-dasharray", "1 2");
        ink(node, 0);
        const length = node.getTotalLength();
        let matrix;
        fly(() => {
            matrix = toSheet(node);
            return node.getPointAtLength(0).matrixTransform(matrix);
        }, 68);
        op(ms ?? Math.max(75, Math.min(540, length * 1.65)), t => {
            const fraction = ease(t);
            ink(node, fraction);
            const q = node.getPointAtLength(length * fraction).matrixTransform(matrix);
            tip(q.x, q.y);
        }, () => ink(node, 1), () => ink(node, 0));
        return node;
    }
    function travel(x, y, ms) { fly(() => new DOMPoint(x, y).matrixTransform(toSheet(paper)), ms); }
    function transform(node, ms, value) {
        const paint = t => node.setAttribute("transform", value(ease(t)));
        op(ms, paint, () => paint(1), () => paint(0));
    }
    // Things which happen at once: a hand and the paper it pushes, a chair and the person on it.
    function together(build) {
        const cue = ops;
        ops = [];
        build();
        const parts = ops;
        ops = cue;
        const ms = Math.max(...parts.map(part => part.ms));
        op(ms, t => { for (const part of parts) part.paint(Math.min(1, t * ms / part.ms)); },
            () => { for (const part of parts) part.end(); },
            () => { for (const part of parts) part.reset(); });
    }

    // The bug is a prop. The opening close-up is the very scrap which is later slid across the
    // desk, carried to the plan and stuck beside Hello World. It hides whatever it lies on.
    // By the time it travels it carries the CacheWarp logo: the scrap is the exploit.
    const scrap = element("g", paper);
    const hairlines = [];
    function hair(d, color, width, parent = scrap) {
        const node = path(d, color, width, parent);
        hairlines.push([node, width]);
        return node;
    }
    hair("M501 284 Q535 282.8 588 284 L589 326 582 332 Q541 330.8 502 332Z", "muted", .65)
        .setAttribute("fill", "var(--bg)");
    hair("M582 332l.5-6 6.5 0", "border", .5);
    for (let x = 515; x <= 575; x += 15) hair(`M${x} 285l.4 44`, "border", .23);
    for (let y = 293; y <= 323; y += 10) hair(`M503 ${y}q40 -.6 83 0`, "border", .23);
    const zero = hair("M547 296.5C539 292 534.5 306 537.8 316.2C541 325 551.7 320 552.2 307.1Q552.7 298.6 548.2 297.4", "muted", 1.55);
    const crumbs = element("g", scrap, { opacity: 0 });
    for (const [x, y] of [[536,310],[551,313],[549,304],[539,319]]) {
        hair(`M${x} ${y}l.55 -.25 .4 .4`, "muted", .45, crumbs);
    }
    // The logo sits centred on the cell. Its die opens under a fresh one like a drain; the chip
    // around it only appears once the write has been lost for the second time.
    const logo = element("g", scrap, { transform: "translate(545 308) scale(.14) translate(-156.1 -156.1)" });
    const chip = element("path", logo, { d: hookLogo.chip, class: "cachewarp", opacity: 0 });
    const die = element("g", logo, { visibility: "hidden" });
    element("rect", die, { x: 78.7, y: 78.9, width: 154.8, height: 154.4, rx: 3, class: "cachewarp" });
    const swirl = element("path", die, { d: hookLogo.swirl, fill: "var(--bg)" });
    element("circle", die, { cx: 156.1, cy: 156.1, r: 22.3, class: "cachewarp" });
    const camera = t => {
        // Hairlines drawn for the close-up would vanish at desk scale: thicken them on the way out.
        for (const [node, width] of hairlines) node.setAttribute("stroke-width", width * mix(1, 1.7, t));
        // Interpolate zoom exponentially; the scrap remains in frame for the whole pullback.
        const z = Math.pow(8.7, 1 - t);
        return `translate(600 337.5) scale(${z}) translate(${-mix(545,600,t)} ${-mix(308,337.5,t)})`;
    };
    const pen = {
        cue(n) { ops = cues[n - 1]; }, paper, scrap, stroke, travel, exit, pause, together,
        // Where the scrap comes to rest, as offsets from where the close-up leaves it.
        rest: { desk: [0, 0], offered: [-62, 0], plan: [60, 82], accepted: [-25, 0], patch: [-231, 116] },
        group: (parent = paper, attrs) => element("g", parent, attrs),
        move(node, a, b, ms) {
            transform(node, ms, t => `translate(${mix(a[0], b[0], t)} ${mix(a[1], b[1], t)})`);
        },
        turn(node, a, b, x, y, ms) {
            transform(node, ms, t => `rotate(${mix(a, b, t)} ${x} ${y})`);
        },
        fade(node, a, b, ms) {
            const paint = t => node.setAttribute("opacity", mix(a, b, ease(t)));
            op(ms, paint, () => paint(1), () => paint(0));
        }
    };

    const worldTip = (x, y, lift) => {
        const pt = new DOMPoint(x, y).matrixTransform(toSheet(paper));
        tip(pt.x, pt.y, lift);
    };
    function rub(t) {
        zero.setAttribute("opacity", 1 - t);
        crumbs.setAttribute("opacity", t);
        crumbs.setAttribute("transform", `translate(${1.8*t} ${1.2*t})`);
    }
    const span = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));
    // The die opens, the one is wound into its eye. Then either the die closes over a restored
    // zero, or (the last time) it stays and the rest of the chip settles around it.
    function warp(one, last, t) {
        const open = span(t, 0, .25) - (last ? 0 : span(t, .75, 1));
        const gulp = span(t, .2, .7);
        die.setAttribute("visibility", open > 0 ? "visible" : "hidden");
        die.setAttribute("transform", `translate(156.1 156.1) scale(${open}) translate(-156.1 -156.1)`);
        // Two decelerating turns: the swirl comes to rest exactly as the logo has it.
        swirl.setAttribute("transform", `rotate(${720 * t * (2 - t)} 156.1 156.1)`);
        one.setAttribute("transform", `translate(545 308) rotate(${400 * gulp}) scale(${1 - gulp}) translate(-545 -308)`);
        if (gulp === 1) ink(one, 0);
        if (last) {
            crumbs.setAttribute("opacity", 1 - span(t, .45, .75));
            chip.setAttribute("opacity", span(t, .65, 1));
        } else rub(1 - span(t, .75, 1));
    }
    pen.cue(1);
    pause(450);
    // Once could be a slip of the pencil. The second, brisker attempt makes it a rule:
    // whatever gets written here is swallowed. And the rule has a name.
    for (const pace of [1, .6]) {
        op(pace < 1 ? 260 : 0, t => {
            flip = ease(t);
            if (tipX !== undefined) tip(tipX, tipY, 1);
        }, () => { flip = 1; });
        travel(544, 297, 550 * pace);
        op(650 * pace, t => {
            worldTip(544 + Math.sin(t * Math.PI * 8) * 7, 297 + 22 * t, 0);
            rub(t);
        }, () => rub(1), () => rub(0));
        op(480 * pace, t => {
            flip = 1 - ease(t);
            worldTip(544 + 12 * Math.sin(Math.PI * t), 319 - 25*t, 1);
        }, () => { flip = 0; });
        const one = stroke("M537.5 302.5L545.5 295.6Q545.1 306 545.8 320", "fg", 1.9, scrap, 700 * pace);
        travel(573, 291, 360 * pace);
        pause(600);
        const last = pace < 1;
        op(last ? 1800 : 1500, t => warp(one, last, t), () => warp(one, last, 1), () => warp(one, last, 0));
        pause(last ? 700 : 450);
    }
    pen.cue(2);
    transform(paper, 1100, camera);
    drawHookPlan(pen, drawHookDesk(pen));
    paper.appendChild(scrap);
    for (ops of cues) exit();

    Deck.steps(svg.parentElement, cues.length + 1, (step, { animate }) => {
        cancelAnimationFrame(frame);
        hide();
        flip = 0;
        // Undo later poses first: the same arm can rise in cue two and fall in cue four.
        for (let i = cues.length - 1; i >= 0; --i) {
            for (let j = cues[i].length - 1; j >= 0; --j) cues[i][j].reset?.();
        }
        if (step === 0) {
            title.textContent = "A zero on a sheet of paper. Advance to start the drawing.";
            return;
        }
        const index = step - 1;
        title.textContent = captions[index];
        const play = animate && !matchMedia("(prefers-reduced-motion: reduce)").matches;
        for (let i = 0; i < index + (play ? 0 : 1); ++i) {
            for (const item of cues[i]) item.end();
        }
        if (!play) return;
        const sequence = cues[index];
        let i = 0, start = performance.now(), entered = false;
        function tick(now) {
            if (Reveal.getCurrentSlide() !== svg.closest("section")) return;
            while (i < sequence.length) {
                const item = sequence[i];
                if (!entered) { item.begin?.(); entered = true; }
                const elapsed = now - start;
                if (elapsed < item.ms) {
                    item.paint(Math.max(0, elapsed / item.ms));
                    frame = requestAnimationFrame(tick);
                    return;
                }
                item.paint(1);
                item.end();
                start += item.ms; ++i; entered = false;
            }
        }
        frame = requestAnimationFrame(tick);
    });
})();
