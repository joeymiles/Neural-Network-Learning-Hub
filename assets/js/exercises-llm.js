// The exercises of lessons 17 to 21.

EXERCISES.classifiers = {
  title: "Four methods, the same dots", toy: "Real methods on made-up dots. One label in ten is wrong on purpose, as in real data, so 100% on the test is out of reach.",
  intro: "Each method learns from the filled dots and colors the map with its answers. It is then tested on 300 dots it has never seen. Click the map to ask about one spot.",
  goals: [["copy", "Nearest neighbors with k = 1: see it get 100% of its own dots right and fewer of the hidden ones"], ["smooth", "Raise k until the hidden dots get at least 85%"], ["line", "See a straight line fail on the ring"], ["why", "Click the map and read why a method chose its answer"]],
  run: function (box, task) {
    var method = "line", shape = "line", k = 1, depth = 3, seed = 2, spot = null, train, test, model, info = el("div"), tools = el("div"), why = el("p", { class: "note big", "aria-live": "polite" });
    function make(n, s, clean) {
      var r = makeRandom(s), out = [];
      while (out.length < n) {
        var x = [r() * 1.9 - 0.95, r() * 1.9 - 0.95], y = shape === "ring" ? Math.hypot(x[0], x[1]) < 0.55 : shape === "corners" ? x[0] * x[1] < 0 : x[0] * 0.8 + x[1] > 0.1;
        out.push({ x: x, y: r() < 0.1 ? !y : y });
      }
      return out;
    }
    function near(p, many) { return train.map(function (d) { return [Math.hypot(d.x[0] - p[0], d.x[1] - p[1]), d]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, many).map(function (a) { return a[1]; }); }
    // A tree picks the question that leaves the two sides as pure as possible, then does the same on each side.
    function grow(list, left) {
      var yes = list.filter(function (d) { return d.y; }).length, share = list.length ? yes / list.length : 0.5, best = null;
      if (!left || list.length < 4 || share === 0 || share === 1) return { share: share, n: list.length };
      [0, 1].forEach(function (axis) {
        var sorted = list.slice().sort(function (a, b) { return a.x[axis] - b.x[axis]; }), below = 0;
        for (var i = 1; i < sorted.length; i++) {
          if (sorted[i - 1].y) below++;
          var a = below / i, b = (yes - below) / (sorted.length - i), mess = i * a * (1 - a) + (sorted.length - i) * b * (1 - b);
          if (!best || mess < best.mess) best = { mess: mess, axis: axis, at: (sorted[i - 1].x[axis] + sorted[i].x[axis]) / 2 };
        }
      });
      return { axis: best.axis, at: best.at, low: grow(list.filter(function (d) { return d.x[best.axis] < best.at; }), left - 1), high: grow(list.filter(function (d) { return d.x[best.axis] >= best.at; }), left - 1) };
    }
    function learn() {
      if (method === "line") { model = new Network([2, 1], "None", 1); for (var e = 0; e < 60; e++) train.forEach(function (d) { model.learn(d.x, d.y ? 1 : 0, 0.05); }); }
      if (method === "tree") model = grow(train, depth);
      if (method === "bayes") model = [false, true].map(function (y) {
        var own = train.filter(function (d) { return d.y === y; });
        return { share: own.length / train.length, axes: [0, 1].map(function (a) { var m = own.reduce(function (s, d) { return s + d.x[a]; }, 0) / own.length, v = own.reduce(function (s, d) { return s + Math.pow(d.x[a] - m, 2); }, 0) / own.length; return { mean: m, spread: Math.sqrt(v) }; }) };
      });
    }
    function answer(p) {                 // the share for red, from 0 to 1
      if (method === "knn") { var n = near(p, k); return n.filter(function (d) { return d.y; }).length / n.length; }
      if (method === "line") return model.predict(p);
      if (method === "tree") { var at = model; while (at.low) at = p[at.axis] < at.at ? at.low : at.high; return at.share; }
      var s = model.map(function (g) { return g.axes.reduce(function (q, a, i) { return q * Math.exp(-Math.pow((p[i] - a.mean) / a.spread, 2) / 2) / a.spread; }, g.share); });
      return s[1] / (s[0] + s[1] || 1);
    }
    function score(set) { return set.filter(function (d) { return (answer(d.x) >= 0.5) === d.y; }).length / set.length; }
    var view = drawing(400, 400, "Map with the answers of the method. Use the arrow keys to move the spot.", function (c, W, H) {
      splitMap(c, W, H, function (a, b) { return answer([a, b]); }, method === "knn" ? 10 : 5); points(c, W, H, train);
      if (!spot) return;
      var px = function (p) { return [(p[0] + 1) / 2 * W, (1 - p[1]) / 2 * H]; }, s = px(spot);
      if (method === "knn") near(spot, k).forEach(function (d) { line(c, [s, px(d.x)], color("ink"), 2); });
      dot(c, s[0], s[1], 8, "#f0b84a", "#101010");
    });
    function num(v) { return v.toFixed(2).replace("-", "−"); }
    function reason() {
      var a = answer(spot), red = a >= 0.5, side = red ? "red" : "blue";
      if (method === "knn") { var n = near(spot, k).filter(function (d) { return d.y === red; }).length; return "It says " + side + ", because " + (k === 1 ? "the nearest dot is " + side : n + " of the " + k + " nearest dots are " + side) + ". The lines show which."; }
      if (method === "line") { var w = model.layers[0][0]; return "It says " + side + ". " + num(spot[0]) + " across × " + num(w.w[0]) + ", plus " + num(spot[1]) + " up × " + num(w.w[1]) + ", plus the bias " + num(w.b) + " is " + num((spot[0] * w.w[0] + spot[1] * w.w[1] + w.b)) + ". " + (red ? "Above" : "Below") + " zero means " + side + "."; }
      if (method === "bayes") return "It says " + side + " with " + percent(red ? a : 1 - a) + ". It asks how usual this distance across is for each color, then how usual this height is, and multiplies the two.";
      var at = model, asked = []; while (at.low) { var up = spot[at.axis] >= at.at; asked.push((at.axis ? "up" : "across") + (up ? " at least " : " below ") + num(at.at)); at = up ? at.high : at.low; }
      return "It says " + side + ". The questions led here: " + asked.join(", then ") + ". " + Math.round((red ? at.share : 1 - at.share) * at.n) + " of the " + at.n + " training dots in this box are " + side + ".";
    }
    function show() {
      view.paint(); var a = score(train), b = score(test);
      swap(info, bars([["Its own dots", a, percent(a)], ["Hidden dots", b, percent(b), "good"]]), el("p", { class: "note", text:
        method === "knn" ? (k === 1 ? "With k = 1, every dot is its own nearest neighbor. So it gets all of them right, the wrong labels included." : k > 40 ? "So many neighbors get a vote that the shape begins to blur." : "The vote of several neighbors smooths out the wrong labels.")
          : method === "line" ? (shape === "line" ? "Here one straight border is all it takes." : "One straight border can't make this shape. It is the single neuron from lesson 1.")
          : method === "bayes" ? (shape === "corners" ? "Across and up mean nothing on their own here, only together. Naive Bayes looks at them one at a time, so it fails." : "It looks at across and up one at a time, and that is enough here.")
          : shape === "corners" && depth < 4 && b < 0.8 ? "The first question alone gains nothing here, so the tree starts badly. Allow it more questions." : depth > 6 ? "With this many questions, it builds small boxes around single dots." : "Every question cuts the map straight across or straight up, so the borders have corners." }));
      why.textContent = spot ? reason() : "Click the map to ask why.";
      if (method === "knn" && k === 1 && a === 1 && b < a) task.done("copy");
      if (method === "knn" && k > 1 && b >= 0.85) task.done("smooth");
      if (method === "line" && shape === "ring" && b < 0.75) task.done("line");
    }
    function paintTools() { swap(tools, method === "knn" ? slider("Neighbors that vote (k)", 1, 61, 2, k, String, function (v) { k = v; show(); }) : method === "tree" ? slider("Most questions in a row", 1, 10, 1, depth, String, function (v) { depth = v; learn(); show(); }) : null); }
    function fresh() { train = make(120, seed); test = make(300, seed + 500); learn(); show(); }
    function ask(p) { spot = [clamp(p[0], -1, 1), clamp(p[1], -1, 1)]; show(); task.done("why"); }
    view.classList.add("picks"); view.tabIndex = 0;
    view.addEventListener("pointerdown", function (e) { var p = view.at(e); ask([p[0] / 200 - 1, 1 - p[1] / 200]); });
    view.addEventListener("keydown", function (e) { var a = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]; if (a) { e.preventDefault(); ask(spot ? [spot[0] + a[0], spot[1] + a[1]] : [0, 0]); } });
    paintTools(); fresh();
    add(box, el("div", { class: "ex-grid" }, view, el("div", { class: "ex-side" },
      choices("Method", [["knn", "Nearest neighbors"], ["line", "Logistic regression"], ["bayes", "Naive Bayes"], ["tree", "Decision tree"]], method, function (v) { method = v; paintTools(); learn(); show(); }), tools,
      choices("Pattern", [["ring", "Ring"], ["line", "Line"], ["corners", "Four corners"]], shape, function (v) { shape = v; spot = null; fresh(); }), info, el("div", { class: "row" }, button("New dots", function () { seed++; fresh(); })))), why);
    show();
  }
};

