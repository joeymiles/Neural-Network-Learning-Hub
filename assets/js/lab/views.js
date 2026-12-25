// The pictures of the Lab: the network, the loss, and what the network has learned.
'use strict';

/** Neurons, connections, and the signal moving through them. Layer 0 is the inputs. */
class NetworkView extends Picture {
    constructor(canvas) {
        super(canvas, g => this.show(g));
        Object.assign(this, { net: null, values: null, inputNames: null, outputNames: null, inputPicture: 0, flowing: false, phase: 0,
            layer: 1, index: 0, walk: null, hover: null, mouse: { x: 0, y: 0 }, onNode() {}, onEdge() {}, tipFor() { return ''; } });
        canvas.addEventListener('pointermove', e => {
            if (e.pointerType === 'touch' || !this.places) return;
            this.mouse = this.place(e);
            this.hover = this.find(this.mouse, 6);
            canvas.style.cursor = this.hover ? 'pointer' : 'default';
            this.redraw();
        });
        canvas.addEventListener('pointerleave', () => { this.hover = null; this.redraw(); });
        canvas.addEventListener('click', e => {
            const at = this.places && this.find(this.place(e), e.pointerType === 'touch' ? 14 : 6);
            if (!at) return;
            if (at.from != null) this.onEdge(at.layer, at.index, at.from); else this.onNode(at.layer, at.index);
        });
        canvas.addEventListener('keydown', e => {
            const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
            if (!by || !this.net) return;
            e.preventDefault();
            const layer = clamp(this.layer + by[0], 1, this.net.layerCount), list = this.shown[layer];
            this.onNode(layer, list[clamp(Math.max(0, list.indexOf(this.index)) + by[1], 0, list.length - 1)]);
        });
    }

    connect(net, lesson) {
        Object.assign(this, { net, values: null, hover: null, walk: null, inputNames: lesson.inputNames, outputNames: lesson.outputNames, inputPicture: lesson.inputPicture || 0, onlyActive: !!lesson.onlyActive });
    }

    /**
     * Which neurons to draw. Of inputs that are nearly all 0, such as one per word, only the ones that
     * are on, and of many outputs only the largest.
     */
    chosen(layer, most) {
        const n = this.net.sizes[layer], all = Array.from({ length: layer === 0 && this.inputPicture ? n : Math.min(n, most) }, (_, i) => i);
        if (!this.onlyActive) return all;
        const said = this.values[layer];
        if (layer === 0) return said.map((_, i) => i).filter(i => said[i] !== 0).slice(0, most);
        if (layer < this.net.layerCount || n <= most) return all;
        return said.map((_, i) => i).sort((a, b) => said[b] - said[a]).slice(0, 8).sort((a, b) => a - b);
    }

    arrange() {
        const { sizes } = this.net, picture = this.inputPicture, w = this.width, h = this.height, g = this.g, most = 14;
        this.shown = sizes.map((_, l) => this.chosen(l, most));
        const seen = this.shown.map(s => s.length);
        const top = 44, bottom = h - 34, wide = w < 420 ? 18 : 24;
        g.font = font.monoSmall;
        // Longer names than this are broken into lines.
        const cap = w < 420 ? 130 : w * 0.3;
        const room = (names, l) => Math.min(cap, Math.max(20, ...(names ? this.shown[l].map(i => g.measureText(names[i]).width) : [])) + 14);
        this.side = Math.min(150, w * 0.34);
        const highest = Math.max(1, ...seen.filter((n, l) => !(l === 0 && picture)));
        const gap = (bottom - top) / highest * 0.4;
        const left = picture ? 24 + this.side : room(this.inputNames, 0), right = w - room(this.outputNames, sizes.length - 1);
        this.room = [left - 10, w - right - 10];
        this.radius = clamp(Math.min(gap, (right - left) / (sizes.length * 2.6)), 7, wide);
        const from = picture ? left - this.side * 0.2 : left + this.radius, to = right - this.radius;
        this.places = seen.map((n, l) => {
            if (l === 0 && picture) {
                const cell = this.side / picture, y = (top + bottom - this.side) / 2;
                return Array.from({ length: n }, (_, i) => [16 + cell * (i % picture + 0.5), y + cell * (Math.floor(i / picture) + 0.5)]);
            }
            const x = from + (to - from) * l / (sizes.length - 1), step = Math.min((bottom - top) / n, 110);
            return Array.from({ length: n }, (_, i) => [x, (top + bottom) / 2 + (i - (n - 1) / 2) * step]);
        });
        const weights = this.net.weights();
        this.edges = [];
        for (let l = 0; l + 1 < sizes.length; l++) {
            let layer = [];
            this.places[l + 1].forEach((b, to) => this.places[l].forEach((a, i) => {
                const index = this.shown[l + 1][to], from = this.shown[l][i];
                layer.push({ a, b, layer: l + 1, index, from, weight: weights[l][index * (sizes[l] + 1) + from] });
            }));
            const size = e => Math.abs(e.weight) + (this.layer === l + 1 && e.index === this.index ? 100 : 0);
            if (layer.length > 160) layer = layer.sort((p, q) => size(q) - size(p)).slice(0, 160);
            this.edges.push(...layer.sort((p, q) => Math.abs(p.weight) - Math.abs(q.weight)));
        }
    }

