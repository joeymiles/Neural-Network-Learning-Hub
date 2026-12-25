// The exercises of lessons 7 to 16. All scenes and numbers are drawn or made up here, unless a label says otherwise.

EXERCISES.scales = {
  title: "Car or rock?", toy: "The pictures are drawn by the page. In each round the few pixels really are the same for a car and a rock.",
  intro: "You get a few blurry pixels from far away. First guess from the detail alone, then with the whole picture.",
  goals: [["detail", "Guess 5 rounds from the detail alone"], ["both", "Get 5 right with the whole picture"]],
  run: function (box, task) {
    var random = makeRandom(Date.now() % 1e6), wide = false, item, tally = { detail: [0, 0], wide: [0, 0] }, words = el("p", { class: "note big", "aria-live": "polite" }), score = el("div"), open = true;
    function fresh() { var car = random() < 0.5, bend = random() * 60 - 30; item = { car: car, bend: bend, side: random() < 0.5 ? -1 : 1, gray: [] }; for (var i = 0; i < 12; i++) item.gray.push(70 + Math.floor(random() * 60)); open = true; words.textContent = "What is it?"; paint(); }
    function patch(c, x, y, s) { item.gray.forEach(function (g, i) { c.fillStyle = "rgb(" + g + "," + g + "," + (g + 8) + ")"; c.fillRect(x + i % 4 * s, y + Math.floor(i / 4) * s, s + 0.4, s + 0.4); }); }
    var detail = drawing(220, 180, "A few blurry pixels, enlarged", function (c, W, H) { c.fillStyle = "#8b8f86"; c.fillRect(0, 0, W, H); patch(c, 30, 30, 40); });
    var scene = drawing(400, 240, "The whole scene", function (c, W, H) {
      if (!wide) { c.fillStyle = color("bg2"); c.fillRect(0, 0, W, H); say(c, "Hidden. Switch to \"Detail and whole picture\".", W / 2, H / 2, color("ink2"), "center"); return; }
      var vx = W / 2 + item.bend, hy = 95;
      c.fillStyle = "#a9bccb"; c.fillRect(0, 0, W, hy); c.fillStyle = "#7f8a68"; c.fillRect(0, hy, W, H - hy);
      c.fillStyle = "#5c5f63"; c.beginPath(); c.moveTo(vx - 5, hy); c.lineTo(vx + 5, hy); c.lineTo(W * 0.92, H); c.lineTo(W * 0.08, H); c.fill();
      for (var i = 0; i < 6; i++) { var a = Math.pow(i / 6, 2), b = Math.pow((i + 0.5) / 6, 2); line(c, [[vx + (W / 2 - vx) * a, hy + (H - hy) * a], [vx + (W / 2 - vx) * b, hy + (H - hy) * b]], "#e8e8e0", 1 + 4 * a); }
      var x = item.car ? vx - 4 : vx + item.side * 95, y = item.car ? hy - 1 : hy + 14;
      patch(c, x, y, 2.4); c.strokeStyle = "#e02828"; c.lineWidth = 2; c.strokeRect(x - 7, y - 7, 24, 22);
    });
    function paint() { detail.paint(); scene.paint(); }
    function show() { var d = tally.detail, w = tally.wide; swap(score, bars([["Detail alone", d[1] ? d[0] / d[1] : 0, d[1] ? d[0] + " of " + d[1] : "–"], ["With the whole picture", w[1] ? w[0] / w[1] : 0, w[1] ? w[0] + " of " + w[1] : "–", "good"]])); }
    function guess(car) {
      if (!open) return; open = false;
      var t = wide ? tally.wide : tally.detail, ok = car === item.car; t[1]++; if (ok) t[0]++;
      words.textContent = (ok ? "Right. " : "No. ") + "It was a " + (item.car ? "car" : "rock") + ". " + (wide ? (item.car ? "It sits where the road disappears." : "It lies in the field, far from the road.") : "The pixels alone could not tell you, so this was luck.");
      if (tally.detail[1] >= 5) task.done("detail"); if (tally.wide[0] >= 5) task.done("both"); show();
    }
    add(box, choices("You see", [["no", "Detail only"], ["yes", "Detail and whole picture"]], "no", function (v) { wide = v === "yes"; fresh(); }),
      el("div", { class: "ex-pair" }, el("figure", null, detail, el("figcaption", { text: "Fine view: the detail" })), el("figure", null, scene, el("figcaption", { text: "Coarse view: the scene" }))),
      words, el("div", { class: "row" }, button("Car", function () { guess(true); }, true), button("Rock", function () { guess(false); }, true), button("Next one", fresh)), score);
    fresh(); show();
  }
};

