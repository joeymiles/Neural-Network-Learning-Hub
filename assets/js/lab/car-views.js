// The pictures of the car vision course: the road from above, the forward camera, and the scores.
'use strict';

/** The flat world from above, with our car in the middle, and what the eight cameras see below it. */
class RoadView {
    constructor(root, title) {
        this.root = root;
        this.title = make('h2', { class: 'kicker' }, title);
        this.canvas = make('canvas', { role: 'img', 'aria-label': title });
        this.legend = make('p', { class: 'legend' });
        root.replaceChildren(this.title, this.canvas, this.legend);
        this.picture = new Picture(this.canvas, g => this.show(g));
        this.onSquare = null;
        this.canvas.addEventListener('click', e => {
            const p = this.picture.place(e), side = this.picture.width, col = Math.floor(p.x / side * 10), row = Math.floor(p.y / side * 10);
            if (this.canChoose && col >= 0 && col < 10 && row >= 0 && row < 10) this.onSquare?.(row * 10 + col);
        });
        this.canvas.addEventListener('keydown', e => {
            const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -10, ArrowDown: 10 }[e.key];
            if (!by || !this.canChoose) return;
            e.preventDefault();
            this.onSquare?.(this.chosen < 0 ? 24 : clamp(this.chosen + by, 0, 99));
        });
    }

    /**
     * What to draw. vehicles and reports: x, y, half width, half height, truck, one after another. squares: how sure the
     * network is of each square. row: the camera pixels. look: how much the chosen square looks at each pixel. spots: how
     * sure it is of each place along the road ahead.
     */
    set({ title, legend, ...what }) {
        Object.assign(this, { vehicles: [], outline: false, reports: [], squares: null, row: null, look: null, chosen: -1, spots: null, canChoose: false }, what);
        setText(this.title, title); setText(this.legend, legend);
        this.canvas.setAttribute('aria-label', `${title}. ${legend}`);
        this.canvas.style.cursor = this.canChoose ? 'pointer' : 'default';
        this.canvas.tabIndex = this.canChoose ? 0 : -1;
        this.picture.redraw();
    }

    show(g) {
        const side = this.picture.width, cell = side / 10, sx = x => (x + 16) / 32 * side, sy = y => (16 - y) / 32 * side;
        if (!this.vehicles) return;
        const boxes = list => Array.from({ length: list.length / 5 }, (_, i) => { const [x, y, w, h, truck] = list.slice(i * 5, i * 5 + 5); return [sx(x - w), sy(y + h), sx(x + w) - sx(x - w), sy(y - h) - sy(y + h), truck]; });
        g.save(); g.beginPath(); g.rect(0, 0, side, side); g.clip();
        box(g, 0, 0, side, side, ink.back);
        this.squares?.forEach((v, i) => { if (v > 0.03) box(g, i % 10 * cell, Math.floor(i / 10) * cell, cell, cell, mix(ink.back, ink.red, v)); });
        // One spot can never be certain for long, so the strongest one sets the brightness.
        this.spots?.forEach((v, i) => { const x = i * 2 - this.spots.length + 1, sure = Math.min(1, v * 1.8); if (sure > 0.05) box(g, sx(x - 1), sy(13.5), sx(x + 1) - sx(x - 1), sy(10.5) - sy(13.5), mix(ink.back, ink.red, sure)); });
        for (let i = 0; i <= 10; i++) { stroke(g, [[i * cell, 0], [i * cell, side]], ink.line, 1); stroke(g, [[0, i * cell], [side, i * cell]], ink.line, 1); }
        const most = this.look && Math.max(1e-6, ...this.look);
        this.look?.forEach((v, i) => {
            const t = v / most, from = ((i - 4) / 64 * 360 - 90) * Math.PI / 180;
            if (t < 0.06) return;
            g.beginPath(); g.moveTo(sx(0), sy(0)); g.arc(sx(0), sy(0), side * 0.72, from, from + 2 * Math.PI / 64); g.fillStyle = fade(ink.blue, (20 + 120 * t) / 255); g.fill();
        });
        for (const [x, y, w, h, truck] of boxes(this.vehicles)) {
            rounded(g, x, y, w, h, 3);
            if (!this.outline) { g.fillStyle = truck ? ink.lineStrong : ink.muted; g.fill(); }
            g.strokeStyle = ink.text2; g.lineWidth = 1.4; g.stroke();
        }
        for (const [x, y, w, h] of boxes(this.reports)) frame(g, x, y, w, h, ink.amber, 2.2, [6, 4]);
        if (this.chosen >= 0) frame(g, this.chosen % 10 * cell, Math.floor(this.chosen / 10) * cell, cell, cell, ink.blue, 2.5);
        const x = sx(-1), y = sy(2.3), w = sx(1) - x, h = sy(-2.3) - y;
        rounded(g, x, y, w, h, 4); g.fillStyle = ink.text; g.fill();
        box(g, x + w * 0.18, y + h * 0.24, w * 0.64, h * 0.16, ink.back);
        g.restore();
        if (this.row) this.strip(g, side + 8, side, most);
    }

    /** Straight ahead is in the middle, and both ends look backwards. */
    strip(g, y, side, most) {
        const w = side / 64, high = 24;
        for (let i = 0; i < 64; i++) {
            const p = (i + 36) % 64;
            box(g, i * w, y, w + 0.6, high, mix(screen.black, screen.white, this.row[p]));
            if (this.look && this.look[p] / most > 0.06) box(g, i * w, y + high + 1, w + 0.6, 4, fade(ink.blue, 0.25 + this.look[p] / most));
        }
        frame(g, 0.5, y, side - 1, high, ink.lineStrong);
        for (let c = 0; c < 8; c++) stroke(g, [[(c * 8 + 4) * w, y], [(c * 8 + 4) * w, y + high]], ink.lineStrong, 1);
        ['back', 'left', 'front', 'right', 'back'].forEach((name, i) => write(g, name, font.small, ink.muted, side * i / 4, y + high + 14, { align: ['left', 'center', 'center', 'center', 'right'][i] }));
    }
}

