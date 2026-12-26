// The exercises that go further into training, in lessons 2 to 5.

EXERCISES.race = {
  title: "Race down a narrow valley",
  intro: "You look at a valley from above. The darker, the deeper, and the ring marks the bottom. Up and down the picture the sides are steep, and from left to right the floor is nearly flat. Send each optimizer down, and find a learning rate that suits it.",
  goals: [["plain", "Reach the bottom with plain steps"], ["bounce", "Raise the learning rate until plain steps shoot out of the valley"], ["beat", "Get there with Momentum or Adam in less than half the steps"]],
  run: function (box, task) {
    var kinds = { plain: "Plain steps", momentum: "Momentum", adam: "Adam" }, start = [-3.6, 1.5], most = 400;
    var kind = "plain", place = { plain: 40, momentum: 40, adam: 60 }, best = {}, paths = {}, now, words = el("p", { class: "note big", "aria-live": "polite" }), table = el("div");
    function toRate(v) { return Math.pow(10, -3 + v / 100 * 3); }
    // The loss is (across² + 60 × up²) ÷ 20, so these are its two slopes.
    function slope(p) { return [p[0] / 10, 6 * p[1]]; }
    function fresh() { now = { p: start.slice(), m: [0, 0], v: [0, 0], n: 0, path: [start.slice()], end: "" }; }
    // One step of each optimizer, written the way the papers do.
    function step() {
      var g = slope(now.p), r = toRate(place[kind]); now.n++;
      for (var i = 0; i < 2; i++) {
        if (kind === "plain") now.p[i] -= r * g[i];
        else if (kind === "momentum") { now.m[i] = 0.9 * now.m[i] + g[i]; now.p[i] -= r * now.m[i]; }
        else {
          now.m[i] = 0.9 * now.m[i] + 0.1 * g[i]; now.v[i] = 0.999 * now.v[i] + 0.001 * g[i] * g[i];
          now.p[i] -= r * (now.m[i] / (1 - Math.pow(0.9, now.n))) / (Math.sqrt(now.v[i] / (1 - Math.pow(0.999, now.n))) + 1e-8);
        }
      }
      now.path.push(now.p.slice());
      // At the bottom means close to it and nearly at rest, so that rushing past does not count.
      var q = now.path[now.path.length - 2], move = Math.hypot(now.p[0] - q[0], now.p[1] - q[1]);
      if (Math.hypot(now.p[0], now.p[1]) < 0.12 && move < 0.05) now.end = "there";
      else if (Math.abs(now.p[1]) > 6 || Math.abs(now.p[0]) > 12) now.end = "out";
      else if (now.n >= most) now.end = "time";
    }
    var view = drawing(560, 260, "A narrow valley from above, with the path of the steps", function (c, W, H) {
      function px(x) { return (x + 4.5) / 9 * W; } function py(y) { return H / 2 - y / 4.2 * H; }
      c.fillStyle = color("bg2"); c.fillRect(0, 0, W, H);
      [40, 24, 13, 6, 2.2, 0.6, 0.12].forEach(function (v) {
        c.beginPath(); c.ellipse(px(0), py(0), Math.sqrt(20 * v) / 9 * W, Math.sqrt(20 * v / 60) / 4.2 * H, 0, 0, 7);
        c.fillStyle = "rgba(47,124,246,.13)"; c.fill(); c.strokeStyle = "rgba(47,124,246,.35)"; c.lineWidth = 1; c.stroke();
      });
      c.beginPath(); c.arc(px(0), py(0), 9, 0, 7); c.strokeStyle = color("ok"); c.lineWidth = 3; c.stroke();
      Object.keys(paths).forEach(function (k) { if (k !== kind) line(c, paths[k].map(function (p) { return [px(p[0]), py(p[1])]; }), color("ink3"), 1, [3, 4]); });
      var t = now.path.map(function (p) { return [px(p[0]), py(p[1])]; });
      line(c, t, "#e02828", 2); if (t.length < 90) t.forEach(function (p) { dot(c, p[0], p[1], 2.5, "#e02828"); });
      dot(c, t[t.length - 1][0], t[t.length - 1][1], 7, "#e02828", "#fff"); say(c, "start", px(start[0]), py(start[1]) - 14, color("ink"), "center");
    });
    function show() {
      view.paint();
      words.textContent = now.end === "there" ? kinds[kind] + " reached the bottom after " + now.n + " steps." : now.end === "out" ? "Out of the valley after " + now.n + " steps. The learning rate is too high for " + kinds[kind].toLowerCase().replace("adam", "Adam") + "."
        : now.end === "time" ? "Not there after " + most + " steps. " + (Math.abs(now.p[1]) > 0.3 ? "It keeps bouncing between the sides." : "It moves too slowly along the floor.") : now.n ? "Step " + now.n : { plain: "Plain steps go straight down the slope, times the learning rate.", momentum: "Momentum keeps 90% of its last movement and adds the new slope.", adam: "Adam gives each direction its own step size." }[kind];
      swap(table, el("table", { class: "small" }, el("thead", null, el("tr", null, el("th", { text: "Optimizer" }), el("th", { text: "Fewest steps so far" }))), el("tbody", null, Object.keys(kinds).map(function (k) { return el("tr", { class: k === kind ? "best" : "" }, el("td", { text: kinds[k] }), el("td", { text: best[k] ? String(best[k]) : "not there yet" })); }))));
    }
    function finish() {
      paths[kind] = now.path;
      if (now.end === "there") { best[kind] = Math.min(best[kind] || 1e9, now.n); if (kind === "plain") task.done("plain"); if (best.plain && Math.min(best.momentum || 1e9, best.adam || 1e9) < best.plain / 2) task.done("beat"); }
      if (now.end === "out" && kind === "plain") task.done("bounce");
      show();
    }
    var run = loop(task, function () { for (var i = 0; i < 2 && !now.end; i++) step(); if (now.end) { finish(); return false; } show(); });
    function reset() { run.stop(); fresh(); show(); }
    var rateBox = slider("Learning rate", 0, 100, 1, place.plain, function (v) { return String(+toRate(v).toPrecision(2)); }, function (v) { place[kind] = v; reset(); });
    fresh();
    add(box, choices("Optimizer", Object.keys(kinds).map(function (k) { return [k, kinds[k]]; }), kind, function (v) { kind = v; rateBox.set(place[v]); reset(); }), el("div", { class: "pan" }, view),
      el("div", { class: "ex-grid" }, el("div", { class: "ex-side" }, rateBox, el("div", { class: "row" }, button("Go", function () { reset(); run.start(); }, true), button("One step", function () { run.stop(); if (now.end) fresh(); step(); if (now.end) finish(); else show(); }))), el("div", { class: "ex-side" }, table)), words);
    show();
  }
};