EXERCISES.hydra = {
  title: "Fit it into the car", toy: "The times are made up to show the pattern. The talk gives none.",
  intro: "At 36 pictures a second there are about 28 milliseconds for each. Add tasks and see what fits.",
  goals: [["over", "Run out of time with separate networks"], ["fit", "Fit at least 10 tasks with a shared backbone"]],
  run: function (box, task) {
    var tasks = 1, body = 12, head = 1, out = el("div"), limit = 1000 / 36;
    function show() {
      var apart = tasks * (body + head), shared = body + tasks * head, top = Math.max(60, apart);
      swap(out, bars([["Separate networks", apart / top, apart.toFixed(1) + " ms", apart > limit ? "bad" : "good"], ["Shared backbone", shared / top, shared.toFixed(1) + " ms", shared > limit ? "bad" : "good"], ["Time available", limit / top, limit.toFixed(1) + " ms", "plain"]]),
        el("p", { class: "note", text: apart > limit && shared <= limit ? "Separate networks are too slow. The shared one still has " + (limit - shared).toFixed(1) + " ms left." : shared > limit ? "Now even the shared one is too slow. The backbone or the heads have to get smaller." : "Both fit. Add more tasks." }),
        el("p", { class: "note", text: "One more task costs " + (body + head).toFixed(1) + " ms with separate networks, and " + head.toFixed(1) + " ms with a shared backbone." }));
      if (apart > limit) task.done("over"); if (tasks >= 10 && shared <= limit) task.done("fit");
    }
    add(box, el("div", { class: "ex-grid even" }, el("div", { class: "ex-side" },
      slider("Tasks", 1, 20, 1, tasks, String, function (v) { tasks = v; show(); }),
      slider("Backbone", 4, 24, 1, body, function (v) { return v + " ms"; }, function (v) { body = v; show(); }),
      slider("Each head", 0.5, 4, 0.5, head, function (v) { return v + " ms"; }, function (v) { head = v; show(); })), out));
    show();
  }
};

EXERCISES.projection = {
  title: "From the picture to the ground", toy: "Our camera: 1.4 meters high, zoom of 1,000 pixels. The geometry is real. The numbers are typical, not Tesla's.",
  intro: "Two curbs run straight ahead. The left side is the picture, the right side is the map you get by placing each pixel on flat ground. Add small errors.",
  goals: [["pixel", "Keep the road flat and get an error of more than 5 meters"], ["slope", "With no pixel error, find a slope that gives an error of more than 20 meters"]],
  run: function (box, task) {
    var error = 0, slope = 0, f = 1000, h = 1.4, info = el("div"), shifts = [], r = makeRandom(8);
    for (var i = 0; i < 40; i++) shifts.push(r() * 2 - 1);
    var far = []; for (var d = 6; d <= 80; d += d < 20 ? 2 : 5) far.push(d);
    function row(d) { return f * (h - d * Math.tan(slope * Math.PI / 180)) / d; }        // true pixels below the horizon
    function placed(d, x, k) { var y = row(d) + error * shifts[k % 40]; if (y <= 0.8) return null; var z = f * h / y; return [x / d * z, z]; }
    var picture = drawing(330, 320, "The camera picture with two curbs", function (c, W, H) {
      var hy = 90, s = 0.95; c.fillStyle = color("bg2"); c.fillRect(0, 0, W, H); line(c, [[0, hy], [W, hy]], color("ink3"), 1, [4, 4]); say(c, "horizon of a flat road", 6, hy - 6, color("ink2"));
      [-3, 3].forEach(function (x, s2) { var pts = far.map(function (d, i) { return [W / 2 + f * x / d * s * 0.32, hy + (row(d) + error * shifts[(i + s2 * 17) % 40]) * s]; }); line(c, pts, color("ink3"), 1.5); pts.forEach(function (p) { dot(c, p[0], p[1], 3, "#e02828"); }); });
    });
    var map = drawing(330, 320, "The map seen from above", function (c, W, H) {
      function X(x) { return W / 2 + x * 14; } function Y(z) { return H - 14 - z / 130 * (H - 24); }
      c.fillStyle = color("bg2"); c.fillRect(0, 0, W, H);
      [20, 40, 60, 80, 100, 120].forEach(function (z) { line(c, [[30, Y(z)], [W, Y(z)]], color("line"), 1); say(c, z + " m", 2, Y(z) + 4, color("ink2")); });
      [-3, 3].forEach(function (x, s2) {
        line(c, [[X(x), Y(6)], [X(x), Y(80)]], color("ink"), 1.5, [5, 4]);
        var last = null; far.forEach(function (d, i) { var p = placed(d, x, i + s2 * 17); if (!p) { last = null; return; } var q = [X(p[0]), Y(p[1])]; if (last) line(c, [last, q], "#e02828", 1.5); dot(c, q[0], q[1], 3, "#e02828"); last = q; });
      });
      dot(c, X(0), Y(0) - 4, 6, color("ink")); say(c, "camera", X(0) + 10, Y(0), color("ink2"));
    });
    function show() {
      picture.paint(); map.paint();
      var worst = 0, at = 0, lost = 0;
      far.forEach(function (d, i) { [0, 17].forEach(function (o) { var p = placed(d, 3, i + o); if (!p) { lost++; return; } var e = Math.abs(p[1] - d); if (e > worst) { worst = e; at = d; } }); });
      var near = far.reduce(function (m, d, i) { if (d > 10) return m; var p = placed(d, 3, i); return p ? Math.max(m, Math.abs(p[1] - d)) : m; }, 0);
      swap(info, el("p", { class: "note big", text: "Within 10 meters, the points are at most " + near.toFixed(2) + " m off. The worst one, really " + (at || 80) + " m away, is " + (worst > 500 ? "hundreds of meters" : worst.toFixed(1) + " m") + " off." + (lost ? " " + lost + " points can't be placed at all: they appear at or above the horizon." : "") }),
        el("p", { class: "note", text: error || slope ? "Compare the two sides. The picture still looks fine." : "With no error at all, the map is exact. Now move a slider a little." }));
      if (!slope && worst > 5) task.done("pixel"); if (!error && worst > 20) task.done("slope");
    }
    add(box, el("div", { class: "ex-pair" }, el("figure", null, picture, el("figcaption", { text: "Picture: red points found by the network" })), el("figure", null, map, el("figcaption", { text: "Map: dashed is the truth, red is the result" }))),
      el("div", { class: "row wide" }, slider("Pixel error, at most", 0, 4, 0.5, 0, function (v) { return v + " px"; }, function (v) { error = v; show(); }), slider("Slope of the road", -1, 1, 0.1, 0, function (v) { return v.toFixed(1) + "°" + (v > 0 ? " uphill" : v < 0 ? " downhill" : ""); }, function (v) { slope = v; show(); })), info);
    show();
  }
};

