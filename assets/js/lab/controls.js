// The guide, the explanation card and the weight sliders.
'use strict';

/** Teaches: a step of a course, or the coach's view of the current run. */
class Guide {
    constructor(root) {
        this.root = root;
        this.kicker = make('h2', { class: 'kicker' });
        this.title = make('h3');
        this.body = make('p', { class: 'body' });
        this.why = make('p', { class: 'body' });
        this.task = make('p', { class: 'task' });
        // What to do stays in view. A text that is too long scrolls above it.
        this.reading = make('div', { class: 'reading' }, this.body, this.why);
        this.words = make('div', { class: 'words', tabindex: -1 }, this.kicker, this.title, this.reading, this.task);
        this.curveBox = make('canvas', { class: 'curve', hidden: true, role: 'img' });
        this.row = make('div', { class: 'buttons' });
        root.append(make('div', { class: 'teach' }, this.words, this.curveBox), this.row);
        this.curve = null;
        this.picture = new Picture(this.curveBox, g => this.drawCurve(g));
        this.key = null;
        // In a small window, long texts use slightly smaller letters before they need to scroll.
        this.fit = () => { this.words.classList.remove('tight'); if (this.reading.scrollHeight > this.reading.clientHeight + 1 || this.words.scrollHeight > this.words.clientHeight + 1) this.words.classList.add('tight'); };
        new ResizeObserver(this.fit).observe(this.words);
    }

    show({ kicker, title, text, why, task, done = false, tone, linked }) {
        const fresh = this.title.textContent !== title;
        setText(this.kicker, kicker); setText(this.title, title);
        // Words from the glossary get their links. The coach's sentences change with every number, so there only the reason has them.
        (linked ? setLinked : setText)(this.body, text || '');
        setLinked(this.why, why ? `Why: ${why}` : ''); setText(this.task, task || '');
        this.why.hidden = !why; this.task.hidden = !task;
        this.task.classList.toggle('done', done);
        this.root.style.setProperty('--tone', `var(--${tone})`);
        if (fresh) this.words.scrollTop = this.reading.scrollTop = 0;
        this.fit();
    }

    /** Each button is { text, click, primary, on }. On marks the one in use among several. While the same ones show, only what they do changes. */
    buttons(list) {
        this.list = list = list.filter(Boolean);
        const key = list.map(b => `${b.text}|${!!b.primary}|${b.on}`).join();
        if (key === this.key) return;
        this.key = key;
        const focused = this.row.contains(shadow.activeElement) && shadow.activeElement.textContent;
        this.row.replaceChildren(...list.map((b, i) => make('button', { type: 'button', class: b.primary ? 'primary' : '', 'aria-pressed': b.on == null ? null : String(b.on), onclick: () => this.list[i].click() }, b.text)));
        // Whoever uses the keyboard can keep pressing Enter.
        if (focused) ([...this.row.children].find(b => b.textContent === focused && b.hasAttribute('aria-pressed')) || this.row.querySelector('.primary') || this.row.firstElementChild)?.focus({ preventScroll: true });
    }

    /** The activation to draw, and where the chosen neuron is on it. Null hides it. */
    setCurve(kind, sum = null) {
        this.curve = kind; this.sum = sum;
        if (this.curveBox.hidden === !kind) { if (kind) this.picture.redraw(); return; }
        this.curveBox.hidden = !kind;
        this.fit();
        this.picture.redraw();
    }

    drawCurve(g) {
        const kind = this.curve, w = this.picture.width, h = this.picture.height;
        if (!kind) return;
        const y = 22, high = h - 60, bent = /ReLU|GELU/.test(kind), open = bent || kind === 'Linear', reach = 5;
        const low = kind === 'Sigmoid' ? -0.15 : bent ? -0.7 : open ? -5 : -1.2, top = open ? 5 : 1.2;
        const bend = { Sigmoid: x => 1 / (1 + Math.exp(-x)), tanh: Math.tanh, ReLU: x => Math.max(0, x), 'Leaky ReLU': x => x > 0 ? x : 0.01 * x,
            GELU: x => 0.5 * x * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x ** 3))), Linear: x => x }[kind];
        const at = (a, v) => [(clamp(a, -reach, reach) + reach) / (2 * reach) * w, y + high - (clamp(v, low, top) - low) / (top - low) * high];
        write(g, kind, font.monoSmall, ink.text2, w / 2, 9, { align: 'center' });
        box(g, 0, y, w, high, ink.back);
        stroke(g, [at(-reach, 0), at(reach, 0)], ink.lineStrong, 1);
        stroke(g, [at(0, low), at(0, top)], ink.lineStrong, 1);
        stroke(g, Array.from({ length: 61 }, (_, i) => at(-reach + i / 6, bend(-reach + i / 6))), ink.redText, 2);
        if (this.sum == null || !Number.isFinite(this.sum)) return;
        const said = bend(this.sum), dot = at(this.sum, said);
        stroke(g, [dot, at(this.sum, 0)], ink.amber, 1, [2, 3]);
        disc(g, ...dot, 4, ink.amber);
        write(g, `sum ${this.sum.toFixed(2)}`, font.monoSmall, ink.amber, w / 2, y + high + 12, { align: 'center' });
        write(g, `says ${said.toFixed(2)}`, font.monoSmall, ink.amber, w / 2, y + high + 27, { align: 'center' });
    }
}