    show(g) {
        for (let y = 20; y < this.height; y += 28) for (let x = 20; x < this.width; x += 28) box(g, x, y, 1, 1, ink.grid);
        if (!this.net || !this.values) return;
        this.arrange();
        const { edges, walk } = this;
        g.lineCap = 'round';
        for (const e of edges) {
            const size = Math.min(1, Math.sqrt(Math.abs(e.weight) / 4)), mine = this.layer === e.layer && this.index === e.index;
            const lit = walk && walk.layer === e.layer && walk.index === e.index && walk.from === e.from;
            const color = lit ? ink.amber : e.weight >= 0 ? ink.red : ink.blue;
            const alpha = (24 + 190 * size) / (edges.length > 150 && !mine ? 2 : 1) + (mine ? 60 : 0);
            if (size > 0.55 && edges.length < 90) stroke(g, [e.a, e.b], fade(color, 0.14), 3 + 7 * size);
            stroke(g, [e.a, e.b], fade(color, lit ? 1 : alpha / 255), lit ? 4 : Math.max(1, 0.6 + 2.8 * size));
        }
        if (this.flowing) this.signal(g);
        this.places.forEach((spots, l) => {
            if (l === 0 && this.inputPicture) return this.picture(g);
            spots.forEach((p, i) => this.node(g, l, this.shown[l][i], p));
            const rest = this.net.sizes[l] - spots.length;
            if (rest) write(g, `+${rest} ${this.onlyActive && !l ? 'at 0' : 'more'}`, font.monoSmall, ink.muted, spots[0]?.[0] ?? this.room[0], this.height - 18, { align: 'center' });
        });
        this.tip(g);
    }

    signal(g) {
        const every = Math.max(1, Math.floor(this.edges.length / 70));
        for (let i = 0; i < this.edges.length; i += every) {
            const e = this.edges[this.edges.length - 1 - i], strength = Math.min(1, Math.abs(e.weight * this.values[e.layer - 1][e.from]));
            if (!(strength >= 0.08)) continue;
            const t = (this.phase + i * 0.137) % 1;
            disc(g, e.a[0] + (e.b[0] - e.a[0]) * t, e.a[1] + (e.b[1] - e.a[1]) * t, 1.5 + 2 * strength, fade(e.weight >= 0 ? ink.plus : ink.minus, 0.35 + 0.65 * strength));
        }
    }

    picture(g) {
        const spots = this.places[0], cell = this.side / this.inputPicture;
        spots.forEach(([x, y], i) => box(g, x - cell / 2, y - cell / 2, cell - 1, cell - 1, mix(screen.black, screen.white, this.values[0][i])));
        write(g, `${spots.length} inputs`, font.monoSmall, ink.muted, 16 + this.side / 2, spots[spots.length - 1][1] + cell / 2 + 12, { align: 'center' });
    }