EXERCISES.attention = {
  title: "Ask eight cameras", toy: "Here the queries and keys are set by hand, so you can check the arithmetic. In a real network they are learned, as in the Lab below.",
  intro: "Click a spot around the car. Its query is compared with the keys of the eight cameras. Click a camera's name in the table to put a truck in front of it.",
  goals: [["two", "Find a spot where two cameras each get more than 30%"], ["block", "Block the best camera and see the attention move away"], ["flat", "Set the sharpness so low that every camera counts almost the same"]],
  run: function (box, task) {
    var N = 13, spot = [9, 3], blocked = -1, sharp = 6, names = ["Front", "Front right", "Right", "Back right", "Back", "Back left", "Left", "Front left"], table = el("div"), before = -1;
    function angle(i) { return -Math.PI / 2 + i * Math.PI / 4; }
    function work() {
      var x = spot[0] - 6, y = spot[1] - 6, d = Math.hypot(x, y) || 1, q = [x / d, y / d, 1];
      var rows = names.map(function (n, i) { var k = [Math.cos(angle(i)), Math.sin(angle(i)), i === blocked ? -1 : 0]; return { name: n, k: k, score: q[0] * k[0] + q[1] * k[1] + q[2] * k[2] }; });
      var sum = 0; rows.forEach(function (r) { r.e = Math.exp(r.score * sharp); sum += r.e; }); rows.forEach(function (r) { r.share = r.e / sum; });
      return { q: q, rows: rows };
    }
    var view = drawing(360, 360, "Map around the car. Use the arrow keys to move the spot.", function (c, W) {
      var s = W / N, w = work(), m = W / 2; c.fillStyle = color("bg2"); c.fillRect(0, 0, W, W);
      w.rows.forEach(function (r, i) { c.beginPath(); c.moveTo(m, m); c.arc(m, m, W * 0.48, angle(i) - Math.PI / 8, angle(i) + Math.PI / 8); c.closePath(); c.fillStyle = "rgba(47,124,246," + (0.04 + 0.8 * r.share).toFixed(3) + ")"; c.fill(); c.strokeStyle = color("line"); c.lineWidth = 1; c.stroke(); if (i === blocked) { c.save(); c.translate(m + Math.cos(angle(i)) * 62, m + Math.sin(angle(i)) * 62); c.rotate(angle(i) + Math.PI / 2); c.fillStyle = color("ink2"); c.fillRect(-24, -9, 48, 18); c.restore(); say(c, "truck", m + Math.cos(angle(i)) * 62, m + Math.sin(angle(i)) * 62 + 4, color("bg"), "center", 11); } });
      c.fillStyle = color("ink"); c.fillRect(m - 8, m - 15, 16, 30);
      c.fillStyle = "#e02828"; c.fillRect(spot[0] * s + 2, spot[1] * s + 2, s - 4, s - 4); say(c, "?", (spot[0] + 0.5) * s, (spot[1] + 0.5) * s + 5, "#fff", "center", 14);
    });
    function tidy(v) { return v.toFixed(2).replace(/^-0\.00$/, "0.00"); }
    function show() {
      view.paint(); var w = work(), best = 0; w.rows.forEach(function (r, i) { if (r.share > w.rows[best].share) best = i; });
      swap(table, el("table", { class: "small attention" }, el("thead", null, el("tr", null, ["Camera", "Score", "Share", ""].map(function (t) { return el("th", { text: t }); }))),
        el("tbody", null, w.rows.map(function (r, i) { return el("tr", { class: i === best ? "best" : "" }, el("td", null, el("button", { type: "button", class: "link", "aria-pressed": String(i === blocked), text: r.name + (i === blocked ? " (truck)" : ""), onclick: function () { before = i === blocked ? -1 : best === i ? i : -1; blocked = i === blocked ? -1 : i; if (before === i && work().rows[i].share < 0.1) task.done("block"); show(); } })), el("td", { text: tidy(r.score) }), el("td", { text: percent(r.share) }), el("td", null, el("span", { class: "bar-track" }, el("span", { class: "bar-fill blue", style: "width:" + 100 * r.share + "%" })))); }))),
        el("p", { class: "note", text: "Query of this spot: (" + tidy(w.q[0]) + ", " + tidy(w.q[1]) + ", 1). Two numbers for the direction and one that asks for a clear view. Key of " + w.rows[best].name.toLowerCase() + ": (" + w.rows[best].k.map(function (v) { return tidy(v); }).join(", ") + "). Multiply in pairs and add: " + w.rows[best].score.toFixed(2) + "." }));
      if (w.rows.filter(function (r) { return r.share > 0.3; }).length === 2) task.done("two");
      if (Math.max.apply(null, w.rows.map(function (r) { return r.share; })) < 0.2) task.done("flat");
    }
    view.classList.add("picks"); view.tabIndex = 0;
    function move(x, y) { if (x < 0 || y < 0 || x >= N || y >= N || (x === 6 && y === 6)) return; spot = [x, y]; show(); }
    view.addEventListener("pointerdown", function (e) { var p = view.at(e); move(Math.floor(p[0] / 360 * N), Math.floor(p[1] / 360 * N)); });
    view.addEventListener("keydown", function (e) { var a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (a) { e.preventDefault(); var x = spot[0] + a[0], y = spot[1] + a[1]; if (x === 6 && y === 6) { x += a[0]; y += a[1]; } move(x, y); } });
    add(box, el("div", { class: "ex-grid" }, view, el("div", { class: "ex-side" }, slider("Sharpness of the match", 0, 12, 0.5, sharp, String, function (v) { sharp = v; show(); }), table)));
    show();
  }
};