EXERCISES.curves = {
  title: "Slide along the curves",
  intro: "A neuron adds up its inputs, and its curve turns the total into an output. How steep the curve is at that spot decides how much of the blame gets through when training goes backward. Move the total and compare.",
  goals: [["dead", "Find a total where ReLU lets no blame through"], ["leak", "Go to a total below −1 with Leaky ReLU, and see that a little still gets through"], ["dip", "Find the lowest point of GELU"]],
  run: function (box, task) {
    function bell(x) { return Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI); }
    // The area under the bell curve up to x, by adding up thin slices.
    function area(x) { var s = 0, n = 200, h = x / n; for (var i = 0; i < n; i++) s += bell((i + 0.5) * h) * h; return 0.5 + s; }
    function sigmoid(x) { return 1 / (1 + Math.exp(-x)); }
    var curves = {
      Sigmoid: [sigmoid, function (x) { return sigmoid(x) * (1 - sigmoid(x)); }],
      tanh: [Math.tanh, function (x) { return 1 - Math.tanh(x) * Math.tanh(x); }],
      ReLU: [function (x) { return Math.max(0, x); }, function (x) { return x > 0 ? 1 : 0; }],
      "Leaky ReLU": [function (x) { return x > 0 ? x : 0.01 * x; }, function (x) { return x > 0 ? 1 : 0.01; }],
      GELU: [function (x) { return x * area(x); }, function (x) { return area(x) + x * bell(x); }]
    };
    var kind = "ReLU", at = 1.5, other = "none", info = el("div");
    var view = drawing(460, 340, "The curve, with the output at the chosen total", function (c, W, H) {
      function px(x) { return (x + 4) / 8 * W; } function py(y) { return H - (y + 1.4) / 5.4 * H; }
      c.fillStyle = color("bg2"); c.fillRect(0, 0, W, H);
      line(c, [[0, py(0)], [W, py(0)]], color("ink3"), 1); line(c, [[px(0), 0], [px(0), H]], color("ink3"), 1);
      function draw(k, stroke, width, dash) { var pts = []; for (var x = -4; x <= 4.001; x += 0.05) pts.push([px(x), py(curves[k][0](x))]); line(c, pts, stroke, width, dash); }
      if (other !== "none" && other !== kind) draw(other, color("ink3"), 2, [6, 5]);
      draw(kind, "#e02828", 3);
      var y = curves[kind][0](at), m = curves[kind][1](at);
      line(c, [[px(at - 0.9), py(y - 0.9 * m)], [px(at + 0.9), py(y + 0.9 * m)]], color("blue"), 3);
      line(c, [[px(at), py(0)], [px(at), py(y)]], color("ink2"), 1, [3, 3]); dot(c, px(at), py(y), 7, "#e02828", "#fff");
      say(c, "total →", W - 8, py(0) + 18, color("ink2"), "right"); say(c, "output ↑", px(0) + 8, 16, color("ink2")); say(c, "blue: how steep it is here", 8, H - 10, color("blue"));
    });
    function text(v) { return (Math.abs(v) < 0.0005 ? 0 : v).toFixed(Math.abs(v) < 0.1 ? 3 : 2).replace("-", "−"); }
    function show() {
      var y = curves[kind][0](at), m = curves[kind][1](at); view.paint();
      swap(info, el("table", { class: "small" }, el("tbody", null, [["Total", text(at)], ["Output", text(y)], ["Slope", text(m)]].map(function (r) { return el("tr", null, el("th", { text: r[0] }), el("td", { text: r[1] })); }))),
        el("p", { class: "note", text: m === 0 ? "Slope zero: nothing gets through. If a neuron sits here for every example, it stops learning." : m < 0 ? "Here the curve goes down while the total goes up. That is the dip of GELU." : kind === "GELU" && Math.abs(m) < 0.03 && at < 0 ? "This is the lowest point, about −0.17. Just here the slope is zero, but on both sides it is not." : kind === "Leaky ReLU" && at < 0 ? "1% gets through. That is little, but enough to climb out over time." : m < 0.05 ? "Almost flat. Hardly any blame gets through." : m > 1.005 ? "For a short stretch, GELU is a bit steeper than 1." : "About " + percent(m) + " of the blame gets through." }));
      if (kind === "ReLU" && m === 0) task.done("dead");
      if (kind === "Leaky ReLU" && at < -1) task.done("leak");
      if (kind === "GELU" && Math.abs(at + 0.75) < 0.076) task.done("dip");
    }
    var names = Object.keys(curves);
    add(box, el("div", { class: "ex-grid" }, view, el("div", { class: "ex-side" }, choices("Curve", names, kind, function (v) { kind = v; show(); }),
      slider("Total of the neuron", -4, 4, 0.05, at, text, function (v) { at = v; show(); }), picker("Draw another one beside it", [["none", "None"]].concat(names.map(function (n) { return [n, n]; })), other, function (v) { other = v; show(); }), info)));
    show();
  }
};