    node(g, layer, i, [x, y]) {
        const value = this.values[layer][i], r = this.radius, strength = Math.min(1, Math.abs(value) || 0);
        if (strength > 0.25) glow(g, x, y, r * 2.1, value >= 0 ? ink.redText : ink.blue, 0.47 * strength);
        disc(g, x, y, r, heat(clamp(value || 0, -1, 1)));
        const walking = this.walk && this.walk.layer === layer && this.walk.index === i && this.walk.from < 0, picked = walking || layer === this.layer && i === this.index;
        ring(g, x, y, r, picked ? ink.amber : ink.lineStrong, picked ? 2.5 : 1.2);
        if (walking) ring(g, x, y, r + 6, fade(ink.amber, 0.47), 2);
        if (r >= 15) write(g, Math.abs(value) < 100 ? value.toFixed(2) : value.toFixed(0), font.monoSmall, this.numberColor(value), x, y + 0.5, { align: 'center' });
        const name = (layer === 0 ? this.inputNames : layer === this.net.layerCount ? this.outputNames : null)?.[i];
        if (!name) return;
        const room = this.room[layer ? 1 : 0], spots = this.places[layer], most = Math.max(1, Math.floor((spots.length > 1 ? spots[1][1] - spots[0][1] : 60) / 12));
        let lines = wrap(g, name, font.monoSmall, room);
        if (lines.length > most) lines = [...lines.slice(0, most - 1), lines.slice(most - 1).join(' ')];
        lines.forEach((l, k) => write(g, l, font.monoSmall, ink.text2, layer ? x + r + 7 : x - r - 7, y + (k - (lines.length - 1) / 2) * 12, { align: layer ? 'left' : 'right', room }));
    }

    /** Dark circles need light numbers, and light ones dark numbers. */
    numberColor(value) {
        const [r, green, b] = mixed(ink.surface3, value >= 0 ? ink.red : ink.blue, Math.abs(value) || 0);
        return 0.3 * r + 0.59 * green + 0.11 * b > 135 ? '#111111' : '#ffffff';
    }

    tip(g) {
        const at = this.hover, text = at && this.tipFor(at.layer, at.index, at.from);
        if (!text) return;
        const lines = wrap(g, text, font.small, 250), h = lines.length * 17 + 14;
        const x = clamp(this.mouse.x + 16, 0, Math.max(0, this.width - 274)), y = clamp(this.mouse.y + 16, 0, Math.max(0, this.height - h - 4));
        rounded(g, x, y, 270, h, 6);
        g.fillStyle = fade(ink.surface2, 0.96); g.fill(); g.strokeStyle = ink.lineStrong; g.lineWidth = 1; g.stroke();
        lines.forEach((l, i) => write(g, l, font.small, ink.text, x + 10, y + 16 + i * 17));
    }

    find({ x, y }, reach) {
        for (let l = 0; l < this.places.length; l++) {
            const r = l === 0 && this.inputPicture ? this.side / this.inputPicture / 2 : this.radius + reach / 2;
            const i = this.places[l].findIndex(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 <= r * r);
            if (i >= 0) return { layer: l, index: this.shown[l][i] };
        }
        let best = reach, found = null;
        for (const { a, b, layer, index, from } of this.edges) {
            const vx = b[0] - a[0], vy = b[1] - a[1], t = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1), 0, 1);
            const d = Math.hypot(a[0] + t * vx - x, a[1] + t * vy - y);
            if (d < best) { best = d; found = { layer, index, from }; }
        }
        return found;
    }
}

/** Loss over time. Press or drag to read a value. */
class LossView extends Picture {
    constructor(canvas, label) {
        super(canvas, g => this.show(g));
        Object.assign(this, { net: null, earlier: null, marked: null, label });
        const mark = e => {
            const count = this.net ? engine.LossLine(this.net.ref, 0, 0)[0] : 0;
            this.marked = count ? Math.round(clamp((this.place(e).x - 16) / (this.width - 32), 0, 1) * (count - 1)) : null;
            this.redraw();
        };
        canvas.addEventListener('pointerdown', mark);
        canvas.addEventListener('pointermove', e => { if (e.buttons & 1) mark(e); });
    }

    /** Keeps the current line as a gray one, so the next run can be compared with it. */
    keepAsEarlier() { this.earlier = this.net && engine.KeepHistory(this.net.ref) || this.earlier; }
    forgetEarlier() { this.earlier = null; this.redraw(); }
    /** The loss right now, when it differs from the end of the line because something was changed by hand. */
    setNow(loss) { if (this.now !== loss) { this.now = loss; this.redraw(); } }
    follow(net) { if (this.net !== net) this.marked = null; this.net = net; this.redraw(); }