EXERCISES.rectify = {
  title: "The blurry-average test", toy: "One drawn scene, seen by many slightly crooked cameras. The talk shows the same test with real pictures.",
  intro: "Each car sees the same thing, but its camera is turned and shifted a bit. Average the pictures and see if they line up.",
  goals: [["blur", "Average 30 cars without straightening"], ["sharp", "Average 30 cars with straightening"], ["wrong", "See how a small calibration error brings the blur back"]],
  run: function (box, task) {
    var straight = false, left = 0, cars, words = el("p", { class: "note big", "aria-live": "polite" }), r = makeRandom(21);
    function fresh() { cars = []; for (var i = 0; i < 30; i++) cars.push([gaussian(r) * 9, gaussian(r) * 6, gaussian(r) * 0.045]); }
    function scene(c) {
      c.fillStyle = "#a9bccb"; c.fillRect(-60, -60, 460, 130); c.fillStyle = "#7f8a68"; c.fillRect(-60, 70, 460, 230);
      c.fillStyle = "#5c5f63"; c.beginPath(); c.moveTo(150, 70); c.lineTo(166, 70); c.lineTo(330, 300); c.lineTo(-10, 300); c.fill();
      line(c, [[158, 74], [160, 280]], "#f0f0e8", 4, [16, 12]);
      c.fillStyle = "#24272b"; c.beginPath(); c.moveTo(214, -60); c.lineTo(400, -60); c.lineTo(400, 300); c.lineTo(262, 300); c.bezierCurveTo(246, 200, 240, 110, 214, -60); c.fill();
      c.fillStyle = "#c9ccd0"; c.fillRect(268, 96, 34, 9); c.fillStyle = "#e02828"; c.fillRect(248, 40, 16, 22);
    }
    function draw(c, W, H, car, error) { c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.translate(W / 2, H / 2); if (!straight || error) { var k = straight ? error : 1; c.translate(car[0] * k, car[1] * k); c.rotate(car[2] * k); } c.translate(-W / 2, -H / 2); scene(c); c.restore(); }
    var one = drawing(300, 210, "The picture from one car", function (c, W, H) { draw(c, W, H, cars[pick], left); });
    var all = drawing(300, 210, "The average of all pictures", function (c, W, H) { if (!many) { c.fillStyle = color("bg2"); c.fillRect(0, 0, W, H); say(c, "Press Average", W / 2, H / 2, color("ink2"), "center"); } for (var i = 0; i < many; i++) { var sheet = document.createElement("canvas"); sheet.width = W; sheet.height = H; draw(sheet.getContext("2d"), W, H, cars[i], left); c.globalAlpha = 1 / (i + 1); c.drawImage(sheet, 0, 0, W, H); } c.globalAlpha = 1; });
    var pick = 0, many = 0;
    function show() { one.paint(); all.paint(); words.textContent = !many ? "This is what car number " + (pick + 1) + " sees." : many < 30 ? many + " cars averaged." : !straight ? "30 cars, and the edge of the car is a smear. That blur is what the network would have to learn from." : left ? "Calibration that is " + percent(left) + " off already softens the edges." : "30 cars, and the edge is sharp. Every picture now comes from the same virtual camera."; if (many === 30) { if (!straight) task.done("blur"); else if (!left) task.done("sharp"); else if (left >= 0.2) task.done("wrong"); } }
    var last = 0, run = loop(task, function (t) { if (t - last < 45) return; last = t; many++; pick = many - 1; show(); return many < 30; });
    var errorBox = slider("Error left in the calibration", 0, 0.5, 0.05, 0, percent, function (v) { left = v; show(); }); errorBox.enable(false);
    fresh();
    add(box, el("div", { class: "ex-pair" }, el("figure", null, one, el("figcaption", { text: "One car" })), el("figure", null, all, el("figcaption", { text: "The average" }))), words,
      el("div", { class: "row" }, button("Average 30 cars", function () { many = 0; run.stop(); run.start(); }, true), button("Next car", function () { run.stop(); pick = (pick + 1) % 30; show(); })),
      el("div", { class: "row wide" }, choices("Straighten the pictures", [["no", "No"], ["yes", "Yes"]], "no", function (v) { straight = v === "yes"; errorBox.enable(straight); show(); }), errorBox));
    show();
  }
};