EXERCISES.signal = {
  title: "Send a signal through 30 layers", toy: "The network is real, with 64 neurons in each layer and random weights, but it isn't trained. It only shows what happens at the start.",
  intro: "Numbers go in on the left and pass through 30 layers. Then the blame comes back from the right. The bars show how large the numbers are in each layer. From one dashed line to the next, the size changes a thousandfold.",
  goals: [["fade", "Make the blame fade to less than a thousandth on its way back"], ["blow", "Make it grow to more than a thousand times"], ["size", "ReLU without normalization: find a weight size that keeps both in range"], ["norm", "Set the weight size to 2.0 and let normalization keep both in range"]],
  run: function (box, task) {
    var N = 64, L = 30, kind = "ReLU", size = 1.2, norm = false, seed = 1, info = el("p", { class: "note big", "aria-live": "polite" }), out;
    function rms(v) { return Math.sqrt(v.reduce(function (s, x) { return s + x * x; }, 0) / v.length); }
    function work() {
      var r = makeRandom(seed), W = [], kept = [], a = [], i, j, l, f = CURVES[kind].f, slope = CURVES[kind].slope;
      for (i = 0; i < N; i++) a.push(gaussian(r));
      var forward = [], backward = [];
      for (l = 0; l < L; l++) {
        var w = [], z = []; for (i = 0; i < N * N; i++) w.push(gaussian(r) * size / Math.sqrt(N));
        for (i = 0; i < N; i++) { var s = 0; for (j = 0; j < N; j++) s += w[i * N + j] * a[j]; z.push(s); }
        var spread = 1;
        if (norm) { var mean = z.reduce(function (p, x) { return p + x; }, 0) / N; z = z.map(function (x) { return x - mean; }); spread = rms(z) || 1; z = z.map(function (x) { return x / spread; }); }
        a = z.map(f); W.push(w); kept.push({ z: z, a: a, spread: spread }); forward.push(rms(a));
      }
      var d = []; for (i = 0; i < N; i++) d.push(gaussian(r));
      for (l = L - 1; l >= 0; l--) {
        var k = kept[l]; d = d.map(function (x, n) { return x * slope(k.a[n]); });
        if (norm) { var m = d.reduce(function (p, x) { return p + x; }, 0) / N, along = d.reduce(function (p, x, n) { return p + x * k.z[n]; }, 0) / N; d = d.map(function (x, n) { return (x - m - k.z[n] * along) / k.spread; }); }
        var back = []; for (j = 0; j < N; j++) { var t = 0; for (i = 0; i < N; i++) t += W[l][i * N + j] * d[i]; back.push(t); }
        d = back; backward[l] = rms(d);
      }
      return { forward: forward, backward: backward };
    }
    function graph(which, name, hue) {
      return drawing(420, 210, name, function (c, W, H) {
        var top = 22, base = H - 22, high = base - top;
        c.fillStyle = color("bg2"); c.fillRect(0, 0, W, H);
        function y(v) { return base - (clamp(Math.log10(v || 1e-99), -6, 6) + 6) / 12 * high; }
        [-6, -3, 0, 3, 6].forEach(function (p) { var h = y(Math.pow(10, p)); line(c, [[56, h], [W, h]], color("line"), 1, p ? [3, 4] : []); say(c, { "-6": "millionth", "-3": "1/1,000", 0: "1", 3: "1,000", 6: "million" }[p], 50, h + 4, color("ink2"), "right", 11); });
        out[which].forEach(function (v, i) { var x = 60 + i * (W - 64) / L, a = y(v), b = y(1); c.fillStyle = hue; c.fillRect(x, Math.min(a, b) - 1, (W - 64) / L - 3, Math.abs(a - b) + 2); });
        say(c, "layer 1", 60, H - 6, color("ink2"), "left", 11); say(c, "layer 30", W - 4, H - 6, color("ink2"), "right", 11);
      });
    }
    out = work();
    var one = graph("forward", "Size of the numbers going forward, layer by layer", "#e02828"), two = graph("backward", "Size of the blame going backward, layer by layer", "#2f7cf6");
    function words(v) { return v < 1e-6 ? "less than a millionth" : v > 1e6 ? "over a million" : v < 0.001 ? "1/" + commas(1 / v) : v < 10 ? v.toFixed(v < 0.1 ? 3 : 2) : commas(v); }
    function show() {
      out = work(); one.paint(); two.paint();
      var a = out.forward[L - 1], b = out.backward[0], fine = function (v) { return v > 0.1 && v < 10; };
      info.textContent = "At the last layer the numbers have a size of " + words(a) + ". The blame that gets back to layer 1 has a size of " + words(b) + ". It started at about 1. " + (b < 0.001 ? "That is a vanishing gradient." : b > 1000 ? "That is an exploding gradient." : fine(a) && fine(b) ? "Both stay in range, so every layer can learn." : "It drifts, but not by much yet.");
      if (b < 0.001) task.done("fade"); if (b > 1000) task.done("blow");
      if (fine(a) && fine(b)) { if (!norm && kind === "ReLU") task.done("size"); if (norm && size === 2) task.done("norm"); }
    }
    add(box, el("div", { class: "ex-pair" }, el("figure", null, one, el("figcaption", { text: "Forward: size of the numbers" })), el("figure", null, two, el("figcaption", { text: "Backward: size of the blame" }))), info,
      el("div", { class: "row wide" }, slider("Weight size", 0.5, 2.5, 0.1, size, function (v) { return v.toFixed(1) + (v === 1 ? " (Xavier)" : v === 1.4 ? " (about He)" : ""); }, function (v) { size = v; show(); }),
        choices("Curve", ["Sigmoid", "tanh", "ReLU"], kind, function (v) { kind = v; show(); }), choices("Normalization", [["no", "Off"], ["yes", "On"]], "no", function (v) { norm = v === "yes"; show(); })),
      el("div", { class: "row" }, button("New random weights", function () { seed++; show(); })));
    show();
  }
};