    show(g, w, h) {
        w = this.width; h = this.height;
        const x = 16, y = 10, wide = w - 32, high = h - 24, dots = Math.max(2, Math.floor(wide / 2));
        const [count, highest, ...now] = this.net ? engine.LossLine(this.net.ref, 0, dots) : [0, 0];
        if (!count) {
            setText(this.label, '');
            ['How wrong the guesses are.', 'Press Train to see it fall.'].forEach((t, i) => write(g, t, font.small, ink.muted, w / 2, h / 2 - 9 + i * 18, { align: 'center' }));
            return;
        }
        let top = Math.max(1e-9, highest);
        const down = v => y + high - Math.min(1, (Number.isFinite(v) ? v : top) / top) * high;
        if (this.earlier) {
            // Both lines share one scale, so the same epoch sits at the same place. A longer earlier run is cut off.
            const [all, most, ...old] = engine.LossLine(this.earlier, Math.max(count, 2), dots), seen = Math.min(all, Math.max(count, 2));
            top = Math.max(top, most);
            stroke(g, old.map((v, k) => [x + wide * k / (old.length - 1) * (seen - 1) / Math.max(1, count - 1), down(v)]), ink.muted, 1.5, [5, 4]);
        }
        const changed = this.now != null && Number.isFinite(this.now);
        if (changed) top = Math.max(top, this.now);
        const points = now.map((v, k) => [x + wide * k / Math.max(1, now.length - 1), down(v)]);
        if (points.length > 1) {
            const fill = g.createLinearGradient(0, y, 0, y + high);
            fill.addColorStop(0, fade(ink.red, 0.43)); fill.addColorStop(1, fade(ink.red, 0.02));
            g.beginPath(); points.forEach(p => g.lineTo(...p)); g.lineTo(x + wide, y + high); g.lineTo(x, y + high); g.fillStyle = fill; g.fill();
            stroke(g, points, ink.redText, 2);
        }
        const end = points[points.length - 1];
        if (!changed) glow(g, ...end, 10, ink.redText, 0.8);
        else { stroke(g, [end, [end[0], down(this.now)]], ink.amber, 1.5, [2, 3]); disc(g, end[0], down(this.now), 4, ink.amber); }
        box(g, x, y + high, wide, 1, ink.line);
        const at = this.marked != null && this.marked < count ? this.marked : count - 1, marked = at !== count - 1;
        if (marked) box(g, x + wide * at / Math.max(1, count - 1), y, 1, high, ink.amber);
        if (changed && !marked) { setText(this.label, `now   ${formatLoss(this.now)}`); this.label.style.color = ink.amber; }
        if (this.earlier) write(g, 'gray: the run before', font.monoSmall, ink.muted, x + wide, y + 6, { align: 'right' });
        if (changed && !marked) return;
        setText(this.label, `epoch ${whole(at + 1)}   ${formatLoss(engine.LossAt(this.net.ref, at))}`);
        this.label.style.color = marked ? ink.amber : '';
    }
}

/** Two colors of dots and the areas the network gives to each. */
class AnswerMap extends Picture {
    static points = 56;
    static finer = 5;
    constructor(canvas) {
        super(canvas, g => this.show(g));
        Object.assign(this, { net: null, dots: [], canDraw: false, color: 1, onDot() {} });
        this.paper = document.createElement('canvas');
        this.paper.width = this.paper.height = AnswerMap.points * AnswerMap.finer;
        this.setColors();
        const add = (e, color) => {
            const r = this.area(), p = this.place(e), x = ((p.x - r.x) / r.side - 0.08) / 0.84, y = ((r.y + r.side - p.y) / r.side - 0.08) / 0.84;
            if (this.canDraw && x >= -0.09 && x <= 1.09 && y >= -0.09 && y <= 1.09) this.onDot(x, y, color);
        };
        canvas.addEventListener('click', e => add(e, this.color));
        canvas.addEventListener('contextmenu', e => { if (this.canDraw) { e.preventDefault(); if (e.pointerType !== 'touch') add(e, 0); } });
    }

