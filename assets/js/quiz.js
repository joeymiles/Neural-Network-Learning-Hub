// The quiz pages: choosing a quiz, answering it, the results, the missed questions and the quiz history.
var LEVELS = { easy: "Easy", medium: "Medium", hard: "Hard" }, FORMATS = { choice: "Multiple choice", order: "Put in order" };
var byId = {};
QUIZ.forEach(function (q) {
  var id = q.id.split("-"), mark = QUIZ_MARKS[id[0] - 1].split(" ")[id[1] - 1];
  q.level = { e: "easy", m: "medium", h: "hard" }[mark.charAt(0)]; q.part = +mark.slice(1);
  q.format = q.order ? "order" : "choice"; byId[q.id] = q;
});
function lessonOf(q) { return +q.id.split("-")[0]; }
function stepsOf(q) { return (q.order || q.a).map(function (x, i) { return i; }); }

// ---- the missed questions ---------------------------------------------------
// They come back after 1, 3 and 7 days. Three right answers on due days and a question leaves the list.
// Returns what the answer did to the list.
function remember(q, right) {
  var c = saved.deck[q.id];
  if (!right) { saved.deck[q.id] = { box: 1, due: day(1), misses: (c ? c.misses || 1 : 0) + 1 }; return c ? "Back to box 1, due tomorrow" : "On the missed list, due tomorrow"; }
  if (!c) return "";
  if (c.due > day()) return "Practiced early, stays in box " + c.box;
  if (c.box === 3) { delete saved.deck[q.id]; saved.mastered = (saved.mastered || 0) + 1; return "Mastered, off the missed list"; }
  c.box++; c.due = day(c.box === 2 ? 3 : 7);
  return "Moved to box " + c.box + ", next review in " + (c.box === 2 ? 3 : 7) + " days";
}
function missed(dueOnly) { return QUIZ.filter(function (q) { var c = saved.deck[q.id]; return c && (!dueOnly || c.due <= day()); }); }
function dateText(d) { return new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }); }
function nextDue() { return missed(false).map(function (q) { return saved.deck[q.id].due; }).filter(function (d) { return d > day(); }).sort()[0]; }