EXERCISES.queue = {
  title: "What is still in the queue?", toy: "A small made-up drive with only a few places in each queue, so you can see them all.",
  intro: "The car drives over a turn arrow and stops at a red light. While it waits, a cyclist rides behind a bus. When the light turns green, does the car still remember both?",
  goals: [["lost", "Use the time queue alone and lose the arrow"], ["cyclist", "Use the distance queue alone and lose the cyclist"], ["both", "Keep both, with a wait of at least 10 seconds"]],
  run: function (box, task) {
    var kind = "time", wait = 6, size = 8, at = 0, out = el("div"), words = el("p", { class: "note big", "aria-live": "polite" });
    // 10 m/s until the light at 60 m (6 s), then the wait. The arrow is in view from 20 to 30 m. The cyclist is in view from 3 to 1.5 s before green.
    function moment(t) { var x = Math.min(60, t * 10), green = 6 + wait, s = []; if (x >= 20 && x < 30) s.push("arrow"); if (t >= green - 3 && t < green - 1.5) s.push("cyclist"); return { t: t, x: x, sees: s }; }
    function queues(now) {
      var a = [], b = [], next = 0, lastX = -99;
      for (var i = 0; i <= Math.round(now * 10); i++) { var m = moment(i / 10); if (i % 5 === 0) a.push(m); if (m.x - lastX >= 7.5) { b.push(m); lastX = m.x; } }
      return { time: a.slice(-size), distance: b.slice(-size) };
    }
    var road = drawing(640, 150, "The road with a turn arrow, a light, a bus and the car", function (c, W, H) {
      var m = moment(at), end = 6 + wait, X = function (x) { return 40 + x * 7.6; }; c.fillStyle = "#5c5f63"; c.fillRect(0, 60, W, 60);
      line(c, [[0, 90], [W, 90]], "#d9d9d0", 2, [14, 12]);
      say(c, "↰", X(25), 114, "#fff", "center", 30); line(c, [[X(63), 60], [X(63), 120]], "#fff", 5);
      dot(c, X(66), 40, 9, at >= end ? "#1e8e3e" : "#e02828"); say(c, at >= end ? "green" : "red", X(66) + 15, 45, color("ink2"));
      c.fillStyle = "#e8a803"; c.fillRect(X(69), 64, 74, 24); say(c, "bus", X(69) + 37, 80, "#1a1a1a", "center");
      var g = at - (end - 3); if (g >= 0 && at < end - 1.5) { var cx = X(67.5) - 10 + g * 10; dot(c, cx, 104, 7, "#2f7cf6", "#fff"); say(c, "cyclist", cx, 134, color("ink2"), "center"); } else if (g >= 1.5) say(c, "cyclist is behind the bus", W - 6, 138, color("ink2"), "right");
      c.fillStyle = "#f5f5f5"; c.fillRect(X(m.x) - 32, 96, 32, 16); c.strokeStyle = "#111"; c.strokeRect(X(m.x) - 32, 96, 32, 16);
      say(c, at.toFixed(1) + " s, " + m.x.toFixed(0) + " m driven", 8, 20, color("ink2"));
    });
    function chips(name, list, used) { return el("div", { class: "queue" + (used ? "" : " off") }, el("span", { class: "queue-name", text: name }), el("ol", { class: "chips" }, list.map(function (m) { return el("li", { class: m.sees[0] || "" }, el("b", { text: m.sees[0] || "road" }), el("span", { text: m.t.toFixed(1) + " s" })); }))); }
    function show() {
      road.paint(); var q = queues(at), t = kind !== "distance", d = kind !== "time", kept = {};
      (t ? q.time : []).concat(d ? q.distance : []).forEach(function (m) { m.sees.forEach(function (s) { kept[s] = true; }); });
      swap(out, chips("By time, every 0.5 s", q.time, t), chips("By distance, every 7.5 m", q.distance, d));
      if (at >= 6 + wait) {
        words.textContent = "Green light. The turn arrow is " + (kept.arrow ? "remembered" : "forgotten") + ". The cyclist is " + (kept.cyclist ? "remembered" : "forgotten") + ".";
        if (kind === "time" && !kept.arrow) task.done("lost"); if (kind === "distance" && !kept.cyclist) task.done("cyclist"); if (kept.arrow && kept.cyclist && wait >= 10) task.done("both");
      } else words.textContent = at === 0 ? "Press Drive." : at < 6 ? "Driving. Both queues fill up." : "Waiting at the red light. Watch which queue keeps changing.";
    }
    var last = 0, run = loop(task, function (t) { if (!last) last = t; at = Math.min(6 + wait, at + Math.min(0.1, (t - last) / 1000) * 3); last = t; show(); return at < 6 + wait; });
    function reset() { run.stop(); at = 0; show(); }
    add(box, el("div", { class: "pan" }, road), words, out, el("div", { class: "row" }, button("Drive", function () { at = 0; last = 0; run.stop(); run.start(); }, true), button("Jump to green", function () { run.stop(); at = 6 + wait; show(); })),
      el("div", { class: "row wide" }, choices("The network may use", [["time", "Time queue"], ["distance", "Distance queue"], ["both", "Both"]], kind, function (v) { kind = v; show(); }),
        slider("Wait at the light", 3, 20, 1, wait, function (v) { return v + " s"; }, function (v) { wait = v; reset(); }), slider("Places in each queue", 4, 12, 1, size, String, function (v) { size = v; show(); })));
    show();
  }
};