    /** One color for each of 256 answers from 0 to 1. */
    setColors() { this.colors = Array.from({ length: 256 }, (_, i) => i / 255).map(v => v >= 0.5 ? mixed(ink.surface2, ink.red, 0.12 + (v - 0.5) * 1.3) : mixed(ink.surface2, ink.blue, 0.12 + (0.5 - v) * 1.1)); }

    /** Asks the network at a grid of points and fills in between them, so that borders come out smooth. */
    paintAnswers() {
        const n = AnswerMap.points, k = AnswerMap.finer, size = n * k, said = engine.Grid(this.net.ref, n), paper = this.paper.getContext('2d'), image = paper.createImageData(size, size), { data } = image;
        const spots = Array.from({ length: size }, (_, i) => { const at = clamp((i + 0.5) / k - 0.5, 0, n - 1), low = Math.min(n - 2, Math.floor(at)); return [low, at - low]; });
        for (let y = 0, at = 0; y < size; y++) {
            const [row, down] = spots[y], a = row * n, b = a + n;
            for (let x = 0; x < size; x++) {
                const [col, right] = spots[x], top = said[a + col] * (1 - right) + said[a + col + 1] * right, low = said[b + col] * (1 - right) + said[b + col + 1] * right;
                const color = this.colors[Math.round(clamp(top * (1 - down) + low * down || 0, 0, 1) * 255)];
                data[at++] = color[0]; data[at++] = color[1]; data[at++] = color[2]; data[at++] = 255;
            }
        }
        paper.putImageData(image, 0, 0);
    }

    area() { const side = Math.max(1, Math.min(this.width - 32, this.height - 8)); return { x: (this.width - side) / 2, y: (this.height - side) / 2, side }; }

    show(g) {
        if (!this.net) return;
        const { x, y, side } = this.area();
        this.paintAnswers();
        g.save(); g.beginPath(); g.rect(x, y, side, side); g.clip();
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        g.drawImage(this.paper, x, y, side, side);
        g.restore();
        frame(g, x, y, side, side, ink.lineStrong);
        const few = this.dots.length <= 8, d = few ? 9 : 4.5;
        for (const [dx, dy, color] of this.dots) {
            const cx = x + side * (0.08 + 0.84 * dx), cy = y + side - side * (0.08 + 0.84 * dy);
            disc(g, cx, cy, d, color ? ink.redText : ink.blueDot);
            ring(g, cx, cy, d, ink.back, 1.5);
            if (few) write(g, String(color), font.monoSmall, ink.back, cx, cy + 0.5, { align: 'center' });
        }
    }
}

/** A pad to draw a digit on. */
class PadView extends Picture {
    constructor(canvas) {
        super(canvas, g => this.show(g));
        Object.assign(this, { strokes: [], sample: null, onDraw() {} });
        let current = null;
        const add = e => {
            const p = this.place(e);
            current.push(clamp(p.x / this.width, 0, 1), clamp(p.y / this.height, 0, 1));
            this.redraw(); this.onDraw();
        };
        canvas.addEventListener('pointerdown', e => {
            if (e.button || current) return;
            canvas.setPointerCapture(e.pointerId);
            this.sample = null;
            this.strokes.push(current = []);
            add(e);
        });
        canvas.addEventListener('pointermove', e => { if (current) add(e); });
        for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { current = null; });
    }

    get hasDrawing() { return this.strokes.length > 0; }
    /** The drawing as the 8 x 8 picture the network gets. */
    grid() { return engine.DigitGridOf(this.strokes.flat(), this.strokes.map(s => s.length)); }
    clear() { this.strokes = []; this.sample = null; this.redraw(); }
    showSample(pixels) { this.strokes = []; this.sample = pixels; this.redraw(); }
    drawSeven() { this.clear(); this.strokes = [[0.25, 0.15, 0.5, 0.14, 0.78, 0.13, 0.68, 0.35, 0.58, 0.55, 0.48, 0.75, 0.4, 0.92]]; this.onDraw(); }

    show(g) {
        const w = this.width, cell = w / 8;
        box(g, 0, 0, w, w, screen.black);
        if (this.sample) this.sample.forEach((v, i) => box(g, i % 8 * cell, Math.floor(i / 8) * cell, cell - 1, cell - 1, mix(screen.black, screen.white, v)));
        else if (!this.strokes.length) wrap(g, 'Draw a number from 0 to 9 here', font.body, w - 30).forEach((t, i, all) => write(g, t, font.body, '#a0a0a0', w / 2, w / 2 + (i - (all.length - 1) / 2) * 19, { align: 'center' }));
        g.lineCap = 'round';
        for (const s of this.strokes) {
            const points = Array.from({ length: s.length / 2 }, (_, i) => [s[i * 2] * w, s[i * 2 + 1] * w]);
            if (points.length > 1) stroke(g, points, screen.white, w * 0.075); else disc(g, ...points[0], w * 0.0375, screen.white);
        }
        frame(g, 0.5, 0.5, w - 1, w - 1, ink.lineStrong);
    }
}