EXERCISES.tokens = {
  title: "Build your own tokens", toy: "Real byte pair encoding, on a very short text. A language model does the same with a huge amount of text and tens of thousands of merges.",
  intro: "The text starts as single characters. Each merge joins the pair of neighbors that appears most often into one new token. The dot · stands for a space.",
  goals: [["the", "Merge until \"the\" with its space is one single token"], ["new", "Type a word that is not in the text, and see it built from tokens you made"]],
  run: function (box, task) {
    var text = "the cat sat on the mat. the hat is on the cat. that is the best hat. the rest is at the test.", pieces, rules, last, typed = "chat", out = el("div"), cut = el("div");
    function split(t) { return t.toLowerCase().replace(/ /g, "·").split(""); }
    function join(list, a, b) { var n = []; for (var i = 0; i < list.length; i++) if (i + 1 < list.length && list[i] === a && list[i + 1] === b) { n.push(a + b); i++; } else n.push(list[i]); return n; }
    function top() {
      var seen = {}, best = null; for (var i = 1; i < pieces.length; i++) { var key = pieces[i - 1] + " " + pieces[i]; seen[key] = (seen[key] || 0) + 1; if (!best || seen[key] > seen[best]) best = key; }
      return best && seen[best] > 1 ? best.split(" ").concat(seen[best]) : null;
    }
    function reset() { pieces = split(text); rules = []; last = ""; show(); }
    function merge() { var t = top(); if (!t) return false; pieces = join(pieces, t[0], t[1]); rules.push([t[0], t[1]]); last = t[0] + t[1]; return true; }
    function chips(list, marked) { return el("ul", { class: "chips tokens" }, list.map(function (p) { return el("li", { class: p === marked ? "arrow" : p.length > 1 ? "cyclist" : "", text: p }); })); }
    function tryWord() {
      var word = typed.trim(), known = {}, list = split(word); rules.forEach(function (r) { list = join(list, r[0], r[1]); }); split(text).forEach(function (c) { known[c] = 1; });
      var strange = split(word).filter(function (c) { return !known[c]; });
      swap(cut, word ? [chips(list), el("p", { class: "note", text: strange.length ? "The text has no \"" + strange[0] + "\", so there is no token for it here. Real tokenizers start from all 256 possible bytes, so nothing is ever missing." : text.split(/[ .]+/).indexOf(word.toLowerCase()) >= 0 ? "This word is in the text. Try one that isn't." : plural(list.length, "token") + ". " + (list.some(function (p) { return p.length > 1; }) ? "It was never in the text, but its pieces were." : "Only single characters so far. Merge some more.") })] : null);
      if (word && !strange.length && text.split(/[ .]+/).indexOf(word.toLowerCase()) < 0 && list.some(function (p) { return p.length > 1; })) task.done("new");
    }
    var one = button("Merge the most common pair", function () { merge(); show(); }, true), ten = button("Merge 5 more", function () { for (var i = 0; i < 5; i++) merge(); show(); });
    function show() {
      var t = top(), kinds = pieces.filter(function (p, i) { return pieces.indexOf(p) === i; }).length; one.disabled = ten.disabled = !t;
      swap(out, chips(pieces, last), el("p", { class: "note big", text: plural(pieces.length, "token") + " in the text, " + kinds + " different ones. " + (last ? "The latest merge made \"" + last + "\". " : "") + (t ? "Next: \"" + t[0] + "\" and \"" + t[1] + "\", which stand side by side " + t[2] + " times." : "No pair appears twice any more, so it stops here.") }));
      if (pieces.some(function (p) { return p.replace(/·/g, "") === "the" && p.length > 3; })) task.done("the");
      tryWord();
    }
    var field = el("input", { type: "text", maxlength: 24, value: typed, autocomplete: "off", spellcheck: "false", oninput: function () { typed = field.value; tryWord(); } });
    add(box, el("div", { class: "row" }, one, ten, button("Start over", reset)), out, el("label", { class: "picker" }, el("span", { text: "Cut another word with these tokens" }), field), cut);
    reset();
  }
};