/** One small picture from the forward camera, and what the network says about it. */
class FrontView {
    constructor(root) {
        this.canvas = make('canvas', { role: 'img', 'aria-label': 'A small picture of the road ahead' });
        this.rows = make('tbody');
        root.replaceChildren(make('h2', { class: 'kicker' }, 'What the forward camera sees'), this.canvas,
            make('table', { class: 'answers' }, make('thead', {}, make('tr', {}, ...['Question', 'Network says', 'Truth'].map(t => make('th', { scope: 'col' }, t)))), this.rows));
        this.picture = new Picture(this.canvas, g => {
            const size = this.picture.width / 20;
            this.pixels?.forEach((v, i) => box(g, i % 20 * size, Math.floor(i / 20) * size, size + 0.6, size + 0.6, mix(screen.black, screen.white, v)));
        });
    }

    /** One line per question: the question, the network's answer, the truth, and whether it is right (null: no answer yet). */
    set(pixels, lines) {
        this.pixels = pixels;
        this.rows.replaceChildren(...lines.map(([name, said, truth, ok]) => make('tr', {}, make('th', { scope: 'row' }, name), make('td', { class: ok == null ? '' : ok ? 'right' : 'wrong' }, said), make('td', {}, truth))));
        this.picture.redraw();
    }
}

/** A few numbers as bars, with sentences under them. Each row is a label, a share from 0 to 1 or null, its text, and a kind. */
function showBars(root, title, rows, note) {
    const key = JSON.stringify([title, rows, note]);
    if (root.dataset.key === key) return;
    root.dataset.key = key;
    root.replaceChildren(make('h2', { class: 'kicker' }, title), ...rows.map(([label, value, text, kind]) => {
        const bar = make('div', { class: `bar ${kind}` });
        bar.style.setProperty('--share', clamp(value || 0, 0, 1));
        return make('div', { class: 'score' }, make('span', {}, label), make('b', { class: value == null ? 'none' : '' }, value == null ? 'not trained yet' : text), bar);
    }), ...note.split('\n\n').map(t => make('p', {}, t)));
}