/** How sure the network is of each digit. */
class DigitBars extends Picture {
    constructor(canvas) { super(canvas, g => this.show(g)); this.answer = null; }
    set(answer, trained) { Object.assign(this, { answer, trained }); this.redraw(); }

    show(g) {
        const { width: w, height: h, answer } = this, best = answer ? answer.indexOf(Math.max(...answer)) : -1, row = h / 10, left = w < 280 ? 92 : 126, middle = left / 2 - 11;
        write(g, answer ? String(best) : '?', font.huge, answer ? ink.redText : ink.lineStrong, middle, h * 0.42, { align: 'center' });
        const said = !answer ? 'no guess yet' : this.trained ? `${share(answer[best])} sure` : 'a random guess';
        wrap(g, said, font.small, left - 24).forEach((t, i) => write(g, t, font.small, ink.text2, middle, h * 0.42 + 40 + i * 16, { align: 'center' }));
        for (let i = 0; i < 10; i++) {
            write(g, String(i), font.monoSmall, i === best ? ink.text : ink.muted, left - 12, row * (i + 0.5), { align: 'center' });
            box(g, left, row * i + 2, w - left, row - 4, ink.surface2);
            if (answer) box(g, left, row * i + 2, (w - left) * (answer[i] || 0), row - 4, i === best ? ink.redFill : ink.lineStrong);
        }
    }
}

/** Server readings, what the network expected, and how surprised it has been lately. */
class HealthView extends Picture {
    constructor(canvas) { super(canvas, g => this.show(g)); Object.assign(this, { names: [], reading: [], expected: [], surprises: [], limit: 0 }); }

    clear() { this.surprises = []; this.redraw(); }
    set(names, reading, expected, surprise, remember) {
        Object.assign(this, { names, reading, expected });
        if (remember || !this.surprises.length) this.surprises.push(surprise); else this.surprises[this.surprises.length - 1] = surprise;
        if (this.surprises.length > 80) this.surprises.shift();
        this.redraw();
    }
    get verdict() { return !(this.limit > 0) ? 'Not trained yet' : this.surprises[this.surprises.length - 1] > this.limit ? 'Unusual' : 'Normal'; }

    show(g) {
        if (!this.names.length) return;
        const w = this.width, h = this.height, ready = this.limit > 0, chart = clamp(h * 0.28, 70, 120), row = (h - chart - 34) / this.names.length, left = 100, wide = w - left - 62;
        this.names.forEach((name, i) => {
            const y = row * (i + 0.5), high = Math.min(row * 0.5, 18), odd = ready && Math.abs(this.reading[i] - this.expected[i]) > 0.12;
            write(g, name, font.small, ink.text2, 14, y);
            box(g, left, y - high / 2, wide, high, ink.surface3);
            box(g, left, y - high / 2, wide * this.reading[i], high, odd ? ink.red : mix(ink.surface3, ink.blue, 0.7));
            box(g, left + wide * clamp(this.expected[i], 0, 1) - 1.25, y - high / 2 - 4, 2.5, high + 8, ink.amber);
            write(g, `${Math.round(this.reading[i] * 100)}%`, font.mono, ink.text, w - 14, y, { align: 'right' });
        });
        const y = h - chart - 6, wideAll = w - 28, most = Math.max(...this.surprises, ready ? this.limit * 2.5 : 0.01) * 1.05, step = wideAll / 80;
        write(g, 'Bar: reading.  Amber line: expected.', font.small, ink.muted, w / 2, y - 14, { align: 'center', room: w - 16 });
        box(g, 14, y, wideAll, chart, ink.back);
        this.surprises.forEach((s, i) => { const high = s / most * (chart - 4); box(g, 14 + step * i, y + chart - high, Math.max(1, step - 1), high, ready && s > this.limit ? ink.redText : ink.lineStrong); });
        if (ready) stroke(g, [[14, y + chart - this.limit / most * (chart - 4)], [14 + wideAll, y + chart - this.limit / most * (chart - 4)]], ink.amber, 1.5, [5, 4]);
        write(g, 'surprise', font.monoSmall, ink.muted, 18, y + 10);
    }
}