// ---- choosing a quiz --------------------------------------------------------
// The kind of quiz is in the address: #/quiz, #/quiz/lesson/<n> and #/quiz/missed. The filters start over on every new visit to the page.
var setup = { level: "all", format: "all", from: "all", scope: "due", lesson: 1, length: { mixed: "20", lesson: "all", missed: "all" } };
// Which entry of the menu the quiz on screen belongs to.
function quizKind(part) {
  if (part[0] !== "quiz") return "";
  if (part[1] === "run") return trail.runs[step] ? trail.runs[step].mode : "";
  return part[1] || "mixed";
}
function setupAddress(mode) { return mode === "mixed" ? "#/quiz" : mode === "missed" ? "#/quiz/missed" : "#/quiz/lesson/" + setup.lesson; }
// On the setup page the menu and the page change the kind of quiz in place, without a new step for Back.
var repaintSetup = null;
function switchSetup(mode) { try { history.replaceState(history.state, "", setupAddress(mode)); } catch (e) { travel(setupAddress(mode)); return; } repaintSetup(); menu(); }
function onSetup() { return !!repaintSetup && /^#\/quiz(\/lesson\/\d+|\/missed)?$/.test(location.hash); }

function quizSetup(kind, n) {
  if (kind === "lesson") { if (!LESSONS[n - 1]) return PAGES.missing(); setup.lesson = +n; }
  if (!main.dataset.kept) setup.level = setup.format = "all", setup.scope = "due";          // a new visit starts without filters
  var box = el("div", { class: "sections" });
  function paint() {
    var part = location.hash.replace(/^#\//, "").split("/"), mode = part[1] || "mixed"; if (part[0] !== "quiz") mode = kind || "mixed";
    var fields = box.querySelectorAll("button, select"), had = Array.prototype.indexOf.call(fields, document.activeElement);
    var deck = missed(false), due = missed(true), read = QUIZ.filter(function (q) { return saved.read[lessonOf(q)]; });
    if (!read.length) setup.from = "all";
    var base = (mode === "missed" ? (setup.scope === "due" ? due : deck) : mode === "lesson" ? QUIZ.filter(function (q) { return lessonOf(q) === setup.lesson; }) : setup.from === "read" ? read : QUIZ)
      .filter(function (q) { return setup.format === "all" || q.format === setup.format; });
    var pool = base.filter(function (q) { return setup.level === "all" || q.level === setup.level; });
    var length = setup.length[mode], count = length === "all" ? pool.length : Math.min(+length, pool.length);
    var noneDue = mode === "missed" && setup.scope === "due" && deck.length > 0 && !due.length;
    function pick(name) { return function (v) { setup[name] = v; paint(); }; }
    function start() {
      var label = mode === "lesson" ? "Lesson " + setup.lesson + " · " + LESSONS[setup.lesson - 1].title : mode === "missed" ? (setup.scope === "due" ? "Missed questions · due" : "Missed questions · practice all") : setup.from === "read" ? "Mixed quiz · lessons I have read" : "Mixed quiz";
      var extra = [setup.level !== "all" ? LEVELS[setup.level].toLowerCase() : "", setup.format !== "all" ? FORMATS[setup.format].toLowerCase() : ""].filter(Boolean).join(", ");
      startQuiz({ label: label + (extra ? " (" + extra + ")" : ""), mode: mode, lesson: mode === "lesson" ? setup.lesson : 0, practice: mode === "missed" && setup.scope === "all", ids: shuffled(pool, Math.random).slice(0, count).map(function (q) { return q.id; }) });
    }
    swap(box,
      section("Mode", choices("Kind of quiz", [["lesson", "By lesson"], ["mixed", "Mixed"], ["missed", "Missed only (" + due.length + " due)"]], mode, switchSetup).also(bare),
        mode === "lesson" ? picker("Lesson", LESSONS.map(function (l) { return [l.n, l.n + ". " + l.title + " (" + QUIZ.filter(function (q) { return lessonOf(q) === l.n; }).length + ")"]; }), setup.lesson, function (v) { setup.lesson = +v; switchSetup("lesson"); }) : null,
        mode === "lesson" && saved.best[setup.lesson] !== undefined ? el("p", { class: "note", text: "Your best result on the whole lesson: " + percent(saved.best[setup.lesson]) }) : null,
        mode === "mixed" && read.length ? choices("From which lessons", [["all", "All lessons"], ["read", "Lessons I have read"]], setup.from, pick("from")).also(bare) : null,
        mode === "missed" && !deck.length ? emptyList() : null,
        mode === "missed" && deck.length ? [choices("Which missed questions", [["due", "Due now"], ["all", "Practice all of them (" + deck.length + ")"]], setup.scope, pick("scope")).also(bare),
          el("p", { text: setup.scope === "due" ? "A right answer moves a due question up a box. After three right answers, 1, 3 and 7 days apart, it leaves the list." : "Extra practice. Answering early does not move a question up a box, but a wrong answer still sends it back to box 1." })] : null),
      section("Filters", choices("Level", [["all", "All levels"]].concat(Object.keys(LEVELS).map(function (k) { return [k, LEVELS[k] + " (" + base.filter(function (q) { return q.level === k; }).length + ")"]; })), setup.level, pick("level")).also(bare),
        el("div", { class: "row" }, picker("Question format", [["all", "All formats"]].concat(Object.keys(FORMATS).map(function (k) { return [k, FORMATS[k]]; })), setup.format, pick("format")),
          picker("Length", [["5", "5 questions"], ["10", "10 questions"], ["20", "20 questions"], ["40", "40 questions"], ["80", "80 questions"], ["all", "All matching"]], length, function (v) { setup.length[mode] = v; paint(); }))),
      el("section", null, el("div", { class: "row" }, button(count ? "Start " + plural(count, "question") : noneDue ? "Nothing due today" : "No questions match", start, true).also(function (b) { b.disabled = !count; }),
        el("span", { class: "note", text: noneDue ? "The next one is due " + dateText(nextDue()) : commas(pool.length) + (pool.length === 1 ? " matches" : " match") + " these filters" }))));
    if (had >= 0) { var again = box.querySelectorAll("button, select")[had]; if (again) again.focus({ preventScroll: true }); }
  }
  repaintSetup = paint; paint();
  return ["Quiz", [el("h1", { text: "Quiz" }), el("p", { class: "summary", text: "Pick what to practice. Every answer comes with an explanation and a link to the part of the lesson it is about." }), box], "column"];
}
function bare(box) { box.classList.add("bare"); }
function emptyList() { return el("div", { class: "callout good" }, el("b", { text: "The list is empty" }), "Questions you answer wrong in any quiz show up here."); }

// ---- answering --------------------------------------------------------------
// A quiz in progress is plain data. It is kept with its step of the visit, so Back, Forward and a reload return to it.
// given: the picked option (0 is the right one) or the order of the steps. again: extra tries, which don't count.
var nextRun = null;
function startQuiz(run) {
  run.at = 0; run.given = []; run.checked = []; run.shown = []; run.again = []; run.result = null;
  nextRun = run; keepPlace();
  if (location.hash !== "#/quiz/run") return travel("#/quiz/run");
  history.pushState(null, "", "#/quiz/run"); route();
}
function newOrder(q) { var s = stepsOf(q), o = shuffled(s, Math.random); return q.order && o.join() === s.join() ? o.reverse() : o; }
function isRight(q, given) { return q.order ? !!given && given.every(function (v, i) { return v === i; }) : given === 0; }
function answerText(q, given) { return q.order ? given.map(function (i) { return q.order[i]; }).join(" → ") : q.a[given]; }
function sectionLink(q, text) { return el("button", { type: "button", class: "linkish", onclick: function () { peek(q); }, text: text }); }

function quizRun() {
  if (nextRun) { trail.runs[step] = nextRun; nextRun = null; }
  var run = trail.runs[step];
  if (!run) { try { history.replaceState(history.state, "", "#/quiz"); } catch (e) { /* the address stays */ } return quizSetup("mixed"); }
  var page = el("div", { class: "quiz" }); page.run = run;
  if (run.result) paintResults(page, run); else paintQuestion(page, run);
  return [run.result ? "Quiz results" : "Quiz in progress", page, "column"];
}
function paintQuestion(page, run, focus) {
  var i = run.at, q = byId[run.ids[i]], l = LESSONS[lessonOf(q) - 1], again = run.again[i], total = run.ids.length;
  if (!run.shown[i]) run.shown[i] = newOrder(q);
  if (q.order && !run.given[i]) run.given[i] = run.shown[i].slice();
  var try_ = again || { given: run.given[i], checked: run.checked[i], shown: run.shown[i] }, checked = !!try_.checked, body;
  var done = run.checked.filter(Boolean).length, right = run.ids.filter(function (id, k) { return run.checked[k] && isRight(byId[id], run.given[k]); }).length;
  function give(v) { if (again) again.given = v; else run.given[i] = v; try_.given = v; }
  function move(to) { run.at = to; paintQuestion(page, run, "h2"); }
  var check = button(again ? "Check this try" : "Check answer", function () { if (again) again.checked = true; else run.checked[i] = true; paintQuestion(page, run, ".go"); }, true);
  if (q.order) {
    var list = el("ol", { class: "sorter" });
    var names = function () { return try_.given.map(function (k) { return q.order[k]; }); };
    var paint = function (focusAt) { sorter(list, names(), function (a, b) { var o = try_.given.slice(), t = o[a]; o[a] = o[b]; o[b] = t; give(o); paint(b); }, focusAt, checked); };
    paint();
    if (checked) Array.prototype.forEach.call(list.children, function (li, k) { Array.prototype.forEach.call(li.querySelectorAll("button"), function (b) { b.remove(); }); var ok = try_.given[k] === k; li.classList.add(ok ? "ok" : "no"); if (!ok) li.appendChild(el("span", { class: "fix", text: "Should be: " + q.order[k] })); });
    body = [checked ? null : el("p", { class: "note", text: "Use Up and Down to put these in order." }), list];
  } else {
    body = el("div", { class: "options" }, try_.shown.map(function (k) {
      var mine = try_.given === k;
      return el("button", { type: "button", class: "option" + (checked && k === 0 ? " ok" : checked && mine ? " no" : ""), "aria-pressed": String(mine), disabled: checked, onclick: function (e) {
        give(k); Array.prototype.forEach.call(body.children, function (b) { b.setAttribute("aria-pressed", String(b === e.currentTarget)); }); check.disabled = false;
      } }, el("span", { text: q.a[k] }), checked && k === 0 ? el("small", { text: mine ? "Your answer · right" : "The right answer" }) : checked && mine ? el("small", { text: "Your answer" }) : null);
    }));
  }
  check.disabled = try_.given === undefined || try_.given === null;
  var ok = checked && isRight(q, try_.given);
  var next = i + 1 < total ? button("Next question →", function () { move(i + 1); }, true) : button("See results", function () { finishQuiz(page, run); }, true);
  if (i + 1 === total && done < total) next.disabled = true;
  next.classList.add("go");
  swap(page, el("h1", { text: run.label }), run.practice ? el("p", { class: "summary", text: "Extra practice. Right answers do not move a question up a box before it is due." }) : null,
    el("div", { class: "quiz-top" }, el("div", { class: "meter" }, el("span", { style: "width:" + 100 * done / total + "%" })), el("span", { class: "note", text: "Question " + (i + 1) + " of " + total + " · " + right + " right so far" }), button("Leave quiz", function () { leaveQuiz(page, run); })),
    el("div", { class: "qcard" + (again ? " again" : "") },
      again ? el("p", { class: "again-note", text: "Extra try. Only your first answer counts, and that one was " + (isRight(q, run.given[i]) ? "right." : "not right.") }) : null,
      el("p", { class: "qmeta" }, FORMATS[q.format] + " · Lesson " + l.n + " · " + l.title + " · ", el("b", { class: "level " + q.level, text: LEVELS[q.level] })),
      el("h2", { text: q.q, tabindex: "-1" }), body,
      checked ? el("div", { class: "feedback " + (ok ? "ok" : "no"), role: "status" }, el("b", { text: ok ? "Right" : "Not quite" }), ok ? null : el("p", null, el("b", { text: q.order ? "The right order: " : "Answer: " }), answerText(q, q.order ? stepsOf(q) : 0)), mark(el("p", { text: q.why }), l.n),
        el("div", { class: "row" }, ok ? null : button("Try again", function () { run.again[i] = { n: (again ? again.n : 0) + 1, given: null, checked: false, shown: newOrder(q) }; if (q.order) run.again[i].given = run.again[i].shown.slice(); paintQuestion(page, run, "h2"); }), sectionLink(q, "Open lesson " + l.n + " at this part"))) : null),
    el("div", { class: "quiz-nav" }, button("← Previous", function () { move(i - 1); }).also(function (b) { b.disabled = i === 0; }),
      again && !checked ? el("span", { class: "row" }, button("Back to my first answer", function () { run.again[i] = null; paintQuestion(page, run, "h2"); }), check) : checked ? next : check),
    checked && i + 1 === total && done < total ? el("div", { class: "callout warn" }, el("b", { text: "Some questions are still open" }), "Go back and answer them to see your results.") : null);
  if (focus) {
    var at = page.querySelector(focus); if (at) at.focus({ preventScroll: true });
    if (focus === "h2") main.scrollTop = 0; else page.querySelector(".quiz-nav").scrollIntoView({ block: "nearest" });
  }
}
function finishQuiz(page, run) {
  var items = [], deck = {}, right = 0;
  run.ids.forEach(function (id, k) {
    if (!run.checked[k]) return;
    var ok = isRight(byId[id], run.given[k]); if (ok) right++;
    items.push([id, ok ? 1 : 0, run.given[k]]); deck[id] = remember(byId[id], ok); saved.seen[id] = 1;
  });
  var all = run.lesson && QUIZ.filter(function (q) { return lessonOf(q) === run.lesson; }).length === items.length;
  if (all && !(saved.best[run.lesson] >= right / items.length)) saved.best[run.lesson] = right / items.length;
  run.result = { right: right, items: items, deck: deck, of: run.ids.length };
  saved.tries = [{ id: Date.now(), label: run.label, lesson: run.lesson, mode: run.mode, right: right, of: run.ids.length, items: items }].concat(saved.tries).slice(0, 60);
  save(); menu(); paintResults(page, run); setCrumbs(["Quiz results"]); main.scrollTop = 0; main.focus({ preventScroll: true });
}
function leaveQuiz(page, run) {
  var done = run.checked.filter(Boolean).length;
  function leave() { if (step > 0) history.back(); else travel("#/quiz"); }
  if (!done) return leave();
  ask("Leave this quiz?", "You have answered " + done + " of " + run.ids.length + ". Answers count once you see your results.", [["Keep going", null, true], ["See results so far", function () { finishQuiz(page, run); }], ["Leave without saving", leave]]);
}

// ---- results ----------------------------------------------------------------
function plainLabel(label) { return label.replace(/^Retake( missed)? · /, ""); }
function retakeButtons(t) {
  var wrong = t.items.filter(function (x) { return !x[1]; });
  function go(items, prefix, lesson) { return function () { startQuiz({ label: prefix + plainLabel(t.label), mode: t.mode, lesson: lesson, ids: shuffled(items, Math.random).map(function (x) { return x[0]; }) }); }; }
  return [button("Retake this quiz", go(t.items, "Retake · ", t.lesson), true), wrong.length && wrong.length < t.items.length ? button("Retake the " + wrong.length + " I missed", go(wrong, "Retake missed · ", 0)) : null];
}
function review(items, deck) {
  return section("Question by question", items.map(function (x, k) {
    var q = byId[x[0]], n = q && lessonOf(q); if (!q) return null;
    return el("div", { class: "review " + (x[1] ? "ok" : "no") }, el("div", { class: "review-head" }, el("b", { text: (k + 1) + ". " + q.q }), el("span", { text: x[1] ? "Right" : "Missed" })),
      x[1] ? null : q.order ? el("div", { class: "compare", role: "group", "aria-label": "Your order next to the right order" }, el("span"), el("small", { text: "Your order" }), el("small", { text: "Right order" }), x[2].map(function (v, i) { return [el("span", { text: String(i + 1) }), el("span", { class: v === i ? "" : "off", text: q.order[v] }), el("span", { text: q.order[i] })]; }))
        : el("p", null, "Your answer: " + answerText(q, x[2]), el("br"), "Right: " + answerText(q, 0)),
      el("p", { text: q.why }), el("div", { class: "row" }, deck && deck[q.id] ? el("span", { class: "pill", text: deck[q.id] }) : null, sectionLink(q, "Lesson " + n + ", this part →")));
  }));
}
function paintResults(page, run) {
  var r = run.result, total = r.items.length, share = r.right / total, ns = "http://www.w3.org/2000/svg", ring = document.createElementNS(ns, "svg");
  ring.setAttribute("viewBox", "0 0 120 120"); ring.setAttribute("class", "ring " + (share >= 0.8 ? "good" : share >= 0.5 ? "fair" : "low")); ring.setAttribute("aria-hidden", "true");
  function put(tag, a, text) { var n = document.createElementNS(ns, tag); for (var k in a) n.setAttribute(k, a[k]); if (text) n.textContent = text; ring.appendChild(n); }
  put("circle", { cx: 60, cy: 60, r: 50, class: "ring-back" });
  if (share) put("circle", { cx: 60, cy: 60, r: 50, class: "ring-arc", "stroke-dasharray": share * 314.2 + " 314.2", transform: "rotate(-90 60 60)" });
  put("text", { x: 60, y: 68, "text-anchor": "middle" }, percent(share));
  var after = run.lesson && LESSONS[run.lesson];
  swap(page, el("h1", { text: "Score: " + r.right + " / " + total + " (" + percent(share) + ")" }), el("p", { class: "summary", text: run.label + (total < r.of ? " · stopped after " + total + " of " + r.of : "") }), ring,
    el("div", { class: "row" }, retakeButtons({ label: run.label, mode: run.mode, lesson: run.lesson, items: r.items }), link("#/quiz", "New quiz", "btn"), link("#/missed", "Missed questions", "btn"), link("#/history", "Quiz history", "btn"), after ? link("#/lesson/" + after.n, "Next lesson: " + after.title, "btn") : null),
    review(r.items, r.deck));
}

// ---- missed questions and history -------------------------------------------
function missedPage() {
  var all = missed(false), due = missed(true);
  function run(list, practice) { return function () { startQuiz({ label: practice ? "Missed questions · practice all" : "Missed questions · due", mode: "missed", lesson: 0, practice: practice, ids: shuffled(list, Math.random).map(function (q) { return q.id; }) }); }; }
  return ["Missed questions", [el("h1", { text: "Missed questions" }), el("p", { class: "summary", text: "Questions you got wrong come back on a schedule, until you get them right three times, spaced over days." }),
    el("div", { class: "sections" }, el("section", null, el("div", { class: "row" }, button(due.length ? "Review " + due.length + " due now" : "Nothing due today", run(due, false), true).also(function (b) { b.disabled = !due.length; }), button("Practice all " + all.length, run(all, true)).also(function (b) { b.disabled = !all.length; }), el("span", { class: "note", text: "Today: " + dateText(day()) + " · " + (saved.mastered || 0) + " mastered so far" }))),
      section("How the schedule works", el("div", { class: "boxes" }, [["Miss", "Goes into box 1"], ["Box 1", "Due 1 day later"], ["Box 2", "Due 3 days later"], ["Box 3", "Due 7 days later"], ["Mastered", "Leaves the list"]].map(function (b) { return el("div", null, el("b", { text: b[0] }), el("span", { text: b[1] })); })),
        el("p", { text: "A right answer on or after the due day moves a question up one box. From box 3 it leaves the list. A wrong answer at any time sends it back to box 1. You can practice early, but that does not move a question up." })),
      all.length ? section("On the list (" + all.length + ")", el("div", { class: "table-wrap" }, el("table", { class: "deck" }, el("thead", null, el("tr", null, ["Question", "Lesson", "Box", "Next review", "Misses"].map(function (t) { return el("th", { text: t }); }))), el("tbody", null, all.map(function (q) {
        var c = saved.deck[q.id], l = LESSONS[lessonOf(q) - 1];
        return el("tr", null, el("td", { text: q.q }), el("td", null, link("#/lesson/" + l.n + "/" + q.part, l.n + ". " + l.title)), el("td", { class: "short", text: c.box + " of 3" }), el("td", { class: c.due <= day() ? "short now" : "short", text: c.due <= day() ? "Due now" : dateText(c.due) }), el("td", { text: String(c.misses || 1) }));
      }))))) : emptyList())], "column"];
}
function timeText(t) { return new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }); }
function historyList(open) {
  var n = saved.tries.length;
  return el("details", { class: "fold", id: "quiz-history", open: open }, el("summary", null, el("h2", { text: "Quiz history · " + (n === 1 ? "1 quiz" : n + " quizzes") })),
    !n ? el("p", { text: "No quizzes yet. Finish one and it shows up here." }) : [el("p", { text: "Newest first. Open one to see every question and your answer. The last 60 are kept." }), el("div", { class: "tries" }, saved.tries.map(function (t) {
      var share = t.right / t.items.length;
      return el("a", { href: "#/history/" + t.id }, el("span", { class: "when", text: timeText(t.id) }), el("span", { text: t.label }), el("span", { class: "meter " + (share >= 0.8 ? "good" : share >= 0.5 ? "fair" : "low"), "aria-hidden": "true" }, el("span", { style: "width:" + 100 * share + "%" })), el("span", { class: "score", text: t.right + "/" + t.items.length + " · " + percent(share) }));
    }))]);
}
function historyPage(id) {
  var t = saved.tries.filter(function (x) { return String(x.id) === id; })[0];
  if (!t) return ["Quiz not found", [el("h1", { text: "This quiz is not in your history" }), link("#/history", "Quiz history", "btn main")], "column"];
  return ["Quiz attempt", [el("h1", { text: t.label }), el("p", { class: "summary", text: timeText(t.id) + " · " + t.right + " of " + t.items.length + " right (" + percent(t.right / t.items.length) + ")" }),
    el("div", { class: "row" }, retakeButtons(t), link("#/history", "← Quiz history", "btn")), review(t.items)], "column"];
}