EXERCISES.alike = {
  title: "Which words are used alike?", toy: "This counts neighbors and does not train a network. The idea is the same: words that keep the same company get similar numbers.",
  intro: "Here are up to 24 short sentences. For each word we count which words stand right next to it. Those counts are its list of numbers. Then we compare the lists: 100% means that two words have the same kind of neighbors.",
  goals: [["pair", "Find two words that are at least 80% alike"], ["few", "Use only 4 sentences, and see how little the numbers say"], ["odd", "Pick \"train\" and see which kinds of words come out on top"]],
  run: function (box, task) {
    var lines = ["the cat drinks milk", "a cat sleeps here", "the train leaves soon", "she eats an apple", "the dog drinks water", "a dog sleeps here", "the bus leaves soon", "he eats an orange", "the cat chases a mouse", "the train stops here", "my dog chases a ball", "the bus stops here", "my cat likes fish", "we take the train home", "my dog likes meat", "we take the bus home", "she peels an orange", "he peels an apple", "a small cat sleeps", "a small dog sleeps", "the late train stops", "the late bus stops", "an apple tastes sweet", "an orange tastes sweet"];
    var pool = ["cat", "dog", "train", "bus", "apple", "orange", "sleeps", "leaves", "drinks", "eats"], word = "apple", many = 24, out = el("div"), moved = false;
    function list(w) {
      var n = {}; lines.slice(0, many).forEach(function (l) { var s = l.split(" "); s.forEach(function (x, i) { if (x !== w) return; if (i) n["before " + s[i - 1]] = (n["before " + s[i - 1]] || 0) + 1; if (i + 1 < s.length) n["after " + s[i + 1]] = (n["after " + s[i + 1]] || 0) + 1; }); }); return n;
    }
    function alike(a, b) { var p = 0, x = 0, y = 0, k; for (k in a) { x += a[k] * a[k]; if (b[k]) p += a[k] * b[k]; } for (k in b) y += b[k] * b[k]; return x && y ? p / Math.sqrt(x * y) : 0; }
    function show() {
      var own = list(word), rows = pool.filter(function (w) { return w !== word; }).map(function (w) { return [w, alike(own, list(w))]; }).sort(function (a, b) { return b[1] - a[1]; });
      var names = Object.keys(own).sort(function (a, b) { return own[b] - own[a]; });
      swap(out, el("div", { class: "ex-grid" }, el("div", { class: "ex-side" }, el("b", { text: "How much like \"" + word + "\"?" }), bars(rows.map(function (r, i) { return [r[0], r[1], percent(r[1]), i ? "" : "good"]; }))),
        el("div", { class: "ex-side" }, el("b", { text: "The numbers of \"" + word + "\"" }), names.length ? el("table", { class: "small" }, el("tbody", null, names.slice(0, 8).map(function (n) { return el("tr", null, el("td", { text: (n.indexOf("before ") === 0 ? "stands after \"" : "stands before \"") + n.split(" ")[1] + "\"" }), el("td", { text: own[n] + (own[n] === 1 ? " time" : " times") })); }))) : el("p", { class: "note", text: "This word is not in these sentences." }),
          el("p", { class: "note", text: !names.length ? "No text, no numbers. A model can only learn about words it has met." : many < 9 ? "With so little text, the numbers depend on chance." : rows[0][1] >= 0.8 ? "Nobody said that these two belong together. It follows from how they are used." : "Pick another word and compare." }))));
      if (rows[0][1] >= 0.8 && many > 8) { if (moved) task.done("pair"); if (word === "train") task.done("odd"); }
      if (many === 4) task.done("few");
    }
    add(box, choices("Word", pool, word, function (v) { word = v; moved = true; show(); }), slider("Sentences to learn from", 4, 24, 4, many, String, function (v) { many = v; show(); }), out);
    show();
  }
};

