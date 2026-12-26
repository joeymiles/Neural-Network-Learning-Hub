// The mind map. Three views, each with its own address: the whole course, one stage (#/map/stage/2) and one lesson (#/map/7).
var MapView = (function () {
  var NS = "http://www.w3.org/2000/svg", ruler = document.createElement("canvas").getContext("2d");
  var STATES = { known: "Known", partly: "Started", missed: "Has missed questions", fresh: "New" };
  function shape(tag, props) {
    var node = document.createElementNS(NS, tag);
    for (var k in props) if (props[k] !== null && props[k] !== undefined) { if (k === "text") node.textContent = props[k]; else node.setAttribute(k, props[k]); }
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) [].concat(arguments[i]).forEach(function (c) { node.appendChild(c); });
    return node;
  }
  function wrap(text, width, font) {
    ruler.font = font + " " + getComputedStyle(document.body).fontFamily;
    var lines = [], now = "";
    text.split(" ").forEach(function (word) { var next = now ? now + " " + word : word; if (now && ruler.measureText(next).width > width) { lines.push(now); now = word; } else now = next; });
    lines.push(now); return lines;
  }
  function lessonsIn(stage) { return LESSONS.filter(function (l) { return l.stage === stage; }); }
  // What the reader has done with a lesson so far.
  function state(l) {
    if (missed(false).some(function (q) { return lessonOf(q) === l.n; })) return "missed";
    if (saved.read[l.n] && saved.best[l.n] >= 0.8) return "known";
    return saved.read[l.n] || saved.best[l.n] !== undefined || goalsDone(l) ? "partly" : "fresh";
  }
  function fill(l) { return saved.map === "me" ? "k-" + state(l) : "s-" + l.stage; }
  function name(l) { return l.n + ". " + MAP[l.n - 1].short; }
  function curve(x1, y1, x2, y2, cls) { var m = (x1 + x2) / 2; return shape("path", { class: cls, d: "M" + x1 + "," + y1 + " C" + m + "," + y1 + " " + m + "," + y2 + " " + x2 + "," + y2 }); }

  function pill(l, x, y, w, h, href, label) {
    return shape("a", { href: href, class: "map-node " + fill(l), "aria-label": label + (saved.map === "me" ? " " + STATES[state(l)] + "." : "") },
      shape("rect", { class: "map-pill", x: x, y: y, width: w, height: h, rx: h / 2 }), shape("text", { x: x + w / 2, y: y + h / 2 + 5, "text-anchor": "middle", class: "map-name", text: name(l) }));
  }
  function head(i, x, y, w, href) {
    var s = HUB.stages[i], body = [shape("rect", { class: "map-head", x: x, y: y, width: w, height: 48, rx: 24 }), shape("circle", { class: "map-dot", cx: x + 25, cy: y + 24, r: 15 }),
      shape("text", { x: x + 25, y: y + 29.5, "text-anchor": "middle", class: "map-num", text: String(i + 1) }), shape("text", { x: x + 50, y: y + 21, class: "map-title", text: s.title }), shape("text", { x: x + 50, y: y + 38, class: "map-ask", text: s.ask })];
    return href ? shape("a", { href: href, class: "map-node", "aria-label": "Stage " + (i + 1) + ": " + s.title + ". " + plural(lessonsIn(i).length, "lesson") + ". Zoom in." }, body) : shape("g", {}, body);
  }

  // ---- the whole course ----
  var ROW = 40, GAP = 34;
  function tallness(i) { return 48 + 8 + lessonsIn(i).length * ROW; }
  function branch(i, x, y, w, flip) {
    var list = lessonsIn(i), stem = flip ? x + w - 14 : x + 14, px = flip ? x : x + 30, out = [];
    out.push(shape("path", { class: "map-stem", d: "M" + stem + "," + (y + 48) + " V" + (y + 56 + (list.length - 1) * ROW + 16) }));
    list.forEach(function (l, k) { var py = y + 56 + k * ROW; out.push(shape("path", { class: "map-stem", d: "M" + stem + "," + (py + 16) + " H" + (flip ? px + w - 30 : px) })); out.push(pill(l, px, py, w - 30, 32, "#/map/" + l.n, "Lesson " + l.n + ": " + l.title + ". Show its ideas.")); });
    out.unshift(head(i, x, y, w, "#/map/stage/" + (i + 1)));
    return out;
  }
  function whole(W) {
    var lines = [], nodes = [], H, cx, cy;
    if (W >= 740) {                      // the numbers read clockwise from the top right
      var right = [0, 1, 2], left = [5, 4, 3], bw = Math.min(300, (W - 190) / 2);
      var sum = function (ids) { return ids.reduce(function (s, i) { return s + tallness(i); }, 0) + (ids.length - 1) * GAP; };
      var tall = Math.max(sum(right), sum(left)); H = tall + 24; cx = W / 2; cy = H / 2;
      [[right, W - bw - 4, false], [left, 4, true]].forEach(function (side) {
        var y = 12 + (tall - sum(side[0])) / 2;
        side[0].forEach(function (i) { lines.push(curve(cx, cy, side[2] ? side[1] + bw : side[1], y + 24, "map-limb")); nodes.push([i, branch(i, side[1], y, bw, side[2])]); y += tallness(i) + GAP; });
      });
      nodes.sort(function (a, b) { return a[0] - b[0]; });
    } else {                             // one column, hung on a rail
      var y = 130, w = Math.min(W - 34, 420), last; cx = Math.min(W / 2, 170); cy = 48;
      HUB.stages.forEach(function (s, i) { lines.push(shape("path", { class: "map-limb", d: "M10," + (y - 6) + " Q10," + (y + 24) + " 30," + (y + 24) })); nodes.push([i, branch(i, 26, y, w, false)]); last = y; y += tallness(i) + GAP; });
      lines.push(shape("path", { class: "map-limb", d: "M" + cx + "," + cy + " C40," + cy + " 10," + (cy + 20) + " 10," + (cy + 70) + " V" + (last - 6) })); H = y - GAP + 10;
    }
    return [H, lines, nodes.map(function (n) { return n[1]; }).reduce(function (a, b) { return a.concat(b); }, []), [shape("ellipse", { class: "map-center", cx: cx, cy: cy, rx: 82, ry: 42 }), shape("text", { x: cx, y: cy - 2, "text-anchor": "middle", class: "map-center-text", text: "Neural networks" }), shape("text", { x: cx, y: cy + 16, "text-anchor": "middle", class: "map-center-sub", text: "from neuron to chatbot" })]];
  }

  // ---- one stage, or one lesson with the meaning of each idea ----
  function spread(W, stage, only) {
    var lines = [], nodes = [], wide = W >= 640, pw = Math.min(wide ? 270 : W - 40, 300), y = 76, list = only ? [only] : lessonsIn(stage);
    var tx = wide ? 34 + pw + 74 : 62, room = Math.max(160, W - tx - 12), start = 12 + 24, end = y;
    list.forEach(function (l) {
      var ideas = MAP[l.n - 1].ideas.map(function (d) { return { word: d[0], part: d[2], text: only ? wrap(d[1], room, "14px") : [] }; });
      var tall = ideas.reduce(function (s, d) { return s + (only ? 30 + d.text.length * 19 : wide ? 27 : 32); }, 0), box = wide ? Math.max(tall, 44) : tall + 58;
      var py = wide ? y + box / 2 - 20 : y, ty = wide ? y + (box - tall) / 2 : y + 52, color = fill(l);
      lines.push(shape("path", { class: "map-stem", d: "M20," + (py + 20) + " H34" })); end = py + 20;
      nodes.push(pill(l, 34, py, pw, 40, only ? "#/lesson/" + l.n : "#/map/" + l.n, "Lesson " + l.n + ": " + l.title + (only ? ". Open the lesson." : ". Show what each idea means.")));
      if (!wide) lines.push(shape("path", { class: "map-twig " + color, d: "M46," + (py + 40) + " V" + (ty + tall - (only ? 19 * ideas[ideas.length - 1].text.length + 16 : 16)) }));
      ideas.forEach(function (d) {
        var my = ty + (only ? 13 : wide ? 13 : 16), h = only ? 30 + d.text.length * 19 : wide ? 27 : 32;
        lines.push(wide ? curve(34 + pw, py + 20, tx - 12, my, "map-twig " + color) : shape("path", { class: "map-twig " + color, d: "M46," + my + " H" + (tx - 10) }));
        nodes.push(shape("a", { href: "#/lesson/" + l.n + "/" + (d.part + 1), class: "map-node map-idea", "aria-label": d.word + (only ? ": " + d.text.join(" ") : ".") + " Lesson " + l.n + ", part " + (d.part + 1) + "." },
          [shape("rect", { class: "map-hit", x: tx - 6, y: ty, width: only ? room + 8 : Math.min(room, 230), height: h - 3, rx: 6 }), shape("text", { x: tx, y: my + 5, class: "map-word", text: d.word })].concat(d.text.map(function (t, k) { return shape("text", { x: tx, y: my + 25 + k * 19, class: "map-text", text: t }); }))));
        ty += h;
      });
      y += box + (wide ? 26 : 22);
    });
    lines.unshift(shape("path", { class: "map-stem", d: "M20," + (start + 24) + " V" + end }));
    return [y, lines, [head(stage, 4, 12, Math.min(W - 8, 330), only ? "#/map/stage/" + (stage + 1) : null)].concat(nodes), []];
  }

  function draw(frame, stage, lesson) {
    var W = Math.max(280, Math.floor(frame.clientWidth)), d = stage === null ? whole(W) : spread(W, stage, lesson);
    var svg = shape("svg", { class: "map", viewBox: "0 0 " + W + " " + Math.ceil(d[0]), width: W, height: Math.ceil(d[0]), role: "group", "aria-label": lesson ? "Ideas of lesson " + lesson.n : stage === null ? "Mind map of the course" : "Mind map of stage " + (stage + 1) }, d[1], d[2], d[3]);
    // Zooming in: the drawing moves toward what was clicked, then the next view takes over.
    svg.addEventListener("click", function (e) {
      var a = e.target.closest("a"), to = a && a.getAttribute("href");
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || to.indexOf("#/map/") !== 0 || window.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
      e.preventDefault(); if (svg.zooming) return; svg.zooming = true;
      var b = a.getBBox(), H = Math.ceil(d[0]), w = Math.min(W, Math.max(b.width * 1.5, W * 0.45)), h = w * H / W, x = clamp(b.x + b.width / 2 - w / 2, 0, W - w), y = clamp(b.y + b.height / 2 - h / 2, 0, H - h), t0 = performance.now();
      if (stage !== null) { travel(to); return; }
      (function step(t) {
        if (!svg.isConnected) return;
        var p = clamp((t - t0) / 260, 0, 1), k = p * p * (3 - 2 * p);
        svg.setAttribute("viewBox", [x * k, y * k, W + (w - W) * k, H + (h - H) * k].join(" ")); svg.style.opacity = 1 - 0.6 * k;
        if (p < 1) requestAnimationFrame(step); else travel(to);
      })(t0);
    });
    swap(frame, svg);
  }

  function page(kind, more) {
    var lesson = null, stage = null;
    if (kind === "stage") { stage = +more - 1; if (!HUB.stages[stage]) return null; }
    else if (kind) { lesson = LESSONS[kind - 1]; if (!lesson) return null; stage = lesson.stage; }
    var frame = el("div", { class: "map-frame" }), key = el("div", { class: "map-key" }), here = lesson ? "#/map/" + lesson.n : stage !== null ? "#/map/stage/" + (stage + 1) : "#/map";
    function paint() {
      if (!frame.isConnected) return;
      draw(frame, stage, lesson);
      swap(key, saved.map === "me" ? Object.keys(STATES).map(function (s) { return el("span", { class: "map-chip k-" + s }, el("i", { "aria-hidden": "true" }), STATES[s]); }) : el("span", { class: "note", text: "Each stage has its own color." }));
    }
    var pick = el("select", { "aria-label": "Zoom to", onchange: function () { travel(pick.value); } }, el("option", { value: "#/map", text: "The whole course" }), HUB.stages.map(function (s, i) {
      return el("optgroup", { label: "Stage " + (i + 1) }, el("option", { value: "#/map/stage/" + (i + 1), text: "Stage " + (i + 1) + ": " + s.title }), lessonsIn(i).map(function (l) { return el("option", { value: "#/map/" + l.n, text: "Lesson " + name(l) }); }));
    }));
    pick.value = here;
    var color = choices("Color by", [["stage", "Stage"], ["me", "What I know"]], saved.map === "me" ? "me" : "stage", function (v) { saved.map = v; save(); paint(); });
    var tip = lesson ? "Click an idea to read about it in the lesson." : stage === null ? "Start in the middle and follow the numbers. Click a stage to see its ideas, or a lesson to see what each idea means." : "Click a lesson to see what each idea means, or an idea to read about it.";
    setTimeout(paint, 0);
    window.addEventListener("resize", paint); closers.push(function () { window.removeEventListener("resize", paint); });
    return ["Mind map", [el("h1", { text: lesson ? "Mind map: " + lesson.title : stage === null ? "Mind map" : "Mind map: " + HUB.stages[stage].title }), el("p", { class: "lead", text: tip }),
      el("div", { class: "map-bar" }, el("label", { class: "map-pick" }, el("span", { class: "choice-label", text: "Zoom to" }), pick), color, key),
      stage !== null ? el("div", { class: "row" }, link("#/map", "Whole course", "btn"), lesson ? link("#/map/stage/" + (stage + 1), "Stage " + (stage + 1), "btn") : null, lesson ? link("#/lesson/" + lesson.n, "Open lesson " + lesson.n, "btn main") : null) : null,
      frame,
      stage === null ? el("section", { class: "outline" }, el("h2", { text: "The map as a list" }), el("p", { class: "note", text: "A good way to review: read an idea, say out loud what it means, then look it up." }), HUB.stages.map(function (s, i) {
        return el("details", null, el("summary", { text: "Stage " + (i + 1) + ": " + s.title }), lessonsIn(i).map(function (l) {
          return el("div", { class: "outline-lesson" }, el("h3", null, link("#/lesson/" + l.n, l.n + ". " + l.title)), el("dl", { class: "terms" }, MAP[l.n - 1].ideas.map(function (d) { return [el("dt", null, link("#/lesson/" + l.n + "/" + (d[2] + 1), d[0])), el("dd", { text: d[1] })]; })));
        }));
      })) : null]];
  }
  return { page: page };
})();
