// The exercises of lessons 2 to 6. Each gets a box to draw in and a task object:
//   task.done(id) ticks off a challenge, task.onClose(f) runs f when the reader leaves.
// The goals show as a list of challenges.

function splitMap(c, w, h, answer, step) {        // paints a map from -1 to 1 with the network's answer
  var small = document.createElement("canvas"), s = small.getContext("2d");   // painted small, then stretched without seams
  small.width = Math.round(w / step); small.height = Math.round(h / step);
  for (var y = 0; y < small.height; y++) for (var x = 0; x < small.width; x++) {
    s.fillStyle = signed((answer((x + 0.5) / small.width * 2 - 1, 1 - (y + 0.5) / small.height * 2) * 2 - 1) * 0.6);
    s.fillRect(x, y, 1, 1);
  }
  c.drawImage(small, 0, 0, w, h);
}
function points(c, w, h, data) {
  data.forEach(function (d) { dot(c, (d.x[0] + 1) / 2 * w, (1 - d.x[1]) / 2 * h, 5.5, d.y ? "#e02828" : "#2f7cf6", "#fff"); });
}

EXERCISES.descent = {
  title: "Walk down the valley",
  intro: "The curve is the loss for one single weight. The ball is where the weight is now. Pick a learning rate and take steps.",
  goals: [["fast", "Reach the bottom in 12 steps or fewer"], ["boom", "Pick a learning rate that makes the loss explode"]],
  run: function (box, task) {
    var shape = "smooth", w = -3.4, rate = 0.1, steps = 0, trail = [w], start = -3.4, table = el("div");
    function loss(x) { return shape === "smooth" ? 0.5 * x * x : 0.12 * x * x + 0.9 - 0.9 * Math.cos(2 * (x - 0.0)); }
    function slope(x) { return shape === "smooth" ? x : 0.24 * x + 1.8 * Math.sin(2 * x); }
    var view = drawing(460, 300, "A loss curve with the current weight as a ball", function (c, W, H) {
      function px(x) { return (x + 4.5) / 9 * W; } function py(v) { return H - 34 - v / 9 * (H - 60); }
      var pts = []; for (var x = -4.5; x <= 4.5; x += 0.05) pts.push([px(x), py(loss(x))]);
      line(c, pts, color("ink2"), 2.5);
      var t = trail.slice(-12);
      for (var i = 1; i < t.length; i++) line(c, [[px(t[i - 1]), py(loss(t[i - 1]))], [px(t[i]), py(loss(t[i]))]], color("ink3"), 1, [4, 4]);
      t.forEach(function (x) { dot(c, px(x), py(loss(x)), 3, color("ink3")); });
      if (Math.abs(w) < 4.5) dot(c, px(w), py(loss(w)), 9, "#e02828", "#fff"); else say(c, "The ball has left the picture.", W / 2, 30, color("warn"), "center");
      say(c, "loss ↑", 8, 18, color("ink2")); say(c, "weight →", W - 8, H - 10, color("ink2"), "right");
    });
    function show() {
      view.paint();
      swap(table, el("table", { class: "small" }, el("tbody", null,
        [["Steps", String(steps)], ["Weight", Math.abs(w) > 1e5 ? "huge" : w.toFixed(3)], ["Loss", loss(w) > 1e5 ? "huge" : loss(w).toFixed(3)], ["Gradient", Math.abs(w) > 1e5 ? "huge" : slope(w).toFixed(3)], ["Next step", Math.abs(w) > 1e5 ? "huge" : (-rate * slope(w)).toFixed(3)]].map(function (r) { return el("tr", null, el("th", { text: r[0] }), el("td", { text: r[1] })); }))),
        el("p", { class: "note", text: Math.abs(w) > 6 ? "Every step jumps further up the other side." : Math.abs(slope(w)) < 0.05 && loss(w) > 0.3 ? "The ground is flat here, so it stops. But this is not the deepest point. It is stuck in a small dip." : loss(w) < 0.01 ? "At the bottom. The gradient is near zero, so the steps get tiny by themselves." : steps > 11 && rate < 0.05 ? "It moves the right way, but very slowly." : "Next step = minus the learning rate, times the gradient." }));
    }
    function step() {
      if (Math.abs(w) > 1e6) return false;
      w -= rate * slope(w); steps++; trail.push(w); show();
      if (shape === "smooth" && loss(w) < 0.01 && steps <= 12) task.done("fast");
      if (Math.abs(w) > 20) task.done("boom");
      return !(loss(w) < 1e-5 || Math.abs(w) > 200 || steps > 300);
    }
    var last = 0, run = loop(task, function (t) { if (t - last > 140) { last = t; return step(); } });
    function reset() { run.stop(); w = start; steps = 0; trail = [w]; show(); }
    add(box, el("div", { class: "ex-grid" }, view, el("div", { class: "ex-side" },
      slider("Learning rate", 0, 100, 1, 50, function (v) { return toRate(v).toFixed(toRate(v) < 0.1 ? 3 : 2); }, function (v) { rate = toRate(v); show(); }),
      choices("Valley", [["smooth", "Smooth"], ["bumpy", "With small dips"]], shape, function (v) { shape = v; reset(); }),
      el("div", { class: "row" }, button("One step", step, true), button("Run", function () { run.start(); }), button("Start over", reset)), table)));
    function toRate(v) { return Math.pow(10, -2.5 + v / 100 * 3); }
    rate = toRate(50); show();
  }
};