EXERCISES.mask = {
  title: "Look back, not ahead", toy: "The three numbers of each word are set by hand, so that you can check the arithmetic. In a real model there are many more, and training finds them.",
  intro: "Pick the word that asks. The sliders are its query: what is it looking for? Each word it may look at is scored against that, and softmax turns the scores into shares.",
  goals: [["it", "Let \"it\" find out who it stands for: give \"cat\" more than 60%"], ["peek", "Switch the mask off and let \"cat\" look mostly at a word that comes later"], ["first", "With the mask on, see where the very first word can look"]],
  run: function (box, task) {
    var words = ["The", "cat", "sat", "down", "because", "it", "was", "tired"], keys = [[0, 0, 0], [1, 0, 0.1], [0.1, 1, 0], [0, 0.4, 0.2], [0, 0, 0], [0.5, 0, 0], [0, 0.4, 0], [0, 0.1, 1]];
    var kinds = ["a living thing", "an action", "a quality"], ask = [0, 0, 0], at = 5, masked = true, row = el("div", { class: "choices sentence", role: "group", "aria-label": "Word that asks" }), out = el("div");
    function show() {
      var sum = 0, scores = keys.map(function (k, i) { return masked && i > at ? null : k.reduce(function (s, v, j) { return s + v * ask[j]; }, 0); }); scores.forEach(function (s) { if (s !== null) sum += Math.exp(s); });
      var shares = scores.map(function (s) { return s === null ? 0 : Math.exp(s) / sum; }), best = shares.indexOf(Math.max.apply(null, shares)), flat = Math.max.apply(null, ask) === 0;
      Array.prototype.forEach.call(row.children, function (b, i) { b.setAttribute("aria-pressed", String(i === at)); b.style.boxShadow = shares[i] > 0.005 ? "inset 0 -" + Math.round(2 + 10 * shares[i]) + "px 0 rgba(47,124,246,.75)" : ""; });
      swap(out, el("table", { class: "small attention" }, el("thead", null, el("tr", null, ["Word", "Living", "Action", "Quality", "Score", "Share", ""].map(function (t) { return el("th", { text: t }); }))), el("tbody", null, words.map(function (w, i) {
        return el("tr", { class: i === best && !flat ? "best" : "" }, el("td", { text: w + (i === at ? " (asks)" : "") }), keys[i].map(function (v) { return el("td", { text: String(v) }); }), el("td", { text: scores[i] === null ? "hidden" : scores[i].toFixed(1) }), el("td", { text: percent(shares[i]) }), el("td", null, el("span", { class: "bar-track" }, el("span", { class: "bar-fill blue", style: "width:" + 100 * shares[i] + "%" })))); }))),
        el("p", { class: "note", text: masked && at === 0 ? "Nothing comes before the first word, so all it can look at is itself." : flat ? "The query is all zeros, so every word it may see counts the same." : "\"" + words[at] + "\" now takes " + percent(shares[best]) + " of what it learns from \"" + words[best] + "\"" + (best > at ? ", a word that comes later. In training, that would give the answer away." : ".") }));
      if (at === 5 && shares[1] > 0.6) task.done("it");
      if (!masked && at === 1 && shares[best] > 0.4 && best > 1) task.done("peek");
      if (masked && at === 0) task.done("first");
    }
    words.forEach(function (w, i) { row.appendChild(el("button", { type: "button", text: w, onclick: function () { at = i; show(); } })); });
    add(box, el("div", { class: "choice-box" }, el("span", { class: "choice-label", text: "Word that asks" }), row), el("div", { class: "ex-grid" }, el("div", { class: "ex-side" }, kinds.map(function (k, j) { return slider("Looking for " + k, 0, 8, 0.5, 0, String, function (v) { ask[j] = v; show(); }); }), choices("Mask", [["on", "Hide later words"], ["off", "Off"]], "on", function (v) { masked = v === "on"; show(); })), el("div", { class: "ex-side pan" }, out)));
    show();
  }
};

