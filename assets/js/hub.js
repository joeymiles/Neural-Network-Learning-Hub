// The pages around the lessons: menu, search, glossary words, notes and progress. The quiz pages are in quiz.js.
var app = document.getElementById("app"), main, crumbs, closers = [];

// ---- what the browser remembers ---------------------------------------------
// deck: the missed questions. seen: the questions answered at least once. tries: the finished quizzes, newest first.
// at: the step where the reader left each lesson's Lab, and the network they last explored. side: "folded" when the menu is hidden.
var STORE = "neuron-hub-2";
function nothingSaved() { return { read: {}, goals: {}, deck: {}, best: {}, notes: {}, cards: {}, at: {}, theme: "", map: "", side: "", seen: {}, tries: [], mastered: 0 }; }
var saved = nothingSaved();
try { var old = JSON.parse(localStorage.getItem(STORE)); if (old) for (var part in saved) if (old[part]) saved[part] = old[part]; } catch (e) { /* nothing saved yet, or storage is off */ }
var canSave = true;
function save() { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (e) { canSave = false; } }

function day(offset) { var d = new Date(); d.setDate(d.getDate() + (offset || 0)); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function shuffled(list, random) { var a = list.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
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
  if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !clicked(e).closest("input, textarea, select, dialog")) { e.preventDefault(); topSearch.input.focus(); }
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
// A lesson can have exercises, steps in the Lab, or both. Every challenge of either counts.
function exercisesOf(l) { return l.sections.filter(function (s) { return s.kind === "exercise"; }).map(function (s) { return s.use || l.exercise; }); }
function goalsOf(l) {
  return exercisesOf(l).reduce(function (all, name) { return all.concat(EXERCISES[name].goals.map(function (g) { return g[0]; })); }, []).concat((allSteps(l.n) || []).filter(function (s) { return s.task; }).map(function (s) { return "step." + s.id; }));
}
function goalKey(l, id) { return l.n + "." + id; }
function goalsDone(l) { return goalsOf(l).filter(function (id) { return saved.goals[goalKey(l, id)]; }).length; }
function finished(l) { return goalsDone(l) === goalsOf(l).length; }
function reached(key) { if (saved.goals[key]) return false; saved.goals[key] = day(); save(); menu(); return true; }

function exerciseBox(l, name) {
  var task = EXERCISES[name], list = el("ul", { class: "goals" }), box = el("div", { class: "ex-body" });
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

// ---- pages ------------------------------------------------------------------
var KINDS = { start: "The simplest version", wall: "The wall", fix: "The fix", more: "Good to know", deep: "Going further" };
var PAGES = {
  // The mind map comes first, then practice, then the lessons in order. #/home/path goes straight to the lessons.
  home: function (part) {
    var next = LESSONS.filter(function (l) { return !saved.read[l.n]; })[0], read = LESSONS.filter(function (l) { return saved.read[l.n]; }).length;
    var all = 0, done = 0; LESSONS.forEach(function (l) { all += goalsOf(l).length; done += goalsDone(l); });
    var deck = missed(false).length, due = missed(true).length, taken = saved.tries.length;
    function tile(label, figure, detail, go) { return el("div", { class: "home-card" }, el("span", { class: "tile-label", text: label }), el("b", { class: typeof figure === "number" ? "tile-num" : "tile-head", text: String(figure) }), el("span", { class: "tile-detail", text: detail }), el("div", { class: "tile-go" }, go)); }
    if (part === "path") setTimeout(function () { var at = document.getElementById("study-path"); if (at && !main.dataset.kept) main.scrollTop += at.getBoundingClientRect().top - main.getBoundingClientRect().top - 16; }, 0);
    return ["Home", [el("h1", { text: HUB.name }), el("p", { class: "summary", text: LESSONS.length + " lessons from a single neuron, by way of a car that maps the road from eight cameras, to the language models behind today's chatbots. With real networks to train on the page. No math background needed." }),
      el("div", { class: "sections" }, el("a", { class: "home-hero", href: "#/map" }, network(), el("span", null, el("b", { text: "Start here: the mind map →" }), el("span", { text: "The whole course in one picture. Click a branch to zoom in, then open its lesson." }))),
        section("Your practice", el("div", { class: "home-cards three" },
          tile("Questions in the bank", QUIZ.length, (taken === 1 ? "1 quiz" : taken + " quizzes") + " taken · " + Object.keys(saved.seen).length + " answered at least once", link("#/quiz", "Start a quiz", "btn main")),
          tile("Missed questions", deck, !deck ? "Questions you miss land here" : due ? due + " due today" : "None due today, next on " + dateText(nextDue()), link("#/missed", "Review missed", "btn")),
          tile("Questions mastered", saved.mastered || 0, "Three right answers, 1, 3 and 7 days apart", link("#/history", "Quiz history", "btn")))),
        section("Study path: " + ["one", "two", "three", "four", "five", "six", "seven"][HUB.stages.length - 1] + " stages", el("p", { text: "Go through the stages in order. Every lesson takes the simplest version, shows where it breaks, and adds the one idea that fixes it. The number beside a lesson is how many of its challenges you have done." }),
          el("div", { class: "row" }, next ? link("#/lesson/" + next.n, (read ? "Continue: " : "Start: ") + next.title, "btn main") : link("#/quiz", "All lessons read. Take a quiz", "btn main"), el("span", { class: "note", text: read + " of " + LESSONS.length + " lessons read" })),
          el("div", { class: "home-cards path" }, HUB.stages.map(function (s, i) {
            return el("div", { class: "home-card" }, el("div", null, el("span", { class: "path-over", text: "Stage " + (i + 1) }), el("h3", { text: s.title })), el("p", { text: s.ask + " " + s.text }),
              el("div", { class: "path-links" }, LESSONS.filter(function (l) { return l.stage === i; }).map(function (l) {
                var goals = goalsOf(l).length; return el("a", { href: "#/lesson/" + l.n }, el("span", { class: "path-num", text: String(l.n) }), el("span", { text: l.title }), saved.read[l.n] ? el("span", { class: "tick on" }, el("span", { class: "sr", text: "read" })) : null, el("span", { class: "pill", title: "Challenges done", text: goalsDone(l) + "/" + goals }));
              })));
          }), el("div", { class: "home-card" }, el("div", null, el("span", { class: "path-over", text: "After stage " + HUB.stages.length }), el("h3", { text: "Review" })), el("p", { text: "Explain each branch of the mind map out loud, then take a mixed quiz and clear your missed questions." }),
            el("div", { class: "path-links" }, [["#/map", "Mind map"], ["#/quiz", "Mixed quiz"], ["#/missed", "Missed questions"]].map(function (a) { return link(a[0], a[1]); })))) ).also(function (n) { n.id = "study-path"; }),
        section("Beyond the lessons", el("div", { class: "home-cards four" },
          tile("Lab", Object.keys(networks).length + " networks to train", "Real networks that train in your browser. A coach explains what happens.", link("#/lab", "Open the Lab", "btn")),
          tile("Challenges", done + " of " + all + " done", "Small tasks in the exercises and the Lab, inside the lessons.", next ? link("#/lesson/" + next.n, "Go to lesson " + next.n, "btn") : link("#/home/path", "See the lessons", "btn")),
          tile("Glossary", GLOSSARY.length + " words", "Every word in plain language, and flashcards to practice them.", link("#/glossary", "Open the glossary", "btn")),
          tile("Follow the talk", "26 minutes, step by step", "The talk behind lessons 6 to 14, with the lesson for each part.", link("#/talk", "Open the guide", "btn")))))]];
  },
  // #/lesson/5 is the lesson, /quiz its quiz, /3 its third part, /lab its Lab, and /lab/2 the second step there.
  lesson: function (id, more, step) {
    var l = LESSONS[id - 1]; if (!l) return PAGES.missing();
    setup.lesson = l.n;          // the lesson that "Quiz one lesson" starts with
    var atStep = more === "lab" && step !== undefined ? step - 1 : null; if (atStep !== null && !(allSteps(l.n) || [])[atStep]) return PAGES.missing();
    if (more === "lab") more = l.sections.map(function (s) { return s.kind; }).indexOf("lab") + 1;
    if (more !== undefined && !l.sections[more - 1]) return PAGES.missing();
    if (more) setTimeout(function () { var part = main.querySelector('[data-part="' + more + '"]'); if (!part || main.dataset.kept) return; showPart(part); part.classList.add("found"); }, 30);
    var terms = GLOSSARY.filter(function (g) { return g.lesson === l.n; }), before = LESSONS[l.n - 2], after = LESSONS[l.n];
    var readBox = el("input", { type: "checkbox", onchange: function () { if (readBox.checked) saved.read[l.n] = day(); else delete saved.read[l.n]; save(); menu(); } }); readBox.checked = !!saved.read[l.n];
    var talk = l.talk && el("aside", { class: "aside talk" }, el("b", { text: "In the talk" }), l.talk.at ? el("span", { class: "at" }, "at ", talkLink(l.talk.at)) : null, mark(el("p", { text: l.talk.text }), l.n), l.talk.link ? link(l.talk.link[1], l.talk.link[0]) : null);
    return ["Lesson " + l.n + ": " + l.title, [el("div", { class: "lesson-bar" }, el("span", { text: "Lesson " + l.n + " of " + LESSONS.length + " · about " + l.minutes + " minutes" }), el("div", { class: "row" }, link("#/map/" + l.n, "See it on the mind map", "btn"), link("#/quiz/lesson/" + l.n, "Quiz on lesson " + l.n, "btn main"))), el("article", { class: "lesson" },
      el("h1", { text: l.title }), mark(el("p", { class: "lead", text: l.summary }), l.n),
      el("div", { class: "goal-box" }, el("b", { text: "After this you can" }), el("ul", null, l.goals.map(function (g) { return el("li", { text: g }); }))),
      l.sections.map(function (s, i) { return s.kind === "exercise" || s.kind === "lab" ? (s.kind === "lab" ? labSection(l, s, atStep) : exerciseBox(l, s.use || l.exercise)).also(function (n) { n.dataset.part = i + 1; }) : el("section", { class: "step " + s.kind, "data-part": i + 1 }, el("span", { class: "tag", text: KINDS[s.kind] }), el("h2", { text: s.h }), mark(el("div", { html: s.html }), l.n)); }),
      talk,
      el("section", null, el("h2", { text: "Check yourself" }), el("p", null, QUIZ.filter(function (q) { return lessonOf(q) === l.n; }).length + " short questions. Each answer is explained."), el("div", { class: "row" }, link("#/quiz/lesson/" + l.n, saved.best[l.n] !== undefined ? "Take the quiz again (best: " + percent(saved.best[l.n]) + ")" : "Take the quiz", "btn main"))),
      el("section", null, el("h2", { text: "Think it through" }), el("p", { text: "Write a line or two before you open the answer. Most of these have more than one good answer. Your notes stay in this browser." }), l.discuss.map(function (d, i) { return discuss(l, d, i); })),
      terms.length ? el("section", null, el("h2", { text: "New words in this lesson" }), el("dl", { class: "terms" }, terms.map(function (g) { return [el("dt", null, link("#/glossary/" + g.id, g.name)), el("dd", { text: g.text })]; }))) : null,
      el("section", null, el("h2", { text: "Sources and further reading" }), el("ul", { class: "sources" }, l.sources.map(function (s) { return el("li", null, link(s[1], s[0])); }))),
      el("label", { class: "read-it" }, readBox, " I have read this lesson"),
      el("nav", { class: "pager", "aria-label": "Lessons" }, before ? link("#/lesson/" + before.n, "← " + before.title, "btn") : el("span"), after ? link("#/lesson/" + after.n, after.title + " →", "btn main") : link("#/quiz", "Quiz yourself on everything →", "btn main")))]];
  },
  // #/glossary/<word> opens one word. The words and the flashcards follow the filters.
  glossary: function (id) {
    var kept = trail.words[step] || { q: "", stage: "all", letter: "" }, list = el("div", { class: "words" }), count = el("p", { "aria-live": "polite" }), letters = el("div", { class: "letters", role: "group", "aria-label": "First letter" }), cards = flashcards(), shown;
    if (id && id !== "cards" && !GLOSSARY.some(function (g) { return g.id === id; })) return PAGES.missing();
    var box = el("input", { type: "search", id: "word-filter", placeholder: "e.g. gradient, camera, memory", oninput: function () { kept.q = box.value; paint(); } }); box.value = kept.q;
    var firsts = GLOSSARY.map(function (g) { return g.name.charAt(0).toUpperCase(); }).filter(function (c, i, a) { return a.indexOf(c) === i; }).sort();
    ["All"].concat(firsts).forEach(function (c) { var v = c === "All" ? "" : c; letters.appendChild(el("button", { type: "button", value: v, text: c, onclick: function () { kept.letter = v; paint(); } })); });
    function fold(on) { Array.prototype.forEach.call(list.querySelectorAll("details"), function (d) { d.open = on; }); }
    function paint() {
      trail.words[step] = kept; var q = kept.q.trim().toLowerCase();
      shown = GLOSSARY.filter(function (g) { return (kept.stage === "all" || LESSONS[g.lesson - 1].stage === +kept.stage) && (!kept.letter || g.name.charAt(0).toUpperCase() === kept.letter) && (!q || (g.name + " " + g.text + " " + g.forms.join(" ")).toLowerCase().indexOf(q) >= 0); })
        .sort(function (a, b) { return (b.name.toLowerCase() === q) - (a.name.toLowerCase() === q) || a.name.localeCompare(b.name); });
      Array.prototype.forEach.call(letters.children, function (b) { b.setAttribute("aria-pressed", String(b.value === kept.letter)); });
      count.textContent = shown.length + " of " + GLOSSARY.length + " words";
      swap(list, shown.length ? shown.map(function (g) { var l = LESSONS[g.lesson - 1]; return el("details", { id: "w-" + g.id, open: g.id === id }, el("summary", null, el("i", { class: "chev", "aria-hidden": "true" }), el("b", { text: g.name }), el("span", { text: l.title })), el("div", null, mark(el("p", { text: g.text }), 0, g.id), link("#/lesson/" + l.n, "Lesson " + l.n + " · " + l.title, "chip"))); }) : el("p", { class: "note", text: "No word matches these filters." }));
      cards.deal(shown.length ? shown : GLOSSARY);
    }
    var part = section("Search the glossary", el("div", { class: "picker" }, el("label", { for: "word-filter", text: "Search words and meanings" }), box), choices("Stage", [["all", "All"]].concat(HUB.stages.map(function (s, i) { return [String(i), s.title]; })), kept.stage, function (v) { kept.stage = v; paint(); }).also(bare), letters,
      el("div", { class: "row spread" }, count, el("div", { class: "row" }, button("Expand all", function () { fold(true); }), button("Collapse all", function () { fold(false); }))), list);
    paint();
    if (id) setTimeout(function () { var n = document.getElementById(id === "cards" ? "flashcards" : "w-" + id); if (n && !main.dataset.kept) n.scrollIntoView({ block: id === "cards" ? "start" : "center" }); }, 0);
    return ["Glossary", [el("h1", { text: "Glossary A–Z" }), el("p", { class: "summary", text: "The words of the course in plain language, and the lesson that explains each. Search, filter, or open any word. Doubles as a set of flashcards." }),
      el("div", { class: "sections" }, section("In plain English", el("p", { text: "Type in the box or pick a letter, then click a word to see what it means and where it is explained. In the lessons, click any word with a dotted line to see its meaning on the spot." })), part,
        section("Flashcards", el("p", { text: "Practice with the words shown above. Say the meaning out loud in your own words, then turn the card." }), cards).also(function (n) { n.id = "flashcards"; }))]];
  },
  quiz: function (kind, n) { return kind === "run" ? quizRun() : kind === undefined || kind === "missed" || kind === "lesson" ? quizSetup(kind, n) : PAGES.missing(); },
  missed: missedPage,
  // #/exercise/2 is the first exercise of lesson 2, and #/exercise/2/2 the second.
  exercise: function (id, more) { var l = LESSONS[id - 1], name = l && exercisesOf(l)[(more || 1) - 1]; return name ? ["Exercise: " + EXERCISES[name].title, [el("p", { class: "back" }, link("#/lesson/" + l.n, "Read the lesson: " + l.title)), exerciseBox(l, name)]] : PAGES.missing(); },
  // The whole Lab with one of its networks. #/lab/xor/compare opens it with Compare settings.
  lab: function (slug, more) {
    var name = networkNamed(slug); if (!name || more !== undefined && more !== "compare") return PAGES.missing();
    if (saved.at.lab !== slug) { saved.at.lab = slug; save(); }
    var box = el("div", { class: "lab-box" }); box.place = { name: name, compare: more === "compare" };
    return ["Lab: " + networks[name].title, [el("h1", { class: "sr", text: "Lab: " + networks[name].title }), box], "full"];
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
  about: function (open) {
    var note = el("p", { class: "note", "aria-live": "polite", text: canSave ? "" : "This browser does not allow saving, so progress is lost when you close the page." }), list = el("div", null, historyList(open === true));
    function row(title, detail, act) { return el("div", { class: "set-row" }, el("div", null, el("b", { text: title }), el("span", { text: detail })), act); }
    var look = button(theme() === "dark" ? "Use the light theme" : "Use the dark theme", function () { themeButton.click(); look.textContent = theme() === "dark" ? "Use the light theme" : "Use the dark theme"; });
    function wipe() { try { localStorage.removeItem(STORE); } catch (e) { /* nothing to remove */ } var kept = saved; saved = nothingSaved(); ["theme", "map", "side"].forEach(function (k) { saved[k] = kept[k]; }); trail.runs = {}; save(); note.textContent = "Everything is reset."; swap(list, historyList(false)); menu(); }
    return ["About and settings", [el("h1", { text: "About and settings" }), el("p", { class: "summary", text: HUB.name + " is a free course on neural networks for people who are new to them." }),
      el("div", { class: "sections" }, section("Settings", el("div", { class: "set-list" }, row("Theme", "Dark or light. The button in the top bar does the same.", look),
        row("Your progress", "Lessons read, challenges, quiz results, missed questions and notes. All of it stays in this browser.", button("Reset my progress", function () { ask("Reset your progress?", "This deletes your lessons read, challenges, quiz history, missed questions and notes from this browser. It can't be undone.", [["Keep everything", null, true], ["Delete everything", wipe]]); }))), note),
      list,
      section("About this course", el("p", { text: "Nothing you do here is sent anywhere, and there are no accounts, ads or tracking." }), el("p", { text: "Red means above zero and blue means below zero in all drawings. In puzzles with two groups of dots, red is yes and blue is no." }), el("p", { text: "This course explains ideas. It does not say how safe any car or product is." })),
      section("The Lab", el("p", { text: "The networks in the Lab are real. They are small, and they train inside your browser. The server readings, support reports and sentences in it are made up. The handwritten digits are real." }),
        el("p", null, "The Lab is the browser version of ", link(HUB.desktop, "PSNeuron"), ", a free desktop app for Windows.")),
      section("Credits", el("ul", { class: "sources" },
        el("li", null, "Handwritten digits: ", link("https://doi.org/10.24432/C50P49", "Optical Recognition of Handwritten Digits"), " by E. Alpaydin and C. Kaynak, UCI Machine Learning Repository, ", link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0"), "."),
        el("li", null, "The engine is written in C# and runs on ", link("https://github.com/dotnet/runtime", ".NET"), ", which is free software under the MIT license."),
        el("li", null, "What the lessons are based on is listed at the end of each lesson, and on ", link("#/talk", "Follow the talk"), "."))))], "column"];
  },
  // The history is a part of About and settings. One quiz from it is a page of its own.
  history: function (id) {
    if (id) return historyPage(id);
    setTimeout(function () { var at = document.getElementById("quiz-history"); if (at && !main.dataset.kept) main.scrollTop += at.getBoundingClientRect().top - main.getBoundingClientRect().top - 16; }, 0);
    return PAGES.about(true);
  },
  map: function (kind, more) { return MapView.page(kind, more) || PAGES.missing(); },
  missing: function () { return ["Not found", [el("h1", { text: "This page does not exist" }), link("#/home", "Go to Home", "btn main")]]; }
};
function discuss(l, d, i) {
  var key = l.n + "." + i, area = el("textarea", { rows: 3, "aria-label": "Your answer", placeholder: "Your answer" }); area.value = saved.notes[key] || "";
  area.addEventListener("input", function () { if (area.value.trim()) saved.notes[key] = area.value; else delete saved.notes[key]; save(); });
  return el("div", { class: "discuss" }, el("p", null, el("b", { text: d[0] })), area, el("details", null, el("summary", { text: "One good answer" }), mark(el("p", { text: d[1] }), l.n)));
}
// One word at a time. deal(words) chooses from which words. Words marked as known stay out until the reader starts over.
function flashcards() {
  var pool = [], word = null, turned = false, meaningFirst = false, card = el("button", { type: "button", class: "flip", onclick: function () { turned = !turned; paint(); } }), row = el("div", { class: "row center" }), note = el("p", { class: "note center" });
  function left() { return pool.filter(function (g) { return !saved.cards[g.id]; }); }
  function next() { var from = left(), other = from.filter(function (g) { return g !== word; }); from = other.length ? other : from; word = from[Math.floor(Math.random() * from.length)] || null; turned = false; paint(); }
  function paint() {
    var meaning = turned !== meaningFirst;
    card.disabled = !word; card.classList.toggle("turned", turned);
    swap(card, !word ? el("span", { text: "You know all of these words." }) : meaning ? el("span", { text: word.text }) : el("b", { text: word.name }), word ? el("small", { text: turned ? "click to turn it back" : "click to turn the card" }) : null);
    swap(row, word ? [button("Next card", next, true), button("I know this word", function () { saved.cards[word.id] = day(); save(); next(); }), button(meaningFirst ? "Show the word first" : "Show the meaning first", function () { meaningFirst = !meaningFirst; turned = false; paint(); })] : null,
      pool.length > left().length ? button("Start over with these words", function () { pool.forEach(function (g) { delete saved.cards[g.id]; }); save(); next(); }) : null);
    note.textContent = (pool.length - left().length) + " of " + pool.length + " known";
  }
  var node = el("div", { class: "flash" }, card, row, note);
  // The buttons are drawn again after each press. The keyboard stays on the one in the same place.
  var pressed = -1;
  row.addEventListener("click", function (e) { pressed = Array.prototype.indexOf.call(row.children, e.target.closest("button")); }, true);
  row.addEventListener("click", function () { if (pressed >= 0) (row.children[pressed] || card).focus({ preventScroll: true }); });
  node.deal = function (words) { pool = words; if (!word || pool.indexOf(word) < 0 || saved.cards[word.id]) next(); else paint(); };
  return node;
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
var index = null;
function buildIndex() {
  index = [];
  LESSONS.forEach(function (l) { var plain = document.createElement("div"); plain.innerHTML = l.sections.map(function (s) { return (s.h || "") + " " + (s.html || s.text || ""); }).join(" "); index.push({ href: "#/lesson/" + l.n, kind: "Lesson " + l.n, name: l.title, text: (l.summary + " " + plain.textContent).toLowerCase() }); exercisesOf(l).forEach(function (name, i) { index.push({ href: "#/exercise/" + l.n + (i ? "/" + (i + 1) : ""), kind: "Exercise", name: EXERCISES[name].title, text: EXERCISES[name].intro.toLowerCase() }); }); (allSteps(l.n) || []).forEach(function (s, i) { index.push({ href: "#/lesson/" + l.n + "/lab/" + (i + 1), kind: "Lab, lesson " + l.n, name: s.title, text: typeof s.text === "string" ? s.text.toLowerCase() : "" }); }); });
  Object.keys(networks).forEach(function (k) { index.push({ href: "#/lab/" + networks[k].slug, kind: "Lab", name: networks[k].tab, text: (networks[k].title + " " + networks[k].intro).toLowerCase() }); });
  GLOSSARY.forEach(function (g) { index.push({ href: "#/glossary/" + g.id, kind: "Word", name: g.name, text: (g.forms.join(" ") + " " + g.text).toLowerCase() }); });
  [["#/home/path", "Study path", "lessons course stages learn"], ["#/lab", "Lab", "train networks explore psneuron"], ["#/map", "Mind map", "overview keywords ideas"], ["#/glossary", "Glossary", "words terms"], ["#/about", "About and settings", "reset progress data credits psneuron theme"], ["#/history", "Quiz history", "results scores attempts"], ["#/talk", "Follow the talk", "karpathy tesla video times"], ["#/quiz", "Quiz", "questions practice mixed test"], ["#/glossary/cards", "Flashcards", "word cards"], ["#/missed", "Missed questions", "review"]].forEach(function (p) { index.push({ href: p[0], kind: "Page", name: p[1], text: p[2] }); });
}
// There are two boxes, as the menu can be hidden: one at the head of the menu and one in the top bar.
function searcher(label, placeholder, key) {
  var input = el("input", { type: "search", placeholder: placeholder, "aria-label": label, autocomplete: "off" }), results = el("div", { class: "results", hidden: true });
  var box = el("div", { class: "search" }, input, key ? el("kbd", { "aria-hidden": "true", text: key }) : null, results);
  input.addEventListener("input", function () {
    if (!index) buildIndex();
    var q = input.value.trim().toLowerCase(); if (!q) return hideSearch();
    var hits = index.map(function (x) { var n = x.name.toLowerCase(); return [x, n === q ? 4 : n.indexOf(q) === 0 ? 3 : n.indexOf(q) > 0 ? 2 : x.text.indexOf(q) >= 0 ? 1 : 0]; }).filter(function (h) { return h[1]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 9);
    swap(results, hits.length ? hits.map(function (h) { return el("a", { href: h[0].href, onclick: function () { input.value = ""; hideSearch(); } }, el("span", { class: "num", text: h[0].kind }), h[0].name); }) : el("p", { text: "Nothing found." })); results.hidden = false;
  });
  input.addEventListener("keydown", function (e) { var first = results.querySelector("a"); if (first && !results.hidden && (e.key === "Enter" || e.key === "ArrowDown")) { e.preventDefault(); if (e.key === "Enter") first.click(); else first.focus(); } });
  results.addEventListener("keydown", function (e) { var a = document.activeElement, n = e.key === "ArrowDown" ? a.nextElementSibling : e.key === "ArrowUp" ? a.previousElementSibling || input : null; if (n) { e.preventDefault(); n.focus(); } });
  box.input = input; return box;
}
function hideSearch() { Array.prototype.forEach.call(document.querySelectorAll(".results"), function (r) { r.hidden = true; }); }
var topSearch = searcher("Search lessons and words", "Search", "/"), sideSearch = searcher("Search lessons and words from the menu", "Search topics");
document.addEventListener("click", function (e) { if (!e.target.closest(".search")) hideSearch(); });

// ---- the frame --------------------------------------------------------------
var side = el("nav", { class: "side-nav", "aria-label": "Pages" }), foot = el("nav", { class: "side-foot", "aria-label": "More pages" });
// The groups of the menu fold. A group opens by itself while a page inside it is on screen. One that the reader opens
// stays open, and one that they fold stays folded until they go to another page.
var folds = {};
function menu() {
  var here = location.hash || "#/home", keep = side.scrollTop, focus = document.activeElement && (side.contains(document.activeElement) || foot.contains(document.activeElement)) ? document.activeElement.dataset.key : null;
  var part = here.replace(/^#\//, "").split("/"), due = missed(true).length, tick = function () { return el("span", { class: "tick on" }, el("span", { class: "sr", text: "read" })); };
  var lesson = part[0] === "lesson" || part[0] === "exercise" ? LESSONS[part[1] - 1] : null;
  function isOn(href) { return href !== "#/lab" && (here === href || here.indexOf(href + "/") === 0) || part[0] === "exercise" && href === "#/lesson/" + part[1]; }
  function item(href, extra, text, cls, onclick, on) { return el("a", { href: href, class: "side-item " + (cls || ""), "data-key": href + "|" + text, "aria-current": (on === undefined ? isOn(href) : on) ? "page" : null, onclick: onclick }, el("span", { text: text }), extra); }
  function open(id, holds) { return folds[id] === true || (holds && folds[id] !== here); }
  function flip(id, holds) { if (open(id, holds)) folds[id] = here; else folds[id] = true; menu(); }
  function chevron(id, holds, label) { var on = open(id, holds); return el("button", { type: "button", class: "side-fold", "data-key": id, "aria-expanded": String(on), "aria-label": label, title: (on ? "Fold " : "Unfold ") + label.toLowerCase(), onclick: function () { flip(id, holds); } }, el("i", { class: "chev", "aria-hidden": "true" })); }
  // The name of a group opens its page. On that page it folds and unfolds the list.
  function head(id, href, text, label, holds, extra, on) {
    return el("div", { class: "side-head" + (holds && !open(id, holds) ? " has-here" : "") }, chevron(id, holds, label), item(href, extra, text, "", function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; if (here === href || inLab && href === "#/lab") { e.preventDefault(); e.stopPropagation(); flip(id, holds); } else folds[id] = true; }, on));
  }
  // On the page where a quiz is chosen these change the choice in place.
  function quizItem(mode, text) { return item(setupAddress(mode), null, text, "sub", function (e) { if (!onSetup() || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); closeDrawer(); switchSetup(mode); }, kind === mode); }
  function group(id, num, text, holds, items) {
    var on = open(id, holds);
    return [el("button", { type: "button", class: "side-stage" + (holds ? " has-here" : ""), "data-key": id, "aria-expanded": String(on), onclick: function () { flip(id, holds); } }, el("i", { class: "chev", "aria-hidden": "true" }), num ? el("span", { class: "side-num", "aria-hidden": "true", text: num }) : null, el("span", { text: text })), on ? el("div", { class: "side-items" }, items()) : null];
  }
  var inMap = part[0] === "map" || part[0] === "glossary" || !!lesson, inLab = part[0] === "lab", kind = quizKind(part), inQuiz = part[0] === "quiz" || part[0] === "missed";
  swap(side, item("#/home", null, "Home", "plain"),
    head("map", "#/map", "Mind map", "Lessons", inMap),
    open("map", inMap) ? el("div", { class: "side-group" }, HUB.stages.map(function (s, i) { return group("stage" + i, String(i + 1), s.title, !!lesson && lesson.stage === i, function () { return LESSONS.filter(function (l) { return l.stage === i; }).map(function (l) { return item("#/lesson/" + l.n, saved.read[l.n] ? tick() : null, l.n + ". " + l.title, "sub"); }); }); }), item("#/glossary", null, "Glossary", "sub")) : null,
    head("lab", "#/lab", "Lab", "Networks", inLab),
    open("lab", inLab) ? el("div", { class: "side-group" }, Object.keys(networks).map(function (k) { return item("#/lab/" + networks[k].slug, null, networks[k].tab, "sub"); })) : null,
    head("quiz", "#/quiz", "Quiz", "Quiz pages", inQuiz, due && !open("quiz", inQuiz) ? el("span", { class: "badge", title: "Questions to review", text: String(due) }) : null, false),
    open("quiz", inQuiz) ? el("div", { class: "side-group" }, quizItem("mixed", "Mixed quiz"), quizItem("lesson", "Quiz one lesson"), quizItem("missed", "Quiz missed only"), item("#/missed", due ? el("span", { class: "badge", title: "Questions to review", text: String(due) }) : null, "Missed questions", "sub")) : null);
  swap(foot, item("#/talk", null, "Follow the talk", "plain"), item("#/about", null, "About and settings", "plain", null, part[0] === "about" || part[0] === "history"));
  side.scrollTop = keep;
  if (focus) { var f = Array.prototype.filter.call(document.querySelectorAll(".side [data-key]"), function (n) { return n.dataset.key === focus; })[0]; if (f) f.focus({ preventScroll: true }); }
}
function theme() { return saved.theme || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"); }
function paintTheme() { document.documentElement.dataset.theme = theme(); swap(themeButton, theme() === "dark" ? "Light" : "Dark", el("span", { class: "wide-only", text: " theme" })); paintLab(theme()); repaint(); }
function repaint() { Array.prototype.forEach.call(document.querySelectorAll("canvas.drawing"), function (c) { if (c.paint) c.paint(); }); }
var themeButton = button("", function () { saved.theme = theme() === "dark" ? "light" : "dark"; save(); paintTheme(); });
// Every step of a visit has a number in the browser's history. With it, Back and Forward return to the spot the reader left:
// how far the page was scrolled, which answers were open, the quiz they were in the middle of (runs) and the filters of the glossary (words).
var trail = { places: {}, last: 0 }, step = -1, shownAt = "";
try { trail = JSON.parse(sessionStorage.getItem(STORE + "-trail")) || trail; } catch (e) { /* storage is off */ }
trail.runs = trail.runs || {}; trail.words = trail.words || {};
function keepPlace() {
  if (step < 0) return;
  var box = main.querySelector(".lab-box");
  trail.places[step] = { y: main.scrollTop, lab: box && box.place.lesson ? box.offsetHeight : 0, open: Array.prototype.map.call(main.querySelectorAll("details"), function (d) { return d.open ? 1 : 0; }) };
  try { sessionStorage.setItem(STORE + "-trail", JSON.stringify(trail)); } catch (e) { /* storage is off */ }
}
// Where the reader is, for the top bar: the group in gray, then the page.
function setCrumbs(page) {
  var p = location.hash.replace(/^#\//, "").split("/"), l = p[0] === "lesson" ? LESSONS[p[1] - 1] : null, lead = "", here = page[0];
  if (here !== "Not found") {
    if (l) { lead = "Stage " + (l.stage + 1) + " · " + HUB.stages[l.stage].title; here = l.n + " · " + l.title; }
    else if (p[0] === "exercise") { lead = "Exercise"; here = here.replace("Exercise: ", ""); }
    else if (p[0] === "lab") { lead = "Lab"; here = here.replace("Lab: ", ""); }
    else if (p[0] === "glossary") lead = "Lessons";
    else if (p[0] === "missed" || p[1] === "run") lead = "Quiz";
    else if (p[0] === "history" && p[1]) lead = "About and settings";
  }
  swap(crumbs, lead ? [el("span", { class: "lead-in", text: lead }), el("i", { "aria-hidden": "true", text: "/" })] : null, el("b", { text: here }));
}
function route() {
  closeCard(); hideSearch(); closeDrawer(); closeOverlay(); repaintSetup = null;
  keepPlace();
  closers.forEach(function (f) { f(); }); closers = []; unmountLab();
  // Addresses from before the pages had their present names.
  var moved = [[/^#\/learn$/, "#/home/path"], [/^#\/mixed$/, "#/quiz"], [/^#\/review$/, "#/missed"], [/^#\/cards$/, "#/glossary/cards"], [/^#\/lesson\/(\d+)\/quiz$/, "#/quiz/lesson/$1"], [/^#\/quiz\/lesson\/?$/, "#/quiz/lesson/" + setup.lesson]].filter(function (m) { return m[0].test(location.hash); })[0];
  if (moved) try { history.replaceState(history.state, "", location.hash.replace(moved[0], moved[1])); } catch (e) { /* handled as a missing page */ }
  // The Lab opens with the network that was used last.
  if (/^#\/lab\/?$/.test(location.hash)) try { history.replaceState(history.state, "", "#/lab/" + (networkNamed(saved.at.lab) ? saved.at.lab : "one-neuron")); } catch (e) { /* handled as a missing page */ }
  var here = location.hash || "#/home", state = history.state, known = state && typeof state.step === "number";
  if (known) step = state.step;
  else {
    step = step < 0 ? 0 : step + 1; trail.last = step;
    [trail.places, trail.runs, trail.words].forEach(function (kept) { for (var k in kept) if (+k >= step) delete kept[k]; });
    try { history.replaceState({ step: step }, ""); } catch (e) { /* Back then starts at the top */ }
  }
  var place = known && trail.places[step], p = here.replace(/^#\//, "").split("/"), name = Object.prototype.hasOwnProperty.call(PAGES, p[0]) ? p[0] : "missing";
  if (place) main.dataset.kept = "1"; else delete main.dataset.kept;
  var page = PAGES[name](p[1], p[2], p[3]);
  for (var f in folds) if (folds[f] !== true && folds[f] !== here) delete folds[f];
  document.title = p[0] === "home" ? HUB.name : page[0] + " · " + HUB.name; setCrumbs(page); shownAt = location.hash;
  swap(main, el("div", { class: "page " + (page[2] || "") }, page[1])); menu();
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
// Two quizzes in a row have the same address, so the browser reports only a step of the history.
window.addEventListener("popstate", function (e) { if (shownAt === location.hash && e.state && typeof e.state.step === "number" && e.state.step !== step) route(); });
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

themeButton.classList.add("plain");
main = el("main", { class: "view", tabindex: "-1" }); crumbs = el("span", { class: "crumbs" });
swap(app, el("a", { class: "skip", href: "#", onclick: function (e) { e.preventDefault(); main.focus(); }, text: "Skip to the page" }), el("div", { class: "shade", onclick: closeDrawer }),
  el("aside", { class: "side" }, hideButton, el("a", { class: "brand", href: "#/home" }, el("img", { src: "assets/icon.svg", alt: "", width: 30, height: 30 }), el("span", null, el("b", { text: HUB.name }), el("small", { text: HUB.tagline }))), sideSearch, side, foot),
  el("div", { class: "content" }, el("header", { class: "top" }, menuButton, backButton, forwardButton, crumbs, topSearch, themeButton, link("#/about", "About", "btn plain about-link")), main, topButton));
main.addEventListener("scroll", showTopButton);
paintTheme(); route();