EXERCISES.bend = {
  title: "Take the bend away",
  intro: "This network has two hidden layers, but its curve is set to None: its neurons only multiply and add. Can it find the ring? The small circles are test examples it never trains on.",
  goals: [["none", "Train it on the ring with curve None, and see that two hidden layers can't find it"], ["ring", "Choose a curve that bends, and solve the ring (95% on the test)"]],
  run: function (box, task) {
    var puzzle = "ring", layers = 2, size = 6, curve = "None", rate = 0.05, seed = 3, net, data, test, history, rounds, side = el("div");
    function make(n, seedOf) {
      var r = makeRandom(seedOf), out = [];
      while (out.length < n) {
        var x = [r() * 1.9 - 0.95, r() * 1.9 - 0.95], y;
        if (puzzle === "line") { if (Math.abs(x[0] + x[1]) < 0.12) continue; y = x[0] + x[1] > 0; }
        else if (puzzle === "xor") { if (Math.abs(x[0]) < 0.09 || Math.abs(x[1]) < 0.09) continue; y = x[0] * x[1] < 0; }
        else { var d = Math.hypot(x[0], x[1]); if (d > 0.42 && d < 0.58) continue; y = d < 0.5; }
        out.push({ x: x, y: y ? 1 : 0 });
      }
      return out;
    }
    function build(newData) {
      run.stop(); go.textContent = "Train";
      if (newData) { data = make(140, 5); test = make(200, 77); }
      var sizes = [2]; for (var i = 0; i < layers; i++) sizes.push(size); sizes.push(1);
      net = new Network(sizes, curve, seed); history = []; rounds = 0; show();
    }
    var view = drawing(380, 380, "Map of the puzzle with the border of the network", function (c, W, H) {
      splitMap(c, W, H, function (a, b) { return net.predict([a, b]); }, 10); points(c, W, H, data);
      test.slice(0, 60).forEach(function (d) { c.beginPath(); c.arc((d.x[0] + 1) / 2 * W, (1 - d.x[1]) / 2 * H, 3.5, 0, 7); c.strokeStyle = d.y ? "#e02828" : "#2f7cf6"; c.lineWidth = 1.5; c.stroke(); });
    });
    var graph = drawing(320, 90, "The loss over time", function (c, W, H) {
      line(c, [[0, H - 1], [W, H - 1]], color("line"), 1);
      if (history.length > 1) line(c, history.map(function (v, i) { return [i / Math.max(150, history.length - 1) * W, H - 4 - Math.min(1, v / 0.9) * (H - 22)]; }), "#e02828", 2);
      say(c, "loss, over " + rounds + " epochs", 4, 13, color("ink2"));
    });
    function show() {
      var a = net.score(data), b = net.score(test);
      view.paint(); graph.paint();
      var many = 0; net.layers.forEach(function (l) { l.forEach(function (n) { many += n.w.length + 1; }); });
      swap(side, bars([["Training", a.right, percent(a.right)], ["Test", b.right, percent(b.right), "good"]]),
        el("p", { class: "note", text: many + " parameters. " + (rounds < 5 ? "Press Train." : b.right >= 0.95 ? "Solved. The border has the right shape." : curve === "None" && puzzle !== "line" && rounds > 60 ? "Without a bend, layers add nothing. The best it can do is one straight border, or the same answer everywhere." : rounds > 300 ? "Not solved yet. Try more neurons, another learning rate, or New start." : "Learning.") }));
      if (rounds > 100 && puzzle === "ring" && layers === 2 && curve === "None" && b.right < 0.85) task.done("none");
      if (puzzle === "ring" && curve !== "None" && b.right >= 0.95) task.done("ring");
      return b;
    }
    var mix = makeRandom(9), run = loop(task, function () {
      for (var e = 0; e < 2; e++) { for (var i = 0; i < data.length; i++) { var d = data[Math.floor(mix() * data.length)]; net.learn(d.x, d.y, rate); } rounds++; }
      history.push(net.score(data).loss);
      show();
      if (rounds >= 600 || history[history.length - 1] < 0.02) { go.textContent = "Train"; return false; }
    });
    var go = button("Train", function () { if (run.on()) { run.stop(); go.textContent = "Train"; } else { if (rounds >= 600) { rounds = 0; history = []; } run.start(); go.textContent = "Stop"; } }, true);
    add(box, el("div", { class: "ex-grid" }, view, el("div", { class: "ex-side" },
      choices("Puzzle", [["ring", "Ring"], ["xor", "Four corners"], ["line", "Line"]], puzzle, function (v) { puzzle = v; build(true); }),
      choices("Hidden layers", [1, 2], layers, function (v) { layers = v; build(); }),
      slider("Neurons in each", 1, 8, 1, size, String, function (v) { size = v; build(); }),
      choices("Curve", ["tanh", "ReLU", "Sigmoid", "None"], curve, function (v) { curve = v; build(); }),
      choices("Learning rate", [0.005, 0.05, 0.3, 3], rate, function (v) { rate = v; }),
      el("div", { class: "row" }, go, button("New start", function () { seed++; build(); })), graph, side)));
    build(true);
  }
};