EXERCISES.temperature = {
  title: "Pick the next word", toy: "Six made-up scores. A real model gives a score to each of its tens of thousands of tokens.",
  intro: "The text so far is \"The server sent the\". These are the model's scores for what comes next. Every score is divided by the temperature before softmax turns them into shares.",
  goals: [["cold", "Make the favorite nearly certain (over 95%)"], ["wild", "Let chance pick \"banana\""], ["mixed", "Draw 100 words and get at least four different ones without a banana"]],
  run: function (box, task) {
    var words = ["certificate", "key", "file", "message", "answer", "banana"], scores = [3.4, 2.8, 2.2, 1.8, 1.0, -2.5], heat = 1, drawn = words.map(function () { return 0; }), latest = "", out = el("div");
    function shares() { var top = scores[0] / heat, e = scores.map(function (s) { return Math.exp(s / heat - top); }), sum = e.reduce(function (a, b) { return a + b; }, 0); return e.map(function (v) { return v / sum; }); }
    function clear() { drawn = words.map(function () { return 0; }); latest = ""; }
    function draw(n) { var s = shares(); clear(); for (var i = 0; i < n; i++) { var r = Math.random(), k = 0; while (k < 5 && r >= s[k]) r -= s[k++]; drawn[k]++; latest = words[k]; } if (drawn[5]) task.done("wild"); else if (n === 100 && drawn.filter(Boolean).length >= 4) task.done("mixed"); show(); }
    function show() {
      var s = shares(), n = drawn.reduce(function (a, b) { return a + b; }, 0);
      swap(out, el("table", { class: "small attention" }, el("thead", null, el("tr", null, ["Word", "Score", "Share", "", "Drawn"].map(function (t) { return el("th", { text: t }); }))), el("tbody", null, words.map(function (w, i) { return el("tr", { class: i === 0 ? "best" : "" }, el("td", { text: w }), el("td", { text: scores[i].toFixed(1).replace("-", "−") }), el("td", { text: s[i] < 0.001 ? "under 0.1%" : (100 * s[i]).toFixed(1) + "%" }), el("td", null, el("span", { class: "bar-track" }, el("span", { class: "bar-fill blue", style: "width:" + 100 * s[i] + "%" }))), el("td", { text: n ? String(drawn[i]) : "" })); }))),
        el("p", { class: "note big", text: n === 1 ? "\"The server sent the " + latest + "\"" : n ? drawn.filter(Boolean).length + " different words in 100 draws" + (drawn[5] ? ", and " + plural(drawn[5], "banana") + "." : ".") : heat < 0.5 ? "Cold: the favorite wins nearly every time." : heat > 2.4 ? "Hot: even nonsense gets a chance." : "The order of the words never changes. Only the distance between them does." }));
      if (s[0] > 0.95) task.done("cold");
    }
    add(box, slider("Temperature", 0.1, 5, 0.1, heat, function (v) { return v.toFixed(1); }, function (v) { heat = v; clear(); show(); }), el("div", { class: "pan" }, out), el("div", { class: "row" }, button("Draw one word", function () { draw(1); }, true), button("Draw 100 words", function () { draw(100); })));
    show();
  }
};