EXERCISES.alarm = {
  title: "Set the alarm", toy: "The scores are made up. They stand for the answers of a network that is good but not perfect.",
  intro: "A network gave each of 1,000 servers a score from 0 to 1 for how likely it is to fail. Only 20 really do. You choose the score from which it raises an alarm.",
  goals: [["never", "Set it so that no alarm is ever raised, and look at the share of right answers"], ["catch", "Catch at least 18 of the 20, and see how many false alarms that costs"], ["best", "Find a setting with an F1 score of at least 0.6"]],
  run: function (box, task) {
    var limit = 0.75, info = el("div"), r = makeRandom(11), list = [];
    for (var i = 0; i < 1000; i++) { var bad = i < 20; list.push({ bad: bad, score: 1 / (1 + Math.exp(-((bad ? 1.1 : -2.6) + gaussian(r) * (bad ? 1.35 : 1.1)))) }); }
    function count(at) { var c = { caught: 0, missed: 0, wrong: 0, fine: 0 }; list.forEach(function (s) { c[s.score >= at ? (s.bad ? "caught" : "wrong") : (s.bad ? "missed" : "fine")]++; }); return c; }
    var view = drawing(460, 210, "The servers by score, with the alarm line", function (c, W, H) {
      var bins = 40, a = new Array(bins).fill(0), b = new Array(bins).fill(0), px = function (v) { return 10 + v * (W - 20); };
      c.fillStyle = color("bg2"); c.fillRect(0, 0, W, H);
      list.forEach(function (s) { (s.bad ? b : a)[Math.min(bins - 1, Math.floor(s.score * bins))]++; });
      c.fillStyle = "rgba(224,40,40,.12)"; c.fillRect(px(limit), 0, W - px(limit), H);
      // The square root keeps the few failing servers visible beside the many healthy ones.
      var most = Math.sqrt(Math.max.apply(null, a)), w = (W - 20) / bins;
      a.forEach(function (n, k) { var h = Math.sqrt(n) / most * (H - 70); c.fillStyle = "#2f7cf6"; c.fillRect(10 + k * w, H - 24 - h, w * 0.46, h); });
      b.forEach(function (n, k) { var h = Math.sqrt(n) / most * (H - 70); c.fillStyle = "#e02828"; c.fillRect(10 + (k + 0.48) * w, H - 24 - h, w * 0.46, h); });
      line(c, [[px(limit), 0], [px(limit), H - 20]], color("ink"), 2);
      say(c, limit > 0.75 ? "alarm from here →" : "← no alarm | alarm →", clamp(px(limit), 70, W - 60), 16, color("ink"), limit > 0.75 ? "right" : "center");
      say(c, "score 0", 10, H - 6, color("ink2")); say(c, "score 1", W - 10, H - 6, color("ink2"), "right"); say(c, "blue: fine, red: failing", W / 2, H - 6, color("ink2"), "center");
    });
    function show() {
      var c = count(limit), alarms = c.caught + c.wrong, p = alarms ? c.caught / alarms : 0, q = c.caught / 20, f = p + q ? 2 * p * q / (p + q) : 0, right = (c.caught + c.fine) / 1000; view.paint();
      swap(info, el("table", { class: "small" }, el("thead", null, el("tr", null, ["", "Alarm", "No alarm"].map(function (t) { return el("th", { text: t }); }))), el("tbody", null,
        el("tr", null, el("th", { text: "Really failing" }), el("td", { text: c.caught + " caught" }), el("td", { text: c.missed + " missed" })), el("tr", null, el("th", { text: "Really fine" }), el("td", { text: c.wrong + " false alarm" + (c.wrong === 1 ? "" : "s") }), el("td", { text: c.fine + " left alone" })))),
        bars([["Right answers", right, (100 * right).toFixed(1) + "%"], ["Precision", p, alarms ? percent(p) : "no alarms", "blue"], ["Recall", q, percent(q), "blue"], ["F1", f, f.toFixed(2), f >= 0.6 ? "good" : "bad"]]).also(function (b) { b.style.marginTop = "14px"; }),
        el("p", { class: "note", text: !alarms ? "98% right, and not one failure found. This is why the share of right answers misleads here." : q >= 0.9 ? "Nearly everything is caught, but only " + c.caught + " of " + alarms + " alarms are real." : f >= 0.6 ? "A fair balance between false alarms and missed failures." : p > 0.8 ? "Almost every alarm is real, but many failures slip through." : "Move the line and watch precision and recall pull against each other." }));
      if (!alarms) task.done("never"); if (c.caught >= 18) task.done("catch"); if (f >= 0.6) task.done("best");
    }
    add(box, el("div", { class: "ex-grid" }, el("div", { class: "ex-side" }, view, slider("Raise an alarm from a score of", 0.01, 1, 0.01, limit, function (v) { return v.toFixed(2); }, function (v) { limit = v; show(); })), el("div", { class: "ex-side" }, info)));
    show();
  }
};