/** Every practice report as a dot, one color for each cause, and a ring for the report in the box. */
class ReportMap extends Picture {
    static bright = ['#6ea4e6', '#f2b955', '#54c882', '#be8cf0', '#5ad2d7', '#ff3830', '#f08c3c', '#f096c8', '#c8d75a', '#96a0af', '#7882fa', '#c8a078'];
    static deep = ['#1a5fc7', '#8a5200', '#18752f', '#7d3fc4', '#0b6f6a', '#d42020', '#a84a08', '#a8306c', '#5f6b00', '#5c6672', '#4b52d6', '#7a5530'];
    constructor(canvas) { super(canvas, g => this.show(g)); this.dots = []; this.spots = []; }

    /** Places are across and up, one after another. The last pair is the report in the box. */
    set(places, causes, names) {
        const all = Array.from({ length: places.length / 2 }, (_, i) => places.slice(i * 2, i * 2 + 2));
        Object.assign(this, { here: all.pop(), dots: all, causes, names });
        this.redraw();
    }

    show(g) {
        const w = this.width, h = this.height, { dots, causes, names, here } = this;
        box(g, 0, 0, w, h, ink.back);
        if (!dots.length) return;
        const span = k => { const v = dots.map(d => d[k]), low = Math.min(...v); return [low, Math.max(1e-6, Math.max(...v) - low)]; }, [left, wide] = span(0), [low, high] = span(1);
        const at = ([x, y]) => [clamp(36 + (w - 72) * (x - left) / wide, 8, w - 8), clamp(h - 22 - (h - 44) * (y - low) / high, 8, h - 8)];
        const places = dots.map(at), colors = ink.back === palettes.light.back ? ReportMap.deep : ReportMap.bright, color = k => colors[k % colors.length];
        places.forEach((p, i) => disc(g, ...p, 4, color(causes[i])));
        // Names go near their dots, where they cover as few dots and other names as possible.
        const taken = [], ringed = at(here);
        g.font = font.small;
        names.forEach((name, k) => {
            const mine = places.filter((_, i) => causes[i] === k), mean = j => mine.reduce((sum, p) => sum + p[j], 0) / mine.length, room = g.measureText(name).width + 6, last = this.spots[k];
            let best = null;
            for (let dy = -120; dy <= 120; dy += 8) for (let dx = -120; dx <= 120; dx += 15) {
                const x = clamp(mean(0) - room / 2 + dx, 2, Math.max(2, w - room - 2)), y = clamp(mean(1) - 9 + dy, 2, Math.max(2, h - 19));
                const inside = (p, r) => p[0] > x - r && p[0] < x + room + r && p[1] > y - r && p[1] < y + 17 + r;
                let cost = Math.hypot(dx, dy) + 60 * places.filter(p => inside(p, 4)).length + 60 * inside(ringed, 11) + 2000 * taken.filter(t => x < t.x + t.room + 4 && t.x < x + room + 4 && y < t.y + 18 && t.y < y + 18).length;
                // While the map moves, a name stays on its side of the dots unless another place is clearly better.
                if (last && last[0] === dx && last[1] === dy) cost -= 40;
                if (!best || cost < best.cost) best = { cost, x, y, dx, dy, room };
            }
            this.spots[k] = [best.dx, best.dy];
            taken.push(best);
            write(g, name, font.small, color(k), best.x + 3, best.y + 9);
        });
        ring(g, ...at(here), 9, ink.amber, 3);
    }
}