EXERCISES.spatial = {
  title: "Paint the memory", toy: "The squares hold plain colors here. In the real thing each holds learned numbers.",
  intro: "Drive with the arrow keys or the buttons. The bright area is what the car sees now. A truck drives beside you and blocks part of the view.",
  goals: [["cover", "Fill in 70% of the map"], ["spoil", "Choose Write anyway and spoil a part of the memory you had right"], ["off", "Switch the memory off and see what is left"]],
  run: function (box, task) {
    var W0 = 30, H0 = 18, car, truck, memory, mode = "careful", info = el("div"), spoiled;
    var world = []; for (var y = 0; y < H0; y++) for (var x = 0; x < W0; x++) { var road = (y >= 7 && y <= 10) || (x >= 6 && x <= 8) || (x >= 20 && x <= 22); world.push(road ? ((y >= 7 && y <= 10 && (y === 7 || y === 10) && !(x >= 6 && x <= 8) && !(x >= 20 && x <= 22)) || (!(y >= 7 && y <= 10) && (x === 6 || x === 8 || x === 20 || x === 22)) ? 2 : 1) : 0); }
    var paints = ["#7f8a68", "#5c5f63", "#d8d4c4", "#e8a803"];           // field, road, curb, truck
    function truckAt() { return [clamp(car[0] + truck[0], 1, W0 - 2), clamp(car[1] + truck[1], 1, H0 - 2)]; }
    function hit(x, y) { var t = truckAt(); return Math.abs(x - t[0]) <= 1.01 && Math.abs(y - t[1]) <= 0.51; }
    function sees(x, y) {        // 0 no, 1 yes, 2 the truck is in the way
      var d = Math.hypot(x - car[0], y - car[1]); if (d > 5.6) return 0;
      for (var s = 0.5; s < d; s += 0.25) if (hit(Math.round(car[0] + (x - car[0]) * s / d), Math.round(car[1] + (y - car[1]) * s / d))) return 2;
      return hit(x, y) ? 2 : 1;
    }
    function look() { for (var y = 0; y < H0; y++) for (var x = 0; x < W0; x++) { var s = sees(x, y), i = y * W0 + x; if (s === 1) memory[i] = world[i]; else if (s === 2 && mode === "anyway") { if (memory[i] === world[i]) spoiled++; memory[i] = 3; } } }
    var view = drawing(660, 396, "The memory map. Use the arrow keys to drive.", function (c, W) {
      var s = W / W0; c.fillStyle = color("bg2"); c.fillRect(0, 0, W, 396);
      for (var y = 0; y < H0; y++) for (var x = 0; x < W0; x++) { var i = y * W0 + x, now = sees(x, y), v = mode === "off" ? (now === 1 ? world[i] : -1) : memory[i]; if (v < 0) continue; c.globalAlpha = now === 1 ? 1 : 0.5; c.fillStyle = paints[v]; c.fillRect(x * s, y * s, s, s); }
      c.globalAlpha = 1; var t = truckAt(); c.fillStyle = "#e8a803"; c.fillRect((t[0] - 1) * s, t[1] * s, 3 * s, s); say(c, "truck", (t[0] + 0.5) * s, (t[1] + 0.72) * s, "#1a1a1a", "center", 12);
      dot(c, (car[0] + 0.5) * s, (car[1] + 0.5) * s, 9, "#e02828", "#fff");
    });
    function show() {
      view.paint(); var right = 0, wrong = 0; memory.forEach(function (v, i) { if (v === world[i]) right++; else if (v >= 0) wrong++; });
      var n = memory.length, now = 0; if (mode === "off") for (var y = 0; y < H0; y++) for (var x = 0; x < W0; x++) if (sees(x, y) === 1) now++;
      swap(info, bars([["Remembered right", (mode === "off" ? now : right) / n, percent((mode === "off" ? now : right) / n), "good"], ["Remembered wrong", mode === "off" ? 0 : wrong / n, percent(mode === "off" ? 0 : wrong / n), "bad"]]),
        el("p", { class: "note", text: mode === "off" ? "Without memory, only what is in view right now exists. The rest of the road is gone." : mode === "anyway" ? "Wherever the truck is in the way, the map now says \"truck\" (yellow), even over squares it had right before." : "Squares behind the truck keep what they had." }));
      if (right / n >= 0.7 && mode !== "off") task.done("cover"); if (mode === "anyway" && spoiled > 15) task.done("spoil"); if (mode === "off" && moved > 3) task.done("off");
    }
    var moved = 0;
    function drive(dx, dy) { var x = car[0] + dx, y = car[1] + dy; if (x < 0 || y < 0 || x >= W0 || y >= H0 || world[y * W0 + x] === 0) return false; car = [x, y]; moved++; if (moved % 9 === 0) truck = [truck[0], -truck[1]]; look(); show(); return true; }
    function reset() { run.stop(); car = [2, 9]; truck = [1, 3]; memory = new Array(W0 * H0).fill(-1); spoiled = 0; moved = 0; look(); show(); }
    view.tabIndex = 0; view.addEventListener("keydown", function (e) { var a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (a) { e.preventDefault(); run.stop(); drive(a[0], a[1]); } });
    // The tour visits both side roads and the far end.
    var stops = [[7, 9], [7, 2], [7, 15], [7, 9], [21, 9], [21, 2], [21, 15], [21, 9], [28, 9]], leg = 0, last = 0;
    var run = loop(task, function (t) { if (t - last < 70) return; last = t; var g = stops[leg]; if (!g) return false; if (car[0] === g[0] && car[1] === g[1]) { leg++; return; } var dx = Math.sign(g[0] - car[0]), dy = Math.sign(g[1] - car[1]); if (!(dx && drive(dx, 0)) && !(dy && drive(0, dy))) leg++; });
    add(box, view, el("div", { class: "row" }, button("Drive the tour", function () { leg = 0; run.start(); }, true), [["←", -1, 0, "Left"], ["↑", 0, -1, "Up"], ["↓", 0, 1, "Down"], ["→", 1, 0, "Right"]].map(function (a) { var b = button(a[0], function () { run.stop(); drive(a[1], a[2]); }); b.setAttribute("aria-label", a[3]); return b; }), button("Start over", reset)),
      choices("When something blocks the view", [["careful", "Leave the memory alone"], ["anyway", "Write anyway"], ["off", "No memory at all"]], mode, function (v) { mode = v; moved = 0; look(); show(); }), info);
    reset();
  }
};