EXERCISES.backprop = {
  title: "Walk through one step",
  intro: "The smallest network with a chain in it: one input, two neurons, one answer. Go forward, then pass the blame back.",
  goals: [["walk", "Walk through one full step"], ["check", "Check a gradient by nudging the weight"], ["low", "Repeat until the loss is below 0.01"]],
  run: function (box, task) {
    var x = 1.5, target = 0.8, w1 = 0.4, w2 = -0.6, rate = 0.5, at = 0, words = el("div", { class: "note big", "aria-live": "polite" }), nudge = el("div");
    function calc(a, b) { var s = a * x, h = Math.tanh(s), o = b * h, l = (o - target) * (o - target); return { s: s, h: h, o: o, l: l, dO: 2 * (o - target), dW2: 2 * (o - target) * h, dH: 2 * (o - target) * b, dW1: 2 * (o - target) * b * (1 - h * h) * x }; }
    function f(v) { return (v < 0 ? "−" : "") + Math.abs(v).toFixed(3); }
    var texts = [
      function () { return "Input 1.5, and the right answer is 0.8. Press Next to run it forward."; },
      function (v) { return "First neuron: 1.5 × weight 1 (" + f(w1) + ") = " + f(v.s) + ". Bent with tanh: " + f(v.h) + "."; },
      function (v) { return "Second neuron: " + f(v.h) + " × weight 2 (" + f(w2) + ") = " + f(v.o) + ". To keep it short, this one does not bend."; },
      function (v) { return "Loss: the answer is off by " + f(v.o - target) + ". Squared, that is " + f(v.l) + "."; },
      function (v) { return "Now backward. If the answer went up a bit, the loss would change by 2 × " + f(v.o - target) + " = " + f(v.dO) + " times as much."; },
      function (v) { return "Weight 2's share: its input was " + f(v.h) + ", so its gradient is " + f(v.dO) + " × " + f(v.h) + " = " + f(v.dW2) + "."; },
      function (v) { return "Pass the blame on to the first neuron: " + f(v.dO) + " × weight 2 = " + f(v.dH) + "."; },
      function (v) { return "Through the bend (slope " + f(1 - v.h * v.h) + ") and times the input 1.5: the gradient of weight 1 is " + f(v.dW1) + "."; },
      function (v) { return "Move both weights against their gradients, with learning rate 0.5. Press Next to see the new loss."; }
    ];
    var view = drawing(640, 210, "A chain of two neurons with values above and gradients below", function (c, W, H) {
      var v = calc(w1, w2), y = 95, xs = [60, 235, 420, 580], ink = color("ink"), red = color("accent"), names = ["input", "neuron 1", "neuron 2", "loss"];
      for (var i = 0; i < 3; i++) line(c, [[xs[i] + 30, y], [xs[i + 1] - 30, y]], color(at > i + 1 || at === i + 1 ? "ink" : "line"), at === i + 1 ? 4 : 2);
      xs.forEach(function (px, i) { dot(c, px, y, 28, color("bg2"), at >= i || i === 0 ? ink : color("line")); say(c, names[i], px, y - 40, color("ink2"), "center"); });
      say(c, "1.500", xs[0], y + 5, ink, "center", 14);
      if (at >= 1) say(c, f(v.h), xs[1], y + 5, ink, "center", 14);
      if (at >= 2) say(c, f(v.o), xs[2], y + 5, ink, "center", 14);
      if (at >= 3) say(c, f(v.l), xs[3], y + 5, ink, "center", 14);
      say(c, "weight 1 = " + f(w1), 148, y - 12, ink, "center"); say(c, "weight 2 = " + f(w2), 327, y - 12, ink, "center");
      if (at >= 4) { say(c, "← " + f(v.dO), 500, y + 24, red, "center"); }
      if (at >= 5) say(c, "gradient " + f(v.dW2), 327, y + 50, red, "center", 14);
      if (at >= 6) say(c, "← " + f(v.dH), 235, y + 50, red, "center");
      if (at >= 7) say(c, "gradient " + f(v.dW1), 130, y + 76, red, "center", 14);
      say(c, "values go forward →", 8, 18, color("ink2")); if (at >= 4) say(c, "← blame goes back", W - 8, H - 10, red, "right");
    });
    function show() { view.paint(); words.textContent = texts[at](calc(w1, w2)); next.textContent = at === 8 ? "Next: take the step" : "Next"; }
    function update() { var v = calc(w1, w2); w1 -= rate * v.dW1; w2 -= rate * v.dW2; swap(nudge); if (calc(w1, w2).l < 0.01) task.done("low"); }
    var next = button("Next", function () { if (at === 8) { var was = calc(w1, w2).l; update(); at = 3; show(); words.textContent = "The loss went from " + f(was) + " to " + f(calc(w1, w2).l) + ". Keep going, or press Next to walk back again."; task.done("walk"); } else { at++; show(); } }, true);
    add(box, el("div", { class: "pan" }, view), words, el("div", { class: "row" }, next,
      button("Take 1 whole step", function () { update(); at = 3; show(); }),
      button("Nudge weight 1", function () {
        var v = calc(w1, w2), up = calc(w1 + 0.01, w2);
        swap(nudge, el("p", { class: "note", text: "Raising weight 1 by 0.01 changed the loss by " + (up.l - v.l).toFixed(5) + ". The gradient predicted " + f(v.dW1) + " × 0.01 = " + (v.dW1 * 0.01).toFixed(5) + ". Nearly the same, without the extra run." }));
        task.done("check");
      }),
      button("Start over", function () { w1 = 0.4; w2 = -0.6; at = 0; swap(nudge); show(); })), nudge);
    show();
  }
};

