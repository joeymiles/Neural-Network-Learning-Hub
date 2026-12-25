// Small building blocks for pages and exercises.
function el(tag, props) {
  var node = document.createElement(tag);
  for (var k in props || {}) {
    var v = props[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === "text") node.textContent = v;
    else if (k === "html") node.innerHTML = v;          // only ever our own content files
    else if (k === "class") node.className = v;
    else if (k.slice(0, 2) === "on") node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (var i = 2; i < arguments.length; i++) add(node, arguments[i]);
  return node;
}
function add(node) { for (var i = 1; i < arguments.length; i++) addOne(node, arguments[i]); }
function addOne(node, child) {
  if (child === null || child === undefined || child === false) return;
  if (Array.isArray(child)) child.forEach(function (c) { add(node, c); });
  else node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
}
function color(name) { return getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim(); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function percent(v) { return Math.round(100 * v) + "%"; }
function commas(v) { return Math.round(v).toLocaleString("en-US"); }

// A labeled slider that shows its value. show turns the number into words.
function slider(label, min, max, step, value, show, change) {
  var out = el("output", { text: show(value) });
  var input = el("input", { type: "range", min: min, max: max, step: step, value: value, "aria-valuetext": show(value) });
  function paint() { out.textContent = show(+input.value); input.setAttribute("aria-valuetext", show(+input.value)); }
  input.addEventListener("input", function () { paint(); change(+input.value); });
  var box = el("label", { class: "slider" }, el("span", null, el("span", { text: label }), out), input);
  box.set = function (v) { input.value = v; paint(); };
  box.enable = function (on) { input.disabled = !on; box.classList.toggle("off", !on); };
  return box;
}
function button(label, click, main) { return el("button", { type: "button", class: main ? "btn main" : "btn", onclick: click, text: label }); }
// A row of choices of which one is on.
function choices(label, list, value, change) {
  var row = el("div", { class: "choices", role: "group", "aria-label": label });
  function paint() { Array.prototype.forEach.call(row.children, function (b) { b.setAttribute("aria-pressed", String(b.value === String(value))); }); }
  list.forEach(function (c) {
    var id = Array.isArray(c) ? c[0] : c, name = Array.isArray(c) ? c[1] : c;
    row.appendChild(el("button", { type: "button", value: String(id), text: name, onclick: function () { value = id; paint(); change(id); } }));
  });
  row.set = function (v) { value = v; paint(); };
  paint();
  return el("div", { class: "choice-box" }, el("span", { class: "choice-label", text: label }), row).also(function (b) { b.set = row.set; });
}
// A drop-down list with its name above it. list: [value, text] pairs.
function picker(label, list, value, change) {
  var pick = el("select", { onchange: function () { change(pick.value); } }, list.map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
  pick.value = String(value); return el("label", { class: "picker" }, el("span", { text: label }), pick);
}
// A part of a page with a heading.
function section(title) { return el("section", null, el("h2", { text: title }), Array.prototype.slice.call(arguments, 1)); }
Element.prototype.also = function (f) { f(this); return this; };

// A drawing that keeps its shape at any width. draw(ctx, w, h) uses the fixed size given here.
function drawing(w, h, label, draw) {
  var canvas = el("canvas", { class: "drawing", role: "img", "aria-label": label });
  canvas.style.aspectRatio = w + " / " + h;
  canvas.style.maxWidth = w + "px";
  canvas.paint = function () {
    var scale = Math.min(3, (window.devicePixelRatio || 1) * Math.max(0.6, (canvas.clientWidth || w) / w));
    var pw = Math.round(w * scale), ph = Math.round(h * scale);
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    var c = canvas.getContext("2d");
    c.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    c.clearRect(0, 0, w, h);
    c.font = "13px " + getComputedStyle(document.body).fontFamily;
    draw(c, w, h);
  };
  canvas.at = function (e) { var r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * w, (e.clientY - r.top) / r.height * h]; };
  return canvas;
}
function say(c, text, x, y, fill, align, size) {
  c.save(); c.fillStyle = fill || color("ink"); c.textAlign = align || "left";
  if (size) c.font = c.font.replace(/\d+px/, size + "px");
  c.fillText(text, x, y); c.restore();
}
function line(c, points, stroke, width, dash) {
  c.save(); c.strokeStyle = stroke; c.lineWidth = width || 1.5; c.setLineDash(dash || []); c.lineJoin = "round";
  c.beginPath(); points.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke(); c.restore();
}
function dot(c, x, y, r, fill, stroke) {
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.stroke(); }
}
// Red for above zero, blue for below, clearer when further from zero. The Lab uses the same two.
function signed(v) { v = clamp(v, -1, 1); return (v >= 0 ? "rgba(224,40,40," : "rgba(47,124,246,") + (0.06 + 0.86 * Math.abs(v)).toFixed(3) + ")"; }

// Bars with a label, a length from 0 to 1 and a text.
function bars(rows) {
  return el("div", { class: "bars" }, rows.map(function (r) {
    return el("div", { class: "bar" }, el("span", { class: "bar-name", text: r[0] }),
      el("span", { class: "bar-track" }, el("span", { class: "bar-fill " + (r[3] || ""), style: "width:" + (100 * clamp(r[1], 0, 1)).toFixed(1) + "%" })),
      el("span", { class: "bar-text", text: r[2] }));
  }));
}
function swap(box) { box.textContent = ""; for (var i = 1; i < arguments.length; i++) add(box, arguments[i]); }
// Calls f once per frame until the exercise is closed or f returns false.
function loop(task, f) {
  var id = 0, on = false;
  function tick(t) { if (!on) return; if (f(t) === false) { on = false; return; } id = requestAnimationFrame(tick); }
  var run = { start: function () { if (!on) { on = true; id = requestAnimationFrame(tick); } }, stop: function () { on = false; cancelAnimationFrame(id); }, on: function () { return on; } };
  task.onClose(run.stop);
  return run;
}
var EXERCISES = {};