EXERCISES.pipeline = {
  title: "Build it, then break it",
  intro: "First put the parts in order, from the cameras to the answers. Then read a symptom and find the missing part.",
  goals: [["order", "Put all seven parts in order"], ["repair", "Find the missing part in all seven cases"]],
  run: function (box, task) {
    var parts = ["Rectification", "RegNet backbone", "BiFPN", "Transformer", "Feature queue", "Video module", "HydraNet heads"];
    var hints = ["straightens the pictures", "pixels to features", "fine and coarse trade information", "from pictures to the map", "keeps recent moments", "joins the moments over time", "read off the answers"];
    var broken = ["Each car's map is a bit off, and each in a different way.", "The network sees raw brightness numbers and can't make sense of anything.", "Close cars are found. Tiny ones at the end of the highway are taken for rocks.", "In every picture the curbs look great. On the map they are a mess.", "The video part works, but it only ever gets the present moment.", "The recent moments are all stored, but nothing combines them. So there is still no speed.", "The map features are excellent, but nobody turns them into cars, lanes and lights."];
    var order = shuffled(parts.map(function (p, i) { return i; }), Math.random), list = el("ol", { class: "sorter" }), words = el("p", { class: "note big", "aria-live": "polite" }), cases = shuffled(parts.map(function (p, i) { return i; }), Math.random), at = 0, clean = 0, repair = el("div");
    if (order.join() === "0,1,2,3,4,5,6") order.reverse();
    function showOrder(focus) {
      sorter(list, order.map(function (i) { return parts[i] + ": " + hints[i]; }), function (a, b) { var t = order[a]; order[a] = order[b]; order[b] = t; showOrder(b); }, focus);
    }
    function showCase(text) {
      if (at >= 7) { swap(repair, el("p", { class: "note big", text: "All seven found, " + clean + " of them at the first try. You know why each part is there." })); task.done("repair"); return; }
      var tried = false, note = el("p", { class: "note", "aria-live": "polite", text: text || "" });
      swap(repair, el("p", null, el("b", { text: "Case " + (at + 1) + " of 7. " }), broken[cases[at]]), el("div", { class: "row" }, parts.map(function (p, i) { return button(p, function (e) { if (i === cases[at]) { if (!tried) clean++; at++; showCase("Right, it was the " + p + "."); } else { tried = true; e.currentTarget.disabled = true; note.textContent = "Not that one. The " + p + " part " + ["straightens the pictures", "turns pixels into features", "lets fine and coarse features trade information", "carries features from the pictures to the map", "keeps recent moments", "joins the moments over time", "reads off the answers"][i] + "."; } }); })), note);
    }
    add(box, el("h4", { text: "1. Put the parts in order" }), el("p", { class: "note", text: "The first part, next to the cameras, goes on top." }), list, el("div", { class: "row" }, button("Check", function () { var n = 0; while (n < 7 && order[n] === n) n++; if (n === 7) { words.textContent = "That is the pipeline from the talk."; task.done("order"); } else words.textContent = n ? "The first " + n + " " + (n === 1 ? "is" : "are") + " right. Look again at number " + (n + 1) + "." : "The first one is not right yet. What has to happen before anything looks at the picture?"; }, true)), words, el("h4", { text: "2. What is missing?" }), repair);
    showOrder(); showCase();
  }
};

EXERCISES.labels = {
  title: "How many labels, and which ones?", toy: "Simple arithmetic with numbers you choose. None of them are Tesla's.",
  intro: "On the left, compare drawing on every picture with labeling once in 3D. On the right, compare picking clips at random with searching for a rare case.",
  goals: [["many", "Find a setting that needs more than 100,000 outlines in pictures"], ["rare", "Collect at least 300 rare clips with a labeling budget of 1,000"]],
  run: function (box, task) {
    var things = 10, seconds = 30, seenBy = 2, rare = 4, budget = 1000, exact = 0.2, a = el("div"), b = el("div");
    function show() {
      var flat = things * seconds * 36 * seenBy, found = budget / Math.pow(10, rare), hunted = budget * exact;
      swap(a, bars([["In every picture", 1, commas(flat)], ["Once in 3D", things / flat, commas(things), "good"]]), el("p", { class: "note", text: "At 10 seconds each, that is " + commas(flat / 360) + " hours against " + Math.max(1, Math.round(things * 10 / 60)) + " minutes. In truth a 3D label takes longer to draw, and moving things need several. The gap stays huge." }));
      swap(b, bars([["Picked at random", found / budget, found < 1 ? found.toFixed(found < 0.1 ? 2 : 1) : commas(found)], ["Found with a trigger", hunted / budget, commas(hunted), "good"]]), el("p", { class: "note", text: found < 1 ? "At random you would most likely find none at all." : "Random picking finds a few." }), el("p", { class: "note", text: "The trigger needs enough cars on the road to see the case often enough in the first place." }));
      if (flat > 100000) task.done("many"); if (hunted >= 300 && rare >= 3) task.done("rare");
    }
    add(box, el("div", { class: "ex-pair wide" },
      el("div", { class: "ex-side" }, el("h4", { text: "Labels for one clip" }), slider("Things to label", 1, 40, 1, things, String, function (v) { things = v; show(); }), slider("Length of the clip", 5, 60, 5, seconds, function (v) { return v + " s"; }, function (v) { seconds = v; show(); }), slider("Cameras that see each thing", 1, 5, 1, seenBy, String, function (v) { seenBy = v; show(); }), a),
      el("div", { class: "ex-side" }, el("h4", { text: "Rare clips in a budget of 1,000" }), slider("The case happens in 1 of", 1, 6, 1, rare, function (v) { return commas(Math.pow(10, v)) + " clips"; }, function (v) { rare = v; show(); }), slider("Share of trigger hits that are real", 0.05, 0.9, 0.05, exact, percent, function (v) { exact = v; show(); }), b)));
    show();
  }
};