EXERCISES.overfit = {
  title: "Draw the curve, or memorize the dots", toy: "To keep it instant, the model here is a bendy curve and not a network. Memorizing works the same way in both.",
  intro: "The filled dots are for training. The rings are the test. More bends means a model with more freedom.",
  goals: [["over", "Overfit: training error below 0.10 and test error at least three times as big"], ["more", "Keep at least 9 bends and fix it with more examples (test error below 0.25)"]],
  run: function (box, task) {
    var bends = 3, count = 10, info = el("div"), coef, train, test, seed = 4;
    function truth(x) { return Math.sin(2.6 * x) * 0.8; }
    function make(n, s) { var r = makeRandom(s), o = []; for (var i = 0; i < n; i++) { var x = -1 + 2 * (i + 0.15 + 0.7 * r()) / n; o.push([x, truth(x) + gaussian(r) * 0.16]); } return o; }
    // Chebyshev curves keep the arithmetic stable. The fit is ordinary least squares.
    function basis(x) { var b = [1, x]; for (var i = 2; i <= bends; i++) b.push(2 * x * b[i - 1] - b[i - 2]); return b.slice(0, bends + 1); }
    function value(x) { var b = basis(x), s = 0; for (var i = 0; i < b.length; i++) s += b[i] * coef[i]; return s; }
    function fit() {
      var n = bends + 1, A = [], i, j, k;
      for (i = 0; i < n; i++) { A.push(new Array(n + 1).fill(0)); A[i][i] = 1e-9; }
      train.forEach(function (p) { var b = basis(p[0]); for (i = 0; i < n; i++) { for (j = 0; j < n; j++) A[i][j] += b[i] * b[j]; A[i][n] += b[i] * p[1]; } });
      for (i = 0; i < n; i++) {
        var best = i; for (k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[best][i])) best = k;
        var t = A[i]; A[i] = A[best]; A[best] = t;
        for (k = 0; k < n; k++) if (k !== i) { var m = A[k][i] / A[i][i]; for (j = i; j <= n; j++) A[k][j] -= m * A[i][j]; }
      }
      coef = A.map(function (r, i) { return r[n] / r[i]; });
    }
    function error(set) { return Math.sqrt(set.reduce(function (s, p) { var d = value(p[0]) - p[1]; return s + d * d; }, 0) / set.length); }
    var view = drawing(460, 320, "Dots with a fitted curve", function (c, W, H) {
      function px(x) { return (x + 1.08) / 2.16 * W; } function py(y) { return H / 2 - y * H / 3.2; }
      var a = [], b = []; for (var x = -1; x <= 1.001; x += 0.01) { a.push([px(x), clamp(py(value(x)), -50, H + 50)]); b.push([px(x), py(truth(x))]); }
      line(c, b, color("ink3"), 1.5, [5, 5]); line(c, a, "#e02828", 2.5);
      test.forEach(function (p) { c.beginPath(); c.arc(px(p[0]), py(p[1]), 4, 0, 7); c.strokeStyle = "#2f7cf6"; c.lineWidth = 1.5; c.stroke(); });
      train.forEach(function (p) { dot(c, px(p[0]), py(p[1]), 5.5, color("ink"), color("bg")); });
      say(c, "dashed: the real pattern", W - 8, H - 10, color("ink2"), "right");
    });
    function show() {
      train = make(count, seed); test = make(40, seed + 1000); fit();
      var a = error(train), b = error(test); view.paint();
      swap(info, bars([["Training error", Math.min(1, a), a.toFixed(2)], ["Test error", Math.min(1, b), b > 9 ? "over 9" : b.toFixed(2), b > 2 * a + 0.05 ? "bad" : "good"]]),
        el("p", { class: "note", text: b > 2 * a + 0.08 ? "It follows its own dots closely and misses the hidden ones. That is overfitting." : a > 0.3 ? "Bad on both. The model is too stiff for this pattern." : "Both are about as low as they can get. The rest is noise that no model can predict." }));
      if (a < 0.10 && b > 3 * a) task.done("over");
      if (bends >= 9 && count >= 30 && b < 0.25) task.done("more");
    }
    add(box, el("div", { class: "ex-grid" }, view, el("div", { class: "ex-side" },
      slider("Bends in the model", 1, 12, 1, bends, String, function (v) { bends = v; show(); }),
      slider("Training examples", 8, 100, 1, count, String, function (v) { count = v; show(); }),
      el("div", { class: "row" }, button("New examples", function () { seed++; show(); })), info)));
    show();
  }
};