EXERCISES.stages = {
  title: "Which training step is this for?",
  intro: "Here are eight things a model could learn from. Say for each one in which step it is used.",
  goals: [["all", "Get all eight right"]],
  run: function (box, task) {
    var steps = [["pre", "Pretraining"], ["sft", "Fine-tuning on answers"], ["pref", "Preferences"], ["check", "Checkable rewards"]];
    var items = [
      ["A long web page about volcanoes, just as it was written", "pre", "Plain text needs no labels. The next token is the answer."],
      ["\"Shorten this mail to two lines\", and a good short version by a writer", "sft", "A request together with a good answer to imitate."],
      ["Two answers to the same question. Three out of four people liked the first one better", "pref", "A comparison says which one is better, not what a perfect answer looks like."],
      ["An equation. The model tries 16 times, and a program checks each result", "check", "A computer can tell right from wrong, so no person has to judge."],
      ["The text of millions of books and articles", "pre", "The amount gives it away. Only pretraining uses this much text."],
      ["A programming task with 30 tests that the code has to pass", "check", "The tests are the check."],
      ["A polite and complete reply to a customer, written as a model answer", "sft", "Again an example to imitate."],
      ["A reward model's score for how much people would like this answer", "pref", "That is RLHF. The reward model stands in for the people."]
    ], given = items.map(function () { return null; }), checked = false, list = el("div", { class: "stage-list" }), words = el("p", { class: "note big", "aria-live": "polite" }), check;
    function show() {
      swap(list, items.map(function (it, i) {
        var ok = given[i] === it[1];
        return el("div", { class: "stage-item" + (checked && given[i] ? ok ? " ok" : " no" : "") }, el("p", { text: (i + 1) + ". " + it[0] }), choices("Step for number " + (i + 1), steps, given[i], function (v) { given[i] = v; if (checked) { checked = false; show(); list.querySelectorAll(".choices")[i].querySelector("[aria-pressed=true]").focus({ preventScroll: true }); } check.disabled = given.indexOf(null) >= 0; }).also(bare),
          checked ? el("p", { class: "note", text: (ok ? "Right. " + it[2] : "Not this one. Have another look at the lesson.") }) : null);
      }));
    }
    check = button("Check", function () { checked = true; var n = items.filter(function (it, i) { return given[i] === it[1]; }).length; show(); words.textContent = n === 8 ? "All eight are right." : n + " of 8 are right. Change the others and check again."; if (n === 8) task.done("all"); }, true); check.disabled = true;
    add(box, list, el("div", { class: "row" }, check, button("Start over", function () { given = items.map(function () { return null; }); checked = false; check.disabled = true; words.textContent = ""; show(); })), words);
    show();
  }
};