/** One slider per weight of the selected neuron, with its number to type in. */
class WeightList {
    // The middle of a slider is fine-grained and the ends are coarse. Weights run from -10 to 10.
    static toValue(t) { return Math.sign(t) * t * t * 10; }
    static toPlace(v) { return Math.sign(v) * Math.sqrt(Math.min(1, Math.abs(v) / 10)); }

    constructor(root) {
        Object.assign(this, { root, rows: [], names: '', selected: -1, held: false, onChange() {}, onSelect() {} });
        for (const end of ['pointerup', 'pointercancel']) window.addEventListener(end, () => { this.held = false; });
    }

    get busy() { return this.held || this.root.contains(shadow.activeElement) && shadow.activeElement.type === 'text'; }

    set(names, weights) {
        if (names.join() !== this.names) {
            this.names = names.join();
            this.selected = -1;
            this.rows = names.map((name, i) => this.row(name, i));
            this.root.replaceChildren(...this.rows.map(r => r.root));
            this.root.scrollTop = 0;
        }
        weights.forEach((w, i) => this.show(i, w));
    }

    row(name, i) {
        const slider = make('input', { type: 'range', min: -1000, max: 1000, step: 1, 'aria-label': `Weight of ${name}` });
        const number = make('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', 'aria-label': `Weight of ${name}, as a number` });
        const change = v => { v = clamp(v, -10, 10); this.show(i, v); this.onChange(i, v); };
        const root = make('div', { class: 'weight' }, make('span', {}, name), slider, number);
        slider.addEventListener('pointerdown', () => { this.held = true; });
        root.addEventListener('pointerdown', () => this.select(i));
        root.addEventListener('focusin', () => this.select(i));
        slider.addEventListener('input', () => change(WeightList.toValue(slider.value / 1000)));
        slider.addEventListener('keydown', e => {
            const by = { ArrowLeft: -0.05, ArrowDown: -0.05, ArrowRight: 0.05, ArrowUp: 0.05 }[e.key];
            if (by) { e.preventDefault(); change(this.rows[i].value + by); }
        });
        const take = () => {
            const v = Number(number.value.trim().replace(',', '.').replace('−', '-'));
            if (number.value.trim() && Number.isFinite(v)) { if (v.toFixed(3) !== this.rows[i].value.toFixed(3)) change(v); }
            this.show(i, this.rows[i].value, true);
        };
        number.addEventListener('focus', () => number.select());
        number.addEventListener('blur', take);
        number.addEventListener('keydown', e => {
            if (e.key === 'Enter') { take(); number.select(); }
            if (e.key === 'Escape') { e.stopPropagation(); this.show(i, this.rows[i].value, true); number.blur(); }
        });
        return { root, slider, number, value: 0 };
    }

    show(i, value, force) {
        const r = this.rows[i], place = Math.round(WeightList.toPlace(value) * 1000), at = 50 + place / 20;
        r.value = value;
        r.slider.value = place;
        r.slider.setAttribute('aria-valuetext', value.toFixed(3));
        r.slider.style.setProperty('--fill', `linear-gradient(90deg, transparent ${Math.min(50, at)}%, ${value >= 0 ? 'var(--red)' : 'var(--blue)'} ${Math.min(50, at)}% ${Math.max(50, at)}%, transparent ${Math.max(50, at)}%)`);
        if (force || shadow.activeElement !== r.number) r.number.value = value.toFixed(Math.abs(value) < 10 ? 3 : 1);
    }

    select(i, quietly) {
        if (this.selected !== i) {
            this.rows[this.selected]?.root.classList.remove('picked');
            this.selected = i;
            this.rows[i]?.root.classList.add('picked');
            if (quietly && this.rows[i]) {
                const { offsetTop, offsetHeight } = this.rows[i].root;
                if (offsetTop < this.root.scrollTop || offsetTop + offsetHeight > this.root.scrollTop + this.root.clientHeight) this.root.scrollTop = offsetTop - this.root.clientHeight / 2;
            }
        }
        if (!quietly && i >= 0) this.onSelect(i);
    }
}