EXERCISES.convolution = {
  title: "Slide a filter", intro: "Draw on the left. The right side shows what the filter finds: red where its pattern is, blue where the opposite is. Point at a square on the right to see the sum.",
  goals: [["draw", "Draw something and find its upright edges"], ["own", "Type your own filter that reacts to edges but gives zero on flat areas"], ["sum", "Look at the sum behind one square"]],
  run: function (box, task) {
    var N = 14, pic = [], filter, i, spot = null, words = el("p", { class: "note big" });
    var ready = { upright: [-1, 0, 1, -1, 0, 1, -1, 0, 1], flat: [-1, -1, -1, 0, 0, 0, 1, 1, 1], blur: [1, 1, 1, 1, 1, 1, 1, 1, 1], outline: [-1, -1, -1, -1, 8, -1, -1, -1, -1] };
    function sample() { pic = []; for (i = 0; i < N * N; i++) { var x = i % N, y = Math.floor(i / N); pic.push((y === 10 && x > 1 && x < 12) || (y > 6 && y < 10 && x > 2 && x < 11) || (y > 3 && y < 7 && x > 4 && x < 9) ? 1 : 0); } }
    function sumAt(x, y) { var s = 0; for (var k = 0; k < 9; k++) s += pic[(y + Math.floor(k / 3)) * N + x + k % 3] * filter[k]; return s; }
    function biggest() { var a = 0, b = 0; filter.forEach(function (f) { if (f > 0) a += f; else b -= f; }); return Math.max(a, b, 1); }
    var left = drawing(308, 308, "The picture you draw", function (c, W) {
      var s = W / N; pic.forEach(function (p, i) { c.fillStyle = p ? color("ink") : color("bg2"); c.fillRect(i % N * s + 0.5, Math.floor(i / N) * s + 0.5, s - 1, s - 1); });
      if (spot) { c.strokeStyle = "#e02828"; c.lineWidth = 3; c.strokeRect(spot[0] * s, spot[1] * s, 3 * s, 3 * s); }
    });
    var right = drawing(308, 308, "What the filter finds", function (c, W) {
      var s = W / N, big = biggest(); c.fillStyle = color("bg2"); c.fillRect(0, 0, W, W);
      for (var y = 0; y < N - 2; y++) for (var x = 0; x < N - 2; x++) { var v = sumAt(x, y); c.fillStyle = v ? signed(v / big) : color("bg"); c.fillRect((x + 1) * s + 0.5, (y + 1) * s + 0.5, s - 1, s - 1); }
      if (spot) { c.strokeStyle = color("ink"); c.lineWidth = 3; c.strokeRect((spot[0] + 1) * s, (spot[1] + 1) * s, s, s); }
    });
    function show() { left.paint(); right.paint(); if (spot) { var parts = []; for (var k = 0; k < 9; k++) { var p = pic[(spot[1] + Math.floor(k / 3)) * N + spot[0] + k % 3]; if (p && filter[k]) parts.push(filter[k] < 0 ? "(" + filter[k] + ")" : filter[k]); } words.textContent = (parts.length ? parts.join(" + ") : "nothing to add") + " = " + sumAt(spot[0], spot[1]) + ". Only pixels that are on count here: each is 1 times its weight."; } else words.textContent = "The filter has 9 weights, whatever the size of the picture."; }
    var pen = 1, down = false, drawn = 0;
    function paintAt(e) { var p = left.at(e), x = clamp(Math.floor(p[0] / 308 * N), 0, N - 1), y = clamp(Math.floor(p[1] / 308 * N), 0, N - 1); return y * N + x; }
    left.classList.add("draws");
    left.addEventListener("pointerdown", function (e) { var k = paintAt(e); pen = pic[k] ? 0 : 1; down = true; left.setPointerCapture(e.pointerId); pic[k] = pen; drawn++; spot = null; show(); });
    left.addEventListener("pointermove", function (e) { if (down) { pic[paintAt(e)] = pen; drawn++; show(); } });
    left.addEventListener("pointerup", function () { down = false; if (drawn > 3 && which === "upright") task.done("draw"); });
    left.addEventListener("pointercancel", function () { down = false; });
    function pick(e) { var p = right.at(e), x = Math.floor(p[0] / 308 * N) - 1, y = Math.floor(p[1] / 308 * N) - 1; if (x >= 0 && y >= 0 && x < N - 2 && y < N - 2) { spot = [x, y]; show(); if (sumAt(x, y)) task.done("sum"); } }
    right.addEventListener("pointermove", pick); right.addEventListener("pointerdown", pick);
    var which = "upright", cells = [], grid = el("div", { class: "filter", role: "group", "aria-label": "The nine weights of the filter" });
    for (i = 0; i < 9; i++) (function (k) {
      var input = el("input", { type: "number", min: -9, max: 9, step: 1, "aria-label": "Weight " + (k + 1), oninput: function () {
        filter[k] = clamp(Math.round(+input.value || 0), -9, 9); which = "own"; pickBox.set(""); show();
        var sum = filter.reduce(function (a, b) { return a + b; }, 0), used = filter.some(function (f) { return f; }), known = Object.keys(ready).some(function (n) { return ready[n].join() === filter.join(); });
        if (!sum && used && !known) task.done("own");
      } });
      cells.push(input); grid.appendChild(input);
    })(i);
    function load(n) { which = n; filter = ready[n].slice(); cells.forEach(function (c, i) { c.value = filter[i]; }); show(); }
    var pickBox = choices("Filter", [["upright", "Upright edges"], ["flat", "Level edges"], ["outline", "Outline"], ["blur", "Blur"]], which, load);
    sample(); filter = ready.upright.slice();
    add(box, el("div", { class: "ex-pair" }, el("figure", null, left, el("figcaption", { text: "Picture: press and drag to draw" })), el("figure", null, right, el("figcaption", { text: "Feature map" }))),
      words, el("div", { class: "row top" }, grid, el("div", null, pickBox, el("div", { class: "row spaced" }, button("Clear the picture", function () { pic = pic.map(function () { return 0; }); spot = null; show(); }), button("Draw a car", function () { sample(); show(); })))));
    load("upright");
  }
};