EXERCISES.rag = {
  title: "What is on the desk?", toy: "A made-up handbook with eight passages and a very small desk. Matching by meaning uses a short list of related words made by hand. Real systems use embeddings.",
  intro: "The model can only use what is in its context window. A search ranks the passages by how well they match the question, and the best ones are added. If the window gets too full, the oldest part of the conversation drops out.",
  goals: [["found", "Get the right passage onto the desk"], ["push", "Add so much that the start of the conversation drops out"], ["words", "Find the question that fails when only the words are matched, then switch to meaning"]],
  run: function (box, task) {
    var pages = ["Opening hours: the office is open from 8 to 17, Monday to Friday.", "Laptops: a broken laptop goes to the help desk on floor 2.", "Vacation: ask your manager at least two weeks before the first day.", "Parking: visitors park behind the building. Get a card at the front door.", "Passwords: change it once a year. Never share it with anyone.", "Printing: the color printer is on floor 3. Paper is in the cabinet.", "Refunds: send the form within 30 days. The money arrives after one week.", "Travel: book trains with the travel form. Keep every receipt."];
    var questions = [["Where do I take a broken laptop?", 1], ["When is the office open?", 0], ["How do I get my cash back?", 6]], groups = [["refunds", "refund", "money", "cash", "back"], ["laptop", "laptops", "computer"], ["open", "opening", "hours"], ["broken", "help"]];
    var talk = ["You: Hi, my name is Robin.", "Model: Hello Robin, how can I help?", "You: I started here last week."], rule = "Answer from the passages. Say so if the answer is not there.";
    var q = 0, how = "words", many = 0, size = 110, out = el("div"), failed = false, small = "a an and is are the to of in on at with do does i my it for from how where when get take goes".split(" ");
    function terms(t) { var seen = {}; t.toLowerCase().match(/[a-z]+/g).forEach(function (w) { if (small.indexOf(w) >= 0) return; if (how === "meaning") groups.forEach(function (g, i) { if (g.indexOf(w) >= 0) w = "group " + i; }); seen[w] = 1; }); return Object.keys(seen); }
    function match(a, b) { var x = terms(a), y = terms(b), both = x.filter(function (w) { return y.indexOf(w) >= 0; }).length; return both / Math.sqrt(x.length * y.length); }
    // About four tokens for three words.
    function tokens(t) { return Math.round(t.split(" ").length * 4 / 3); }
    function show() {
      var question = questions[q], ranked = pages.map(function (p, i) { return [i, match(question[0], p)]; }).sort(function (a, b) { return b[1] - a[1] || a[0] - b[0]; }), added = ranked.slice(0, many);
      var must = tokens(rule) + tokens(question[0]) + added.reduce(function (s, r) { return s + tokens(pages[r[0]]); }, 0), kept = [], used = must;
      for (var i = talk.length - 1; i >= 0; i--) { if (used + tokens(talk[i]) > size) break; used += tokens(talk[i]); kept.unshift(talk[i]); }
      var over = must > size, here = !over && added.some(function (r) { return r[0] === question[1]; }), dropped = talk.length - kept.length;
      swap(out, el("div", { class: "ex-grid" }, el("div", { class: "ex-side" }, el("b", { text: "The search" }), el("table", { class: "small" }, el("tbody", null, ranked.map(function (r, k) { return el("tr", { class: k < many ? "best" : "" }, el("td", { text: pages[r[0]].split(":")[0] }), el("td", { text: percent(r[1]) + " match" }), el("td", { text: k < many ? "added" : "" })); })))),
        el("div", { class: "ex-side" }, el("b", { text: "The context window: " + used + " of " + size + " tokens" }), el("div", { class: "meter" + (over ? " fair" : " good") }, el("span", { style: "width:" + Math.min(100, 100 * used / size) + "%" })),
          el("ul", { class: "desk" }, el("li", { text: rule }), talk.map(function (t, k) { return el("li", { class: k < dropped ? "gone" : "", text: t + (k < dropped ? " (dropped out)" : "") }); }), added.map(function (r) { return el("li", { class: "page-in", text: pages[r[0]] }); }), el("li", null, el("b", { text: "You: " + question[0] }))))),
        el("p", { class: "note big", text: over ? "Too much. The passages alone don't fit into this window." : here ? "The right passage is on the desk, so the model can answer from it." + (dropped === talk.length ? " But the conversation has dropped out, and with it the name Robin." : dropped ? " The start of the conversation has dropped out, and with it the name Robin." : "") : many ? "The passage with the answer is not on the desk. A good model says so. A weaker one makes something up." : "Nothing was looked up. The model has never seen this handbook, so it can only guess." }));
      if (here) task.done("found"); if (dropped && many && !over) task.done("push");
      if (q === 2 && how === "words" && many && !here) failed = true; if (q === 2 && how === "meaning" && here && failed) task.done("words");
    }
    add(box, choices("Question", questions.map(function (x, i) { return [i, x[0]]; }), q, function (v) { q = +v; show(); }), el("div", { class: "row wide" }, slider("Passages to add", 0, 5, 1, many, String, function (v) { many = v; show(); }), slider("Size of the window", 60, 200, 10, size, function (v) { return v + " tokens"; }, function (v) { size = v; show(); }), choices("Match by", [["words", "Same words"], ["meaning", "Meaning"]], how, function (v) { how = v; show(); })), out);
    show();
  }
};
