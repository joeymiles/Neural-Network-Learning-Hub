// The pages around the lessons: menu, search, glossary words, quizzes, notes and progress.
var app = document.getElementById("app"), main, crumbs, closers = [];

// ---- what the browser remembers ---------------------------------------------
// at: the step where the reader left each lesson's Lab, and the network they last explored. side: "folded" when the menu is hidden.
var STORE = "neuron-hub-2";
function nothingSaved() { return { read: {}, goals: {}, deck: {}, best: {}, notes: {}, cards: {}, at: {}, theme: "", map: "", side: "" }; }
var saved = nothingSaved();
try { var old = JSON.parse(localStorage.getItem(STORE)); if (old) for (var part in saved) if (old[part]) saved[part] = old[part]; } catch (e) { /* nothing saved yet, or storage is off */ }
var canSave = true;
function save() { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (e) { canSave = false; } }

function day(offset) { var d = new Date(); d.setDate(d.getDate() + (offset || 0)); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
// Missed questions come back after 1, 3 and 7 days. Three right answers on due days and a question leaves the list.
function remember(q, right) {
  var c = saved.deck[q.id];
  if (!right) saved.deck[q.id] = { box: 1, due: day(1) };
  else if (c && c.due <= day()) { if (c.box === 3) delete saved.deck[q.id]; else saved.deck[q.id] = { box: c.box + 1, due: day(c.box === 1 ? 3 : 7) }; }
  save();
}
function missed(dueOnly) { return QUIZ.filter(function (q) { var c = saved.deck[q.id]; return c && (!dueOnly || c.due <= day()); }); }
function shuffled(list, random) { var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function lessonOf(q) { return +q.id.split("-")[0]; }
function plural(n, word) { return commas(n) + " " + word + (n === 1 ? "" : "s"); }

// ---- glossary words in the text ---------------------------------------------
var FORMS = [];
GLOSSARY.forEach(function (g) { g.forms.forEach(function (f) { FORMS.push([f, g]); }); });
FORMS.sort(function (a, b) { return b[0].length - a[0].length; });
var byForm = {}; FORMS.forEach(function (f) { byForm[f[0].toLowerCase()] = f[1]; });
var WORDS = new RegExp("(^|[^A-Za-z0-9-])(" + FORMS.map(function (f) { return f[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")(?![A-Za-z0-9-])", "gi");
// Links each glossary word at its first use inside node. n is the lesson, 0 for other pages.
function mark(node, n, skip) {
  var used = {}; if (skip) used[skip] = true;
  (function walk(at) {
    Array.prototype.slice.call(at.childNodes).forEach(function (kid) {
      if (kid.nodeType === 1) { if (!/^(A|BUTTON|H1|H2|H3|H4|CODE|TH|OUTPUT|INPUT|TEXTAREA|CANVAS)$/.test(kid.tagName) && !kid.classList.contains("formula")) walk(kid); return; }
      if (kid.nodeType !== 3) return;
      var text = kid.nodeValue, done = 0, out = null, m; WORDS.lastIndex = 0;
      while ((m = WORDS.exec(text))) {
        var g = byForm[m[2].toLowerCase()], start = m.index + m[1].length;
        WORDS.lastIndex = start + m[2].length;
        if (used[g.id] || (g.only && g.only.indexOf(n) < 0)) continue;
        if (g.not && g.not.some(function (x) { var p = text.toLowerCase().indexOf(x); return p >= 0 && start >= p && start < p + x.length; })) continue;
        used[g.id] = true; out = out || document.createDocumentFragment();
        add(out, text.slice(done, start));
        add(out, el("a", { class: "word", href: "#/glossary/" + g.id, "data-word": g.id, "aria-haspopup": "dialog", text: m[2] }));
        done = start + m[2].length;
      }
      if (out) { add(out, text.slice(done)); at.replaceChild(out, kid); }
    });
  })(node);
  return node;
}
var card = null, cardFrom = null;
function closeCard(back) { if (card) { card.remove(); card = null; if (cardFrom) { cardFrom.removeAttribute("aria-expanded"); if (back) cardFrom.focus(); } cardFrom = null; } }
function openCard(link) {
  var same = cardFrom === link; closeCard(); if (same) return;
  var g = GLOSSARY.filter(function (x) { return x.id === link.dataset.word; })[0], l = LESSONS[g.lesson - 1];
  card = el("div", { class: "card", role: "dialog", "aria-label": g.name, tabindex: "-1" }, el("b", { text: g.name }), el("p", { text: g.text }),
    el("div", { class: "card-links" }, (location.hash + "/").indexOf("#/lesson/" + l.n + "/") === 0 && !/\/quiz$/.test(location.hash) ? null : el("a", { href: "#/lesson/" + l.n, text: "Lesson " + l.n + ": " + l.title }), el("a", { href: "#/glossary/" + g.id, text: "Open in the glossary" })));
  main.appendChild(card); cardFrom = link; link.setAttribute("aria-expanded", "true");
  var r = link.getClientRects()[0] || link.getBoundingClientRect(), m = main.getBoundingClientRect(), w = Math.min(340, m.width - 24);
  card.style.width = w + "px"; card.style.left = clamp(r.left - m.left, 12, m.width - w - 12) + "px";
  var below = r.bottom - m.top + main.scrollTop + 6, above = r.top - m.top + main.scrollTop - card.offsetHeight - 6;
  card.style.top = (r.bottom + card.offsetHeight + 12 > m.bottom && above > main.scrollTop ? above : below) + "px";
  card.focus({ preventScroll: true });
}
// What was really clicked, also inside the Lab, which hides its parts from the page.
function clicked(e) { var at = e.composedPath()[0]; return at.closest ? at : document.body; }
document.addEventListener("click", function (e) {
  var w = clicked(e).closest("a.word");
  if (w && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); openCard(w); }
  else if (card && !card.contains(e.target)) closeCard();
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") { closeCard(true); closeDrawer(); hideSearch(); }
  if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !clicked(e).closest("input, textarea, select, dialog")) { e.preventDefault(); searchBox.focus(); }
});

// ---- small parts ------------------------------------------------------------
function link(href, text, cls) { var out = /^https?:/.test(href); return el("a", { href: href, class: cls, text: text, target: out ? "_blank" : null, rel: out ? "noopener noreferrer" : null }); }
function seconds(t) { var p = t.split(":"); return +p[0] * 60 + +p[1]; }
function talkLink(t) { return link(HUB.talk + "&t=" + seconds(t) + "s", t); }
// A list with Up and Down buttons. swapRows(a, b) is called to trade two places.
function sorter(list, rows, swapRows, focus, locked) {
  swap(list, rows.map(function (r, i) {
    var up = el("button", { type: "button", class: "btn tiny", text: "Up", "aria-label": "Move up: " + r, disabled: locked || i === 0, onclick: function () { swapRows(i, i - 1); } });
    var down = el("button", { type: "button", class: "btn tiny", text: "Down", "aria-label": "Move down: " + r, disabled: locked || i === rows.length - 1, onclick: function () { swapRows(i, i + 1); } });
    return el("li", null, el("span", { text: r }), up, down);
  }));
  if (focus !== undefined && list.children[focus]) { var b = list.children[focus].querySelector("button:not([disabled])"); if (b) b.focus({ preventScroll: true }); }
}

// ---- exercises and the Lab --------------------------------------------------
// A lesson can have an exercise, steps in the Lab, or both. Every challenge of either counts.
function goalsOf(l) {
  return (l.exercise ? EXERCISES[l.exercise].goals.map(function (g) { return g[0]; }) : []).concat((allSteps(l.n) || []).filter(function (s) { return s.task; }).map(function (s) { return "step." + s.id; }));
}
function goalKey(l, id) { return l.n + "." + id; }
function goalsDone(l) { return goalsOf(l).filter(function (id) { return saved.goals[goalKey(l, id)]; }).length; }
function finished(l) { return goalsDone(l) === goalsOf(l).length; }
function reached(key) { if (saved.goals[key]) return false; saved.goals[key] = day(); save(); menu(); return true; }

function exerciseBox(l) {
  var task = EXERCISES[l.exercise], list = el("ul", { class: "goals" }), box = el("div", { class: "ex-body" });
  function paint() { swap(list, task.goals.map(function (g) { var ok = saved.goals[goalKey(l, g[0])]; return el("li", { class: ok ? "ok" : "" }, el("span", { class: "tick", "aria-hidden": "true" }), el("span", { text: g[1] }), ok ? el("span", { class: "sr", text: " (done)" }) : null); })); }
  paint();
  var node = el("section", { class: "exercise" }, el("div", { class: "ex-head" }, el("span", { class: "tag ex-tag", text: "Exercise" }), el("h2", { text: task.title })), el("p", { text: task.intro }), el("div", { class: "goal-box" }, el("b", { text: "Try to do this" }), list), box, task.toy ? el("p", { class: "toy", text: task.toy }) : null);
  setTimeout(function () {          // the drawings need to be on the page to know their size
    if (!node.isConnected) return;
    task.run(box, { done: function (id) { if (reached(goalKey(l, id))) paint(); }, onClose: function (f) { closers.push(f); } });
  }, 0);
  return node;
}
// The part of a lesson that holds its steps in the Lab. route() puts the Lab into the box.
function labSection(l, s, step) {
  var box = el("div", { class: "lab-box" }); box.place = { lesson: l.n, step: step };
  return el("section", { class: "lab" }, el("div", { class: "lab-head" }, el("span", { class: "tag lab-tag", text: "Lab" }), el("h2", { text: s.h })), mark(el("p", { text: s.text }), l.n), box, s.toy ? el("p", { class: "toy", text: s.toy }) : null);
}
// Scrolls to a part of a lesson. When the Lab is too tall to fit below its heading, the Lab itself goes to the top.
function showPart(part) {
  var box = part.querySelector(".lab-box"), from = box && box.getBoundingClientRect().bottom - part.getBoundingClientRect().top > main.clientHeight - 16 ? box : part;
  main.scrollTop += from.getBoundingClientRect().top - main.getBoundingClientRect().top - (from === box ? 8 : 16);
}
// What the Lab asks of the page around it.
function isStepDone(n, id) { return !!saved.goals[n + ".step." + id]; }
function markStepDone(n, id) { reached(n + ".step." + id); }
function keepStep(n, step) { if (saved.at[n] !== step) { saved.at[n] = step; save(); } }
function keptStep(n) { return clamp(saved.at[n] || 0, 0, allSteps(n).length - 1); }
function leaveSteps() {
  var next = main.querySelector(".lesson > .lab + *"); if (!next) return;
  main.scrollTo({ top: main.scrollTop + next.getBoundingClientRect().top - main.getBoundingClientRect().top - 16, behavior: smooth() });
  next.tabIndex = -1; next.focus({ preventScroll: true });
}
function exploreHere() { lab.keep = true; keepPlace(); travel("#/lab/" + networks[lab.name].slug); }
function leaveCompareAddress() { try { history.replaceState(history.state, "", location.hash.replace(/\/compare$/, "")); } catch (e) { /* the address keeps its ending */ } }

// ---- quiz -------------------------------------------------------------------
function quiz(questions, title, lesson) {
  var box = el("div", { class: "quiz" }), list = shuffled(questions, Math.random), at = 0, right = 0, wrong = [];
  function finish() {
    var total = right + wrong.length; if (lesson && total === list.length) { var p = right / total; if (!(saved.best[lesson] >= p)) saved.best[lesson] = p; save(); menu(); }
    swap(box, el("h2", { text: right + " of " + total + " right", tabindex: "-1" }), total < list.length ? el("p", { class: "note", text: "You stopped after " + plural(total, "question") + " of " + list.length + "." }) : null,
      el("p", { text: !wrong.length ? "All of them. Come back in a few days and see if it stuck." : "The ones you missed are on your review list and come back tomorrow." }),
      wrong.length ? el("ul", { class: "plain" }, wrong.map(function (q) { var l = LESSONS[lessonOf(q) - 1]; return el("li", null, q.q + " ", link("#/lesson/" + l.n, "Lesson " + l.n)); })) : null,
      el("div", { class: "row" }, button("Again", function () { list = shuffled(questions, Math.random); at = right = 0; wrong = []; show(); }, true), wrong.length ? button("Only the missed ones", function () { list = shuffled(wrong, Math.random); at = right = 0; wrong = []; lesson = 0; show(); }) : null, lesson && LESSONS[lesson] ? link("#/lesson/" + (lesson + 1), "Next lesson: " + LESSONS[lesson].title, "btn") : null));
  }
  function show() {
    if (at >= list.length) return finish();
    var q = list[at], after = el("div", { "aria-live": "polite" }), body, heading = el("h2", { text: q.q, tabindex: "-1" });
    function answer(ok) {
      if (ok) right++; else wrong.push(q); remember(q, ok); menu();
      var l = LESSONS[lessonOf(q) - 1], next = button(at + 1 < list.length ? "Next question" : "See the result", function () { at++; show(); if (at < list.length) box.querySelector("h2").focus({ preventScroll: true }); }, true);
      swap(after, el("div", { class: "why " + (ok ? "ok" : "no") }, el("b", { text: ok ? "Right. " : "Not quite. " }), mark(el("span", { text: q.why }), l.n), " ", lesson ? null : link("#/lesson/" + l.n, "Lesson " + l.n)), next);
      next.focus({ preventScroll: true }); next.scrollIntoView({ block: "nearest" });
    }
    if (q.a) {
      body = el("div", { class: "options" }, shuffled(q.a.map(function (t, i) { return [t, i === 0]; }), Math.random).map(function (o) {
        return el("button", { type: "button", class: "option", "data-right": o[1] ? "1" : null, text: o[0], onclick: function (e) {
          Array.prototype.forEach.call(body.children, function (b) { b.disabled = true; if (b.dataset.right) { b.classList.add("ok"); add(b, el("span", { class: "sr", text: " (the right answer)" })); } });
          if (!o[1]) e.currentTarget.classList.add("no"); answer(o[1]);
        } });
      }));
    } else {
      var order = shuffled(q.order, Math.random), ul = el("ol", { class: "sorter" }); if (order.join() === q.order.join()) order.reverse();
      var paint = function (focus, locked) { sorter(ul, order, function (a, b) { var t = order[a]; order[a] = order[b]; order[b] = t; paint(b); }, focus, locked); };
      paint();
      var check = button("Check the order", function () {
        var ok = order.join() === q.order.join(); check.remove(); paint(undefined, true);
        Array.prototype.forEach.call(ul.children, function (li, i) { li.classList.add(order[i] === q.order[i] ? "ok" : "no"); });
        if (!ok) add(body, el("p", { class: "note" }, el("b", { text: "The right order: " }), q.order.join(" → ")));
        answer(ok);
      }, true);
      body = el("div", null, el("p", { class: "note", text: "Use Up and Down to put these in order." }), ul, check);
    }
    swap(box, el("div", { class: "quiz-top" }, el("span", { text: title }), el("span", null, (at + 1) + " of " + list.length, at ? el("button", { type: "button", class: "link stop", onclick: finish, text: "Stop here" }) : null)), el("div", { class: "meter" }, el("span", { style: "width:" + 100 * at / list.length + "%" })), heading, body, after);
  }
  show(); return box;
}

// ---- pages ------------------------------------------------------------------
var KINDS = { start: "The simplest version", wall: "The wall", fix: "The fix", more: "Good to know" };
var PAGES = {
  home: function () {
    var read = LESSONS.filter(function (l) { return saved.read[l.n]; }).length, next = LESSONS.filter(function (l) { return !saved.read[l.n]; })[0];
    var goals = 0, done = 0; LESSONS.forEach(function (l) { goals += goalsOf(l).length; done += goalsDone(l); });
    var due = missed(true).length;
    return ["Home", [el("div", { class: "hero" }, el("div", null, el("h1", { text: HUB.name }),
      el("p", { text: "Start with a single neuron and work up to a car that draws its own map of the road from eight cameras. No math background needed. Each lesson takes the simplest version, shows where it breaks, and adds the one idea that fixes it." }),
      el("div", { class: "row" }, next ? link("#/lesson/" + next.n, (read ? "Continue: " : "Start here: ") + next.title, "btn main") : link("#/quiz", "All lessons read. Take a quiz", "btn main"), link("#/talk", "What is this built on?", "btn"))), network()),
      el("div", { class: "tiles" },
        el("a", { class: "tile", href: "#/learn" }, el("span", { text: "Lessons read" }), el("b", { text: read + " of " + LESSONS.length })),
        el("a", { class: "tile", href: "#/quiz" }, el("span", { text: "Challenges done" }), el("b", { text: done + " of " + goals })),
        el("a", { class: "tile", href: due ? "#/review" : "#/quiz" }, el("span", { text: "Questions to review today" }), el("b", { text: String(due) }))),
      el("h2", { text: "Where to go" }), el("div", { class: "areas" }, [
        ["#/learn", "Learn", LESSONS.length + " lessons in order. Read a short part, then try it on the same page."],
        ["#/lab", "Lab", "Train real networks in your browser and watch every neuron. A coach explains what happens."],
        ["#/quiz", "Quiz", "10 to " + QUIZ.length + " questions, a list of the ones you missed, and cards for the words."],
        ["#/glossary", "Glossary", GLOSSARY.length + " words in plain language, linked wherever they come up."],
        ["#/map", "Mind map", "The whole course in one picture. Zoom in to a single idea, and see what you already know."],
        ["#/talk", "Follow the talk", "The talk behind lessons 6 to 14, minute by minute."]
      ].map(function (a) { return el("a", { class: "area", href: a[0] }, el("b", { text: a[1] }), a[2]); }))]];
  },
  learn: function () {
    return ["Learn", [el("h1", { text: "Learn" }), el("p", { class: "lead", text: "One path from a single neuron to a car that sees. Every lesson takes the simplest version, shows where it breaks, and adds the one idea that fixes it. Then you try it yourself." }),
      HUB.stages.map(function (s, i) {
        return el("section", { class: "stage" }, el("div", { class: "stage-head" }, el("span", { class: "stage-num", text: String(i + 1) }), el("div", null, el("h2", { text: s.title }), el("p", { text: s.text }))),
          el("div", { class: "lesson-cards" }, LESSONS.filter(function (l) { return l.stage === i; }).map(function (l) {
            return el("a", { class: "lesson-card" + (saved.read[l.n] ? " read" : ""), href: "#/lesson/" + l.n }, el("span", { class: "num", text: "Lesson " + l.n + (saved.read[l.n] ? ", read" : "") }), el("b", { text: l.title }), el("span", { class: "sum", text: l.summary }), el("span", { class: "num", text: "about " + l.minutes + " minutes · " + goalsDone(l) + " of " + goalsOf(l).length + " challenges" }));
          })));
      })]];
  },
  // #/lesson/5 is the lesson, /quiz its quiz, /3 its third part, /lab its Lab, and /lab/2 the second step there.
  lesson: function (id, more, step) {
    var l = LESSONS[id - 1]; if (!l) return PAGES.missing();
    if (more === "quiz") return ["Quiz: " + l.title, [el("p", { class: "back" }, link("#/lesson/" + l.n, "Back to lesson " + l.n)), el("h1", { text: "Quiz: " + l.title }), quiz(QUIZ.filter(function (q) { return lessonOf(q) === l.n; }), "Lesson " + l.n, l.n)]];
    var atStep = more === "lab" && step !== undefined ? step - 1 : null; if (atStep !== null && !(allSteps(l.n) || [])[atStep]) return PAGES.missing();
    if (more === "lab") more = l.sections.map(function (s) { return s.kind; }).indexOf("lab") + 1;
    if (more !== undefined && !l.sections[more - 1]) return PAGES.missing();
    if (more) setTimeout(function () { var part = main.querySelector('[data-part="' + more + '"]'); if (!part || main.dataset.kept) return; showPart(part); part.classList.add("found"); }, 30);
    var terms = GLOSSARY.filter(function (g) { return g.lesson === l.n; }), before = LESSONS[l.n - 2], after = LESSONS[l.n];
    var readBox = el("input", { type: "checkbox", onchange: function () { if (readBox.checked) saved.read[l.n] = day(); else delete saved.read[l.n]; save(); menu(); } }); readBox.checked = !!saved.read[l.n];
    var talk = l.talk && el("aside", { class: "aside talk" }, el("b", { text: "In the talk" }), l.talk.at ? el("span", { class: "at" }, "at ", talkLink(l.talk.at)) : null, mark(el("p", { text: l.talk.text }), l.n), l.talk.link ? link(l.talk.link[1], l.talk.link[0]) : null);
    return ["Lesson " + l.n + ": " + l.title, [el("article", { class: "lesson" },
      el("p", { class: "over", text: "Lesson " + l.n + " · " + HUB.stages[l.stage].title + " · about " + l.minutes + " minutes" }, null, link("#/map/" + l.n, "See it on the mind map", "map-link")), el("h1", { text: l.title }), mark(el("p", { class: "lead", text: l.summary }), l.n),
      el("div", { class: "goal-box" }, el("b", { text: "After this you can" }), el("ul", null, l.goals.map(function (g) { return el("li", { text: g }); }))),
      l.sections.map(function (s, i) { return s.kind === "exercise" || s.kind === "lab" ? (s.kind === "lab" ? labSection(l, s, atStep) : exerciseBox(l)).also(function (n) { n.dataset.part = i + 1; }) : el("section", { class: "step " + s.kind, "data-part": i + 1 }, el("span", { class: "tag", text: KINDS[s.kind] }), el("h2", { text: s.h }), mark(el("div", { html: s.html }), l.n)); }),
      talk,
      el("section", null, el("h2", { text: "Check yourself" }), el("p", null, QUIZ.filter(function (q) { return lessonOf(q) === l.n; }).length + " short questions. Each answer is explained."), el("div", { class: "row" }, link("#/lesson/" + l.n + "/quiz", saved.best[l.n] !== undefined ? "Take the quiz again (best: " + percent(saved.best[l.n]) + ")" : "Take the quiz", "btn main"))),
      el("section", null, el("h2", { text: "Think it through" }), el("p", { text: "Write a line or two before you open the answer. Most of these have more than one good answer. Your notes stay in this browser." }), l.discuss.map(function (d, i) { return discuss(l, d, i); })),
      terms.length ? el("section", null, el("h2", { text: "New words in this lesson" }), el("dl", { class: "terms" }, terms.map(function (g) { return [el("dt", null, link("#/glossary/" + g.id, g.name)), el("dd", { text: g.text })]; }))) : null,
      el("section", null, el("h2", { text: "Sources and further reading" }), el("ul", { class: "sources" }, l.sources.map(function (s) { return el("li", null, link(s[1], s[0])); }))),
      el("label", { class: "read-it" }, readBox, " I have read this lesson"),
      el("nav", { class: "pager", "aria-label": "Lessons" }, before ? link("#/lesson/" + before.n, "← " + before.title, "btn") : el("span"), after ? link("#/lesson/" + after.n, after.title + " →", "btn main") : link("#/quiz", "Quiz yourself on everything →", "btn main")))]];
  },
  glossary: function (id) {
    var filter = el("input", { type: "search", placeholder: "Filter the words", "aria-label": "Filter the words", oninput: function () { paint(filter.value.trim().toLowerCase()); } }), list = el("dl", { class: "terms big" });
    function paint(f) {
      var hits = GLOSSARY.filter(function (g) { return !f || (g.name + " " + g.text + " " + g.forms.join(" ")).toLowerCase().indexOf(f) >= 0; });
      swap(list, hits.length ? hits.map(function (g) { var l = LESSONS[g.lesson - 1]; return el("div", { id: "w-" + g.id, class: g.id === id ? "here" : "" }, el("dt", { text: g.name }), el("dd", null, mark(el("span", { text: g.text }), 0, g.id), " ", link("#/lesson/" + l.n, "Lesson " + l.n))); }) : el("p", { text: "No word matches that." }));
    }
    paint("");
    if (id) setTimeout(function () { var n = document.getElementById("w-" + id); if (n) n.scrollIntoView({ block: "center" }); }, 0);
    return ["Glossary", [el("h1", { text: "Glossary" }), el("p", { class: "lead", text: GLOSSARY.length + " words in plain language. In the lessons, click any word with a dotted line to see its meaning on the spot." }), el("div", { class: "row" }, filter, link("#/cards", "Practice with cards", "btn")), list]];
  },
  quiz: function () {
    var due = missed(true).length, all = missed(false).length;
    return ["Quiz", [el("h1", { text: "Quiz" }), el("p", { class: "lead", text: "Questions to check yourself, and cards for the words. Every answer is explained." }),
      el("div", { class: "tiles" },
        el("a", { class: "tile", href: "#/mixed" }, el("span", { text: "Mixed quiz" }), el("b", { text: "10 to " + QUIZ.length + " questions" }), el("span", { text: "You choose how many" })),
        el("a", { class: "tile", href: "#/review" }, el("span", { text: "Missed questions" }), el("b", { text: due + " due" }), el("span", { text: all + " on the list" })),
        el("a", { class: "tile", href: "#/cards" }, el("span", { text: "Word cards" }), el("b", { text: GLOSSARY.length + " words" }), el("span", { text: plural(Object.keys(saved.cards).length, "word") + " known" }))),
      el("h2", { text: "Lesson by lesson" }), el("div", { class: "table-wrap" }, el("table", null, el("thead", null, el("tr", null, ["Lesson", "Quiz", "Exercise", "Challenges"].map(function (t) { return el("th", { text: t }); }))), el("tbody", null, LESSONS.map(function (l) {
        return el("tr", null, el("td", null, link("#/lesson/" + l.n, l.n + ". " + l.title)), el("td", null, link("#/lesson/" + l.n + "/quiz", saved.best[l.n] === undefined ? "Take it" : "Best " + percent(saved.best[l.n]))), el("td", null, l.exercise ? link("#/exercise/" + l.n, EXERCISES[l.exercise].title) : link("#/lesson/" + l.n + "/lab", "In the Lab")), el("td", { text: goalsDone(l) + " of " + goalsOf(l).length }));
      }))))]];
  },
  exercise: function (id) { var l = LESSONS[id - 1]; return l && l.exercise ? ["Exercise: " + EXERCISES[l.exercise].title, [el("p", { class: "back" }, link("#/lesson/" + l.n, "Read the lesson: " + l.title)), exerciseBox(l)]] : PAGES.missing(); },
  // The whole Lab with one of its networks. #/lab/xor/compare opens it with Compare settings.
  lab: function (slug, more) {
    var name = networkNamed(slug); if (!name || more !== undefined && more !== "compare") return PAGES.missing();
    if (saved.at.lab !== slug) { saved.at.lab = slug; save(); }
    var box = el("div", { class: "lab-box" }); box.place = { name: name, compare: more === "compare" };
    return ["Lab: " + networks[name].title, [el("h1", { class: "sr", text: "Lab: " + networks[name].title }), box], "full"];
  },
  mixed: function () {
    var known = QUIZ.filter(function (q) { return saved.read[lessonOf(q)]; }), from = known.length ? "read" : "all", many = 20, box = el("div"), counts = el("div");
    function pool() { return from === "read" ? known : QUIZ; }
    function paint() { var n = pool().length, sizes = [10, 20, 40, 80].filter(function (x) { return x < n; }); if (sizes.indexOf(many) < 0) many = sizes.length ? sizes[Math.min(1, sizes.length - 1)] : 0; swap(counts, choices("How many questions?", sizes.concat([[0, "All " + n]]), many, function (v) { many = v; })); }
    paint();
    swap(box, el("p", { class: "lead", text: "Questions from different lessons, in a new order each time." }), known.length ? choices("From which lessons?", [["read", "The ones I have read"], ["all", "All lessons"]], from, function (v) { from = v; paint(); }) : null, counts,
      button("Start the quiz", function () { var list = shuffled(pool(), Math.random); swap(box, quiz(many ? list.slice(0, many) : list, "Mixed quiz")); box.querySelector("h2").focus({ preventScroll: true }); main.scrollTop = 0; }, true));
    box.className = "setup";
    return ["Mixed quiz", [el("h1", { text: "Mixed quiz" }), box]];
  },
  review: function () {
    var due = missed(true), all = missed(false);
    return ["Review", [el("h1", { text: "Missed questions" }), due.length ? quiz(due, "Review") : [el("p", { class: "lead", text: all.length ? "Nothing is due today. " + plural(all.length, "question") + " will come back later." : "Nothing here yet. Questions you miss in a quiz land here." }), el("p", { text: "A missed question comes back the next day, then after 3 days, then after 7. Get it right each time and it leaves the list." }), all.length ? button("Practice them anyway", function () { swap(main.firstChild, el("h1", { text: "Missed questions" }), quiz(all, "Extra practice")); }, true) : link("#/mixed", "Take a mixed quiz", "btn main")]]];
  },
  cards: function () {
    var list, at = 0, box = el("div", { class: "flash" });
    function deal() { list = shuffled(GLOSSARY.filter(function (g) { return !saved.cards[g.id]; }), Math.random); at = 0; show(); }
    function show() {
      if (at >= list.length) { swap(box, el("p", { class: "lead", text: "You have marked every word as known." }), button("Start over with all words", function () { saved.cards = {}; save(); deal(); }, true)); if (list.length && GLOSSARY.some(function (g) { return !saved.cards[g.id]; })) deal(); return; }
      var g = list[at], back = el("div", { "aria-live": "polite" }), show1 = button("Show the meaning", function () {
        show1.remove(); add(back, el("p", { class: "lead", text: g.text })); add(back, link("#/lesson/" + g.lesson, "Lesson " + g.lesson + ": " + LESSONS[g.lesson - 1].title));
        var knew = button("I knew it", function () { saved.cards[g.id] = day(); save(); at++; show(); }, true); add(back, el("div", { class: "row" }, knew, button("Not yet", function () { at++; show(); }))); knew.focus();
      }, true);
      swap(box, el("p", { class: "note", text: Object.keys(saved.cards).length + " of " + GLOSSARY.length + " known" }), el("h2", { text: g.name }), back, show1); show1.focus({ preventScroll: true });
    }
    setTimeout(deal, 0);
    return ["Word cards", [el("h1", { text: "Word cards" }), el("p", { class: "lead", text: "Say the meaning out loud in your own words, then turn the card." }), box]];
  },
  talk: function () {
    return ["Follow the talk", [el("h1", { text: "Follow the talk" }), el("p", { class: "lead" }, "Lessons 6 to 14 follow ", link(HUB.talk, "Andrej Karpathy's part of Tesla AI Day"), " from August 2021. The clip runs for about 26 minutes. This page tells you what is coming up and which lesson explains it."),
      el("p", { text: "A good way to use it: watch it once now and don't worry about what you miss. Then do the lessons, and watch it again." }),
      el("div", { class: "table-wrap" }, el("table", null, el("thead", null, el("tr", null, ["Time", "What happens", "Lesson"].map(function (t) { return el("th", { text: t }); }))), el("tbody", null, TALK.map(function (t) { return el("tr", null, el("td", null, talkLink(t[0])), mark(el("td", null, el("b", { text: t[1] }), el("br"), t[2]), 9), el("td", null, t[3] ? link("#/lesson/" + t[3], t[3] + ". " + LESSONS[t[3] - 1].title) : "–")); })))),
      el("h2", { text: "Easy to mishear" }), el("ul", null, [["\"Resonance\"", "ResNets. Some transcripts get it wrong."], ["\"Experiences and intrinsics\"", "extrinsics and intrinsics: where the camera sits, and how its lens works."], ["\"Feature cue\"", "feature queue."], ["\"Self-attention\"", "he does say this, but in this spot most textbooks would call it cross-attention. See lesson 10."], ["\"Occupancy tracker\"", "old hand-written code. It is not the occupancy network that Tesla showed a year later."]].map(function (r) { return mark(el("li", null, el("b", { text: r[0] + ": " }), r[1]), 9); })),
      el("h2", { text: "About the facts" }), el("p", { text: "The times come from the video's automatic captions and can be a second or two off. What the lessons say about the talk was compared with a published transcript and an independent write-up. The talk gives almost no measured results, so words like \"much better\" are the speaker's own judgment." }),
      el("p", { text: "This course is independent. It is not connected to Tesla or to Andrej Karpathy, and it uses no slides or footage from the talk. All drawings and exercises are its own." }),
      el("ul", { class: "sources" }, [SRC.talk, SRC.transcript, SRC.transcript2, SRC.chen].map(function (s) { return el("li", null, link(s[1], s[0])); }))]];
  },
  about: function () {
    var note = el("p", { class: "note", "aria-live": "polite", text: canSave ? "" : "This browser does not allow saving, so progress is lost when you close the page." }), sure = false;
    var wipe = button("Reset my progress", function () { if (!sure) { sure = true; wipe.textContent = "Press again to delete everything"; return; } try { localStorage.removeItem(STORE); } catch (e) { /* nothing to remove */ } var look = saved; saved = nothingSaved(); saved.theme = look.theme; saved.map = look.map; saved.side = look.side; sure = false; wipe.textContent = "Reset my progress"; note.textContent = "Everything is reset."; menu(); });
    return ["About", [el("h1", { text: "About" }), el("p", { class: "lead", text: HUB.name + " is a free course on neural networks for people who are new to them." }), el("p", { text: "Your progress, quiz results and notes stay in this browser. Nothing is sent anywhere, and there are no accounts, ads or tracking." }), el("p", { text: "Red means above zero and blue means below zero in all drawings. In puzzles with two groups of dots, red is yes and blue is no." }), el("p", { text: "This course explains ideas. It does not say how safe any car or product is." }), 
      el("h2", { text: "The Lab" }), el("p", { text: "The networks in the Lab are real. They are small, and they train inside your browser. The server readings, support reports and sentences in it are made up. The handwritten digits are real." }),
      el("p", null, "The Lab is the browser version of ", link(HUB.desktop, "PSNeuron"), ", a free desktop app for Windows."),
      el("h2", { text: "Credits" }), el("ul", { class: "sources" },
        el("li", null, "Handwritten digits: ", link("https://doi.org/10.24432/C50P49", "Optical Recognition of Handwritten Digits"), " by E. Alpaydin and C. Kaynak, UCI Machine Learning Repository, ", link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0"), "."),
        el("li", null, "The engine is written in C# and runs on ", link("https://github.com/dotnet/runtime", ".NET"), ", which is free software under the MIT license."),
        el("li", null, "What the lessons are based on is listed at the end of each lesson, and on ", link("#/talk", "Follow the talk"), ".")),
      el("h2", { text: "Your data" }), el("div", { class: "row" }, wipe), note]];
  },
  map: function (kind, more) { return MapView.page(kind, more) || PAGES.missing(); },
  missing: function () { return ["Not found", [el("h1", { text: "This page does not exist" }), link("#/home", "Go to Home", "btn main")]]; }
};
function discuss(l, d, i) {
  var key = l.n + "." + i, area = el("textarea", { rows: 3, "aria-label": "Your answer", placeholder: "Your answer" }); area.value = saved.notes[key] || "";
  area.addEventListener("input", function () { if (area.value.trim()) saved.notes[key] = area.value; else delete saved.notes[key]; save(); });
  return el("div", { class: "discuss" }, el("p", null, el("b", { text: d[0] })), area, el("details", null, el("summary", { text: "One good answer" }), mark(el("p", { text: d[1] }), l.n)));
}
function network() {
  var ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), cols = [3, 5, 4, 2], at = cols.map(function (n, i) { return Array.apply(null, Array(n)).map(function (x, k) { return [30 + i * 75, 100 + (k - (n - 1) / 2) * 38]; }); }), r = makeRandom(5);
  svg.setAttribute("viewBox", "0 0 285 200"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("class", "hero-net");
  function put(tag, a) { var n = document.createElementNS(ns, tag); for (var k in a) n.setAttribute(k, a[k]); svg.appendChild(n); }
  for (var i = 0; i < 3; i++) at[i].forEach(function (p) { at[i + 1].forEach(function (q) { var w = r() * 2 - 1; put("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: w > 0 ? "#e02828" : "#2f7cf6", "stroke-width": 0.5 + 2.2 * Math.abs(w), opacity: 0.55 }); }); });
  at.forEach(function (c) { c.forEach(function (p) { put("circle", { cx: p[0], cy: p[1], r: 11, class: "hero-dot" }); }); });
  return svg;
}

// ---- search -----------------------------------------------------------------
var searchBox = el("input", { type: "search", placeholder: "Search", "aria-label": "Search lessons and words", autocomplete: "off" }), results = el("div", { class: "results", hidden: true });
var index = null;
function buildIndex() {
  index = [];
  LESSONS.forEach(function (l) { var plain = document.createElement("div"); plain.innerHTML = l.sections.map(function (s) { return (s.h || "") + " " + (s.html || s.text || ""); }).join(" "); index.push({ href: "#/lesson/" + l.n, kind: "Lesson " + l.n, name: l.title, text: (l.summary + " " + plain.textContent).toLowerCase() }); if (l.exercise) index.push({ href: "#/exercise/" + l.n, kind: "Exercise", name: EXERCISES[l.exercise].title, text: EXERCISES[l.exercise].intro.toLowerCase() }); (allSteps(l.n) || []).forEach(function (s, i) { index.push({ href: "#/lesson/" + l.n + "/lab/" + (i + 1), kind: "Lab, lesson " + l.n, name: s.title, text: typeof s.text === "string" ? s.text.toLowerCase() : "" }); }); });
  Object.keys(networks).forEach(function (k) { index.push({ href: "#/lab/" + networks[k].slug, kind: "Lab", name: networks[k].tab, text: (networks[k].title + " " + networks[k].intro).toLowerCase() }); });
  GLOSSARY.forEach(function (g) { index.push({ href: "#/glossary/" + g.id, kind: "Word", name: g.name, text: (g.forms.join(" ") + " " + g.text).toLowerCase() }); });
  [["#/learn", "Learn", "lessons path course stages"], ["#/lab", "Lab", "train networks explore psneuron"], ["#/map", "Mind map", "overview keywords ideas"], ["#/mixed", "Mixed quiz", "questions test"], ["#/glossary", "Glossary", "words terms"], ["#/about", "About", "reset progress data credits psneuron"], ["#/talk", "Follow the talk", "karpathy tesla video times"], ["#/quiz", "Quiz", "questions practice exercises challenges"], ["#/cards", "Word cards", "flashcards"], ["#/review", "Missed questions", "review"]].forEach(function (p) { index.push({ href: p[0], kind: "Page", name: p[1], text: p[2] }); });
}
function hideSearch() { results.hidden = true; }
searchBox.addEventListener("input", function () {
  if (!index) buildIndex();
  var q = searchBox.value.trim().toLowerCase(); if (!q) return hideSearch();
  var hits = index.map(function (x) { var n = x.name.toLowerCase(); return [x, n === q ? 4 : n.indexOf(q) === 0 ? 3 : n.indexOf(q) > 0 ? 2 : x.text.indexOf(q) >= 0 ? 1 : 0]; }).filter(function (h) { return h[1]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 9);
  swap(results, hits.length ? hits.map(function (h) { return el("a", { href: h[0].href, onclick: function () { searchBox.value = ""; hideSearch(); } }, el("span", { class: "num", text: h[0].kind }), h[0].name); }) : el("p", { text: "Nothing found." })); results.hidden = false;
});
searchBox.addEventListener("keydown", function (e) { var first = results.querySelector("a"); if (first && !results.hidden && (e.key === "Enter" || e.key === "ArrowDown")) { e.preventDefault(); if (e.key === "Enter") first.click(); else first.focus(); } });
results.addEventListener("keydown", function (e) { var a = document.activeElement, n = e.key === "ArrowDown" ? a.nextElementSibling : e.key === "ArrowUp" ? a.previousElementSibling || searchBox : null; if (n) { e.preventDefault(); n.focus(); } });
document.addEventListener("click", function (e) { if (!e.target.closest(".search")) hideSearch(); });

// ---- the frame --------------------------------------------------------------
var side = el("nav", { class: "side-nav", "aria-label": "Pages" });
// The groups of the menu fold. A group opens by itself while a page inside it is on screen. One that the reader opens
// stays open, and one that they fold stays folded until they go to another page.
var folds = {};
function menu() {
  var here = location.hash || "#/home", keep = side.scrollTop, focus = document.activeElement && side.contains(document.activeElement) ? document.activeElement.dataset.key : null;
  var part = here.replace(/^#\//, "").split("/"), due = missed(true).length, tick = function () { return el("span", { class: "tick on" }, el("span", { class: "sr", text: "read" })); };
  var lesson = part[0] === "lesson" || part[0] === "exercise" ? LESSONS[part[1] - 1] : null;
  function isOn(href) { return href !== "#/lab" && (here === href || here.indexOf(href + "/") === 0) || part[0] === "exercise" && href === "#/lesson/" + part[1]; }
  function item(href, extra, text, cls, onclick) { return el("a", { href: href, class: "side-item " + (cls || ""), "data-key": href, "aria-current": isOn(href) ? "page" : null, onclick: onclick }, el("span", { text: text }), extra); }
  function open(id, holds) { return folds[id] === true || (holds && folds[id] !== here); }
  function flip(id, holds) { if (open(id, holds)) folds[id] = here; else folds[id] = true; menu(); }
  function chevron(id, holds, label) { var on = open(id, holds); return el("button", { type: "button", class: "side-fold", "data-key": id, "aria-expanded": String(on), "aria-label": label, title: (on ? "Fold " : "Unfold ") + label.toLowerCase(), onclick: function () { flip(id, holds); } }, el("i", { class: "chev", "aria-hidden": "true" })); }
  // The name of a group opens its page. On that page it folds and unfolds the list.
  function head(id, href, text, label, holds, extra) {
    return el("div", { class: "side-head" + (holds && !open(id, holds) ? " has-here" : "") }, chevron(id, holds, label), item(href, extra, text, "", function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; if (here === href || inLab && href === "#/lab") { e.preventDefault(); e.stopPropagation(); flip(id, holds); } else folds[id] = true; }));
  }
  function group(id, num, text, holds, items) {
    var on = open(id, holds);
    return [el("button", { type: "button", class: "side-stage" + (holds ? " has-here" : ""), "data-key": id, "aria-expanded": String(on), onclick: function () { flip(id, holds); } }, el("i", { class: "chev", "aria-hidden": "true" }), num ? el("span", { class: "side-num", "aria-hidden": "true", text: num }) : null, el("span", { text: text })), on ? el("div", { class: "side-items" }, items()) : null];
  }
  var inLearn = part[0] === "learn" || !!lesson, inLab = part[0] === "lab", inQuiz = ["quiz", "mixed", "review", "cards"].indexOf(part[0]) >= 0;
  swap(side, item("#/home", null, "Home", "plain"),
    head("learn", "#/learn", "Learn", "Lessons", inLearn),
    open("learn", inLearn) ? el("div", { class: "side-group" }, HUB.stages.map(function (s, i) { return group("stage" + i, String(i + 1), s.title, !!lesson && lesson.stage === i, function () { return LESSONS.filter(function (l) { return l.stage === i; }).map(function (l) { return item("#/lesson/" + l.n, saved.read[l.n] ? tick() : null, l.n + ". " + l.title, "sub"); }); }); })) : null,
    head("lab", "#/lab", "Lab", "Networks", inLab),
    open("lab", inLab) ? el("div", { class: "side-group" }, Object.keys(networks).map(function (k) { return item("#/lab/" + networks[k].slug, null, networks[k].tab, "sub"); })) : null,
    head("quiz", "#/quiz", "Quiz", "Quiz pages", inQuiz, due && !open("quiz", inQuiz) ? el("span", { class: "badge", title: "Questions to review", text: String(due) }) : null),
    open("quiz", inQuiz) ? el("div", { class: "side-group" }, item("#/mixed", null, "Mixed quiz", "sub"), item("#/review", due ? el("span", { class: "badge", text: String(due) }) : null, "Missed questions", "sub"), item("#/cards", null, "Word cards", "sub")) : null,
    item("#/glossary", null, "Glossary", "plain"), item("#/map", null, "Mind map", "plain"), item("#/talk", null, "Follow the talk", "plain"), item("#/about", null, "About", "plain"));
  side.scrollTop = keep;
  if (focus) { var f = Array.prototype.filter.call(side.querySelectorAll("[data-key]"), function (n) { return n.dataset.key === focus; })[0]; if (f) f.focus({ preventScroll: true }); }
}
function theme() { return saved.theme || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"); }
function paintTheme() { document.documentElement.dataset.theme = theme(); swap(themeButton, theme() === "dark" ? "Light" : "Dark", el("span", { class: "wide-only", text: " theme" })); paintLab(theme()); repaint(); }
function repaint() { Array.prototype.forEach.call(document.querySelectorAll("canvas.drawing"), function (c) { if (c.paint) c.paint(); }); }
var themeButton = button("", function () { saved.theme = theme() === "dark" ? "light" : "dark"; save(); paintTheme(); });
// Every step of a visit has a number in the browser's history. With it, Back and Forward return to the spot the reader left:
// how far the page was scrolled, which answers were open, and the quiz they were in the middle of.
var trail = { places: {}, last: 0 }, step = -1, quizzes = {};
try { trail = JSON.parse(sessionStorage.getItem(STORE + "-trail")) || trail; } catch (e) { /* storage is off */ }
function keepPlace() {
  if (step < 0) return;
  var box = main.querySelector(".lab-box");
  trail.places[step] = { y: main.scrollTop, lab: box && box.place.lesson ? box.offsetHeight : 0, open: Array.prototype.map.call(main.querySelectorAll("details"), function (d) { return d.open ? 1 : 0; }) };
  try { sessionStorage.setItem(STORE + "-trail", JSON.stringify(trail)); } catch (e) { /* storage is off */ }
}
function route() {
  closeCard(); hideSearch(); closeDrawer();
  keepPlace();
  closers.forEach(function (f) { f(); }); closers = []; unmountLab();
  // The Lab opens with the network that was used last.
  if (/^#\/lab\/?$/.test(location.hash)) try { history.replaceState(history.state, "", "#/lab/" + (networkNamed(saved.at.lab) ? saved.at.lab : "one-neuron")); } catch (e) { /* handled as a missing page */ }
  var here = location.hash || "#/home", state = history.state, known = state && typeof state.step === "number";
  if (known) step = state.step;
  else {
    step = step < 0 ? 0 : step + 1; trail.last = step;
    for (var k in trail.places) if (+k >= step) delete trail.places[k];
    for (var q in quizzes) if (+q >= step) delete quizzes[q];
    try { history.replaceState({ step: step }, ""); } catch (e) { /* Back then starts at the top */ }
  }
  var place = known && trail.places[step], p = here.replace(/^#\//, "").split("/"), name = Object.prototype.hasOwnProperty.call(PAGES, p[0]) ? p[0] : "missing";
  if (place) main.dataset.kept = "1"; else delete main.dataset.kept;
  var isQuiz = name === "mixed" || name === "review" || p[2] === "quiz", page = known && isQuiz && quizzes[step] || PAGES[name](p[1], p[2], p[3]);
  if (isQuiz) { if (!page.node) page.node = el("div", { class: "page" }, page[1]); quizzes[step] = page; }
  for (var f in folds) if (folds[f] !== true && folds[f] !== here) delete folds[f];
  document.title = p[0] === "home" ? HUB.name : page[0] + " · " + HUB.name; crumbs.textContent = page[0];
  swap(main, page.node || el("div", { class: "page " + (page[2] || "") }, page[1])); menu();
  var box = main.querySelector(".lab-box");
  if (box) {
    if (place) { box.place.step = null; if (place.lab) box.style.minHeight = place.lab + "px"; }
    mountLab(box, box.place);
  }
  main.scrollTop = 0;
  if (place) {
    Array.prototype.forEach.call(main.querySelectorAll("details"), function (d, i) { d.open = !!place.open[i]; });
    main.scrollTop = place.y;
    var at = step; setTimeout(function () { setTimeout(function () { if (step === at) main.scrollTop = place.y; }, 0); }, 0);     // once more when the exercise has its full height
  }
  backButton.disabled = step <= 0; forwardButton.disabled = step >= trail.last; showTopButton();
  main.focus({ preventScroll: true });
  var on = side.querySelector("[aria-current]"); if (on) on.scrollIntoView({ block: "nearest" });
}
window.addEventListener("hashchange", route);
window.addEventListener("pagehide", keepPlace);
document.addEventListener("click", function (e) { if (clicked(e).closest("a")) keepPlace(); }, true);
function travel(href) { if (href !== location.hash) location.hash = href; }   // go to a page from code
var backButton = el("button", { type: "button", class: "btn step-button", "aria-label": "Back to where you were", title: "Back to where you were", onclick: function () { history.back(); } }, el("span", { "aria-hidden": "true", text: "←" }), el("span", { class: "wide-only", text: " Back" }));
var forwardButton = el("button", { type: "button", class: "btn step-button", "aria-label": "Forward", title: "Forward", onclick: function () { history.forward(); } }, el("span", { class: "wide-only", text: "Forward " }), el("span", { "aria-hidden": "true", text: "→" }));
var topButton = button("↑ Top", function () { main.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); main.focus({ preventScroll: true }); });
topButton.classList.add("to-top"); topButton.setAttribute("aria-label", "Back to the top of the page");
// It stays away from the Lab, which has its own buttons in that corner.
function showTopButton() {
  var box = main.querySelector(".lab-box"), r = box && box.getBoundingClientRect(), bottom = main.getBoundingClientRect().bottom;
  topButton.hidden = main.scrollTop < 700 || !!r && r.top < bottom - 12 && r.bottom > bottom - 70;
}
// On a wide window the menu is a column that can be hidden, and stays that way. On a narrow one it slides over the page.
var isDrawer = window.matchMedia("(max-width:860px)");
// The menu carries the button that hides it. The one that brings it back takes the same corner of the window.
var hideButton = button("« Hide menu", function () { showMenu(false); }), menuButton = button("", function () { showMenu(true); });
hideButton.classList.add("hide-menu"); menuButton.classList.add("menu-button");
function showMenu(on) {
  if (isDrawer.matches) document.body.classList.toggle("menu", on);
  else { saved.side = on ? "" : "folded"; save(); }
  paintMenu(); (on ? hideButton : menuButton).focus({ preventScroll: true });
}
function paintMenu() {
  document.body.classList.toggle("folded", !!saved.side);
  menuButton.hidden = !isDrawer.matches && !saved.side;
  menuButton.textContent = isDrawer.matches ? "Menu" : "» Show menu";
  menuButton.setAttribute("aria-expanded", String(isDrawer.matches && document.body.classList.contains("menu")));
}
function closeDrawer() { document.body.classList.remove("menu"); paintMenu(); }
isDrawer.addEventListener("change", closeDrawer);
window.addEventListener("resize", function () { closeCard(); repaint(); });

main = el("main", { class: "view", tabindex: "-1" }); crumbs = el("span", { class: "crumbs" });
swap(app, el("a", { class: "skip", href: "#", onclick: function (e) { e.preventDefault(); main.focus(); }, text: "Skip to the page" }), el("div", { class: "shade", onclick: closeDrawer }),
  el("aside", { class: "side" }, hideButton, el("a", { class: "brand", href: "#/home" }, el("img", { src: "assets/icon.svg", alt: "", width: 34, height: 34 }), el("span", null, el("b", { text: HUB.name }), el("small", { text: HUB.tagline }))), side),
  el("div", { class: "content" }, el("header", { class: "top" }, menuButton, backButton, forwardButton, crumbs, el("div", { class: "search" }, searchBox, results), themeButton), main, topButton));
main.addEventListener("scroll", showTopButton);
paintTheme(); route();