EXERCISES.occupancy = {
  title: "Box or blocks?", toy: "Seen from the side, on a small grid. The detector here is a made-up one that knows only cars, trucks and people.",
  intro: "Pick an object. The left side shows a detector with boxes, the right side marks filled squares. Compare what each tells the car.",
  goals: [["none", "Find an object that the detector misses completely"], ["waste", "Find a box that is more than half empty"], ["own", "Draw something of your own"]],
  run: function (box, task) {
    var W0 = 16, H0 = 9, cells = [], known = "", info = el("div");
    var things = {
      car: ["a car", ["....####........", "...######.......", "..############..", "..############..", "...##.....##...."]],
      ladder: ["a truck", ["......########..", "..##########....", "..##########....", "..##########....", "...##....##....."]],
      crane: ["a truck", [".............##.", "...........##...", ".........##.....", ".......##.......", ".....##.........", "..#######.......", "..########......", "...##..##......."]],
      tree: ["", ["..........##....", ".........####...", "...##########...", "..############..", ".........###...."]],
      flipped: ["", ["...##....##.....", "..############..", "..############..", "..#########....."]]
    };
    function load(n) { var t = things[n], rows = t[1]; known = t[0]; cells = new Array(W0 * H0).fill(0); rows.forEach(function (r, i) { for (var x = 0; x < W0; x++) if (r[x] === "#") cells[(H0 - rows.length + i) * W0 + x] = 1; }); show(); }
    function bounds() { var b = null; cells.forEach(function (v, i) { if (!v) return; var x = i % W0, y = Math.floor(i / W0); b = b ? [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)] : [x, y, x, y]; }); return b; }
    function ground(c, W, H) { c.fillStyle = color("bg2"); c.fillRect(0, 0, W, H); line(c, [[0, H - 1], [W, H - 1]], color("ink3"), 3); }
    var left = drawing(320, 180, "The object with a box around it", function (c, W, H) { var s = W / W0; ground(c, W, H); cells.forEach(function (v, i) { if (v) { c.fillStyle = color("ink3"); c.fillRect(i % W0 * s, Math.floor(i / W0) * s, s + 0.3, s + 0.3); } }); var b = bounds(); if (b && known) { c.strokeStyle = "#e02828"; c.lineWidth = 3; c.strokeRect(b[0] * s, b[1] * s, (b[2] - b[0] + 1) * s, (b[3] - b[1] + 1) * s); } else say(c, "nothing reported", W / 2, 20, color("warn"), "center", 14); });
    var right = drawing(320, 180, "The filled squares. Press and drag to draw.", function (c, W, H) { var s = W / W0; ground(c, W, H); for (var i = 0; i < cells.length; i++) { c.fillStyle = cells[i] ? "#e02828" : color("bg"); c.fillRect(i % W0 * s + 0.5, Math.floor(i / W0) * s + 0.5, s - 1, s - 1); } });
    function show() {
      left.paint(); right.paint(); var b = bounds(), full = cells.filter(Boolean).length, area = b ? (b[2] - b[0] + 1) * (b[3] - b[1] + 1) : 0, empty = area ? 1 - full / area : 0;
      swap(info, el("p", { class: "note big", text: !b ? "The road is clear." : known ? "The detector says: " + known + ". " + percent(empty) + " of its box is empty air." : "The detector says nothing, because this is not on its list. The blocks still say: do not drive here." }));
      if (b && !known && !own) task.done("none"); if (known && empty > 0.5) task.done("waste"); if (own && full > 5) task.done("own");
    }
    var own = false, down = false, pen = 1;
    function at(e) { var p = right.at(e); return clamp(Math.floor(p[1] / 20), 0, H0 - 1) * W0 + clamp(Math.floor(p[0] / 20), 0, W0 - 1); }
    right.classList.add("draws");
    right.addEventListener("pointerdown", function (e) { var i = at(e); own = true; known = ""; pen = cells[i] ? 0 : 1; cells[i] = pen; down = true; right.setPointerCapture(e.pointerId); pickBox.set(""); show(); });
    right.addEventListener("pointermove", function (e) { if (down) { cells[at(e)] = pen; show(); } });
    ["pointerup", "pointercancel"].forEach(function (n) { right.addEventListener(n, function () { down = false; }); });
    var pickBox = choices("Object", [["car", "Car"], ["ladder", "Truck with a ladder"], ["crane", "Crane"], ["tree", "Fallen tree"], ["flipped", "Overturned truck"]], "car", function (v) { own = false; load(v); });
    add(box, pickBox, el("div", { class: "ex-pair" }, el("figure", null, left, el("figcaption", { text: "Detector with boxes" })), el("figure", null, right, el("figcaption", { text: "Filled space. Draw here if you like" }))), info, el("div", { class: "row" }, button("Clear", function () { own = true; known = ""; cells = cells.map(function () { return 0; }); pickBox.set(""); show(); })));
    load("car");
  }
};