// ---- windows over the page --------------------------------------------------
var overlay = null;
function closeOverlay() { if (overlay) { var o = overlay; overlay = null; o.close(); o.remove(); } }
function openOverlay(node) {
  closeOverlay(); overlay = node; document.body.appendChild(node);
  node.addEventListener("close", function () { if (overlay === node) closeOverlay(); });
  node.addEventListener("click", function (e) { if (e.target === node) closeOverlay(); });
  node.showModal();
}
// A question with a few buttons. Each answer is [text, what to do, the main one?].
function ask(title, text, answers) {
  openOverlay(el("dialog", { class: "ask", "aria-label": title }, el("div", null, el("h2", { text: title }), el("p", { text: text }), el("div", { class: "row" }, answers.map(function (a) { return button(a[0], function () { closeOverlay(); if (a[1]) a[1](); }, a[2]); })))));
}
// The part of the lesson that a question is about, beside the quiz.
function peek(q) {
  var l = LESSONS[lessonOf(q) - 1], s = l.sections[q.part - 1];
  openOverlay(el("dialog", { class: "peek", "aria-label": "Lesson " + l.n }, el("div", null, el("div", { class: "peek-bar" }, button("← Back to the quiz", closeOverlay, true), link("#/lesson/" + l.n + "/" + q.part, "Open the full lesson", "btn")),
    el("div", { class: "peek-body step" }, el("p", { class: "over", text: "Lesson " + l.n + " · " + l.title }), el("h2", { text: s.h }), el("div", { html: s.html })))));
}
