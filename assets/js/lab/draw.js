// Colors, and the helpers every picture of the Lab uses. Red is above zero, blue is below.
'use strict';

const palettes = {
    dark: {
        back: '#141414', surface: '#1f1f1f', surface2: '#262626', surface3: '#303030', line: '#383838', lineStrong: '#565656',
        text: '#f5f5f5', text2: '#cccccc', muted: '#a0a0a0', red: '#d42020', redFill: '#c81e1e', redText: '#ff5a50',
        blue: '#6ea4e6', blueDot: '#96c4fa', amber: '#f2b955', green: '#54c882', violet: '#c0a2f5', grid: '#2c2c2c', plus: '#ff7860', minus: '#c8e0ff'
    },
    light: {
        back: '#ffffff', surface: '#f3f3f3', surface2: '#ffffff', surface3: '#e4e4e4', line: '#d9d9d9', lineStrong: '#a6a6a6',
        text: '#111111', text2: '#444444', muted: '#666666', red: '#d42020', redFill: '#c81e1e', redText: '#b81414',
        blue: '#2a6fd0', blueDot: '#1a5fc7', amber: '#8a5200', green: '#18752f', violet: '#6540b5', grid: '#dedede', plus: '#8e0f0f', minus: '#123f86'
    }
};
/** The colors in use. They follow the page's theme. */
const ink = { ...palettes.dark };
/** Camera pictures and drawn digits stay light on dark in both themes, because brightness is what the network reads. */
const screen = { black: '#101010', white: '#f5f5f5' };
const fonts = {
    ui: '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif',
    mono: '"Cascadia Mono", Consolas, ui-monospace, "SF Mono", Menlo, "Liberation Mono", monospace'
};
const font = {
    body: `13px ${fonts.ui}`, small: `12px ${fonts.ui}`, bold: `600 13px ${fonts.ui}`,
    mono: `13px ${fonts.mono}`, monoSmall: `11px ${fonts.mono}`, title: `bold 17px ${fonts.mono}`, huge: `bold 46px ${fonts.mono}`
};

const rgb = Object.fromEntries([palettes.dark, palettes.light, screen].flatMap(Object.values).map(c => [c, [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))]));
const mixed = (a, b, t) => { t = clamp(t, 0, 1); return rgb[a].map((v, i) => Math.round(v + (rgb[b][i] - v) * t)); };
const mix = (a, b, t) => `rgb(${mixed(a, b, t).join()})`;
const fade = (color, alpha) => `rgba(${rgb[color].join()},${clamp(alpha, 0, 1)})`;
/** Gray at 0, red towards 1, blue towards -1. */
const heat = v => v >= 0 ? mix(ink.surface3, ink.red, v) : mix(ink.surface3, ink.blue, -v);

/** A picture that redraws itself at most once per frame, and whenever its size changes. */
class Picture {
    static all = [];
    constructor(canvas, draw) {
        Picture.all.push(this);
        this.canvas = canvas;
        this.draw = draw;
        this.g = canvas.getContext('2d');
        this.width = this.height = 0;
        new ResizeObserver(() => this.redraw()).observe(canvas);
    }

    redraw() {
        if (this.waiting) return;
        this.waiting = true;
        requestAnimationFrame(() => { this.waiting = false; this.paint(); });
    }

    paint() {
        const { clientWidth: w, clientHeight: h } = this.canvas, scale = window.devicePixelRatio || 1;
        if (w < 10 || h < 10) return;
        if (this.canvas.width !== Math.round(w * scale) || this.canvas.height !== Math.round(h * scale)) {
            this.canvas.width = Math.round(w * scale);
            this.canvas.height = Math.round(h * scale);
        }
        this.width = w; this.height = h;
        this.g.setTransform(scale, 0, 0, scale, 0, 0);
        this.g.clearRect(0, 0, w, h);
        this.draw(this.g, w, h);
    }

    /** Where a pointer event happened inside the picture. */
    place(e) { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
}

function stroke(g, points, color, width, dash = []) {
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.setLineDash(dash);
    g.stroke();
    g.setLineDash([]);
}
function disc(g, x, y, r, color) { g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fillStyle = color; g.fill(); }
function ring(g, x, y, r, color, width) { g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.strokeStyle = color; g.lineWidth = width; g.stroke(); }
function box(g, x, y, w, h, color) { g.fillStyle = color; g.fillRect(x, y, w, h); }
function frame(g, x, y, w, h, color, width = 1, dash = []) { g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash); g.strokeRect(x, y, w, h); g.setLineDash([]); }
function rounded(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
function glow(g, x, y, r, color, alpha) {
    const light = g.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, fade(color, alpha)); light.addColorStop(1, fade(color, 0));
    disc(g, x, y, r, light);
}
/** One line of text. Too long for its room, it ends in dots. */
function write(g, text, f, color, x, y, { align = 'left', room = Infinity } = {}) {
    g.font = f; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
    if (g.measureText(text).width > room) {
        while (text.length > 1 && g.measureText(text + '…').width > room) text = text.slice(0, -1);
        text += '…';
    }
    g.fillText(text, x, y);
}
function wrap(g, text, f, room) {
    g.font = f;
    const lines = [''];
    for (const word of text.split(' ')) {
        const last = lines[lines.length - 1], longer = last ? `${last} ${word}` : word;
        if (last && g.measureText(longer).width > room) lines.push(word); else lines[lines.length - 1] = longer;
    }
    return lines;
}

// ---- building the page ---------------------------------------------------------

/** The Lab lives in a shadow root, so its styles and the page's never meet. */
const shadow = document.createElement('div').attachShadow({ mode: 'open' });
const $ = id => shadow.getElementById(id);

/** make('button', { class: 'x', onclick: f }, 'text', child...) */
function make(tag, attributes = {}, ...children) {
    const e = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) {
        if (typeof value === 'function') e[name] = value;
        else if (value === true) e.setAttribute(name, '');
        else if (value !== false && value != null) e.setAttribute(name, value);
    }
    e.append(...children.filter(c => c != null));
    return e;
}
function setText(e, text) { if (e.textContent !== text) e.textContent = text; }

/** Switches the pictures to the light or the dark colors. */
function paintLab(name) {
    shadow.host.dataset.theme = name;
    Object.assign(ink, palettes[name]);
    if (typeof views !== 'undefined' && views) views.Map.setColors();
    for (const p of Picture.all) p.redraw();
}
