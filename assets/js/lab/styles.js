// The looks of the Lab. They are in a script because a page that is opened from a disk can't read a stylesheet, and the Lab
// keeps these for itself while it moves from page to page.
'use strict';

const labStyles = `/* The Lab. It lives in a shadow root: these rules can't reach the page, and the page's can't reach in.
   Same colors as the page. Red is above zero, blue is below. */
:host {
    --back: #141414; --surface: #1f1f1f; --surface2: #262626; --surface3: #303030; --line: #383838; --line-strong: #565656;
    --text: #f5f5f5; --text2: #ccc; --muted: #a0a0a0; --red: #d42020; --red-fill: #c81e1e; --red-hover: #a81616; --red-text: #ff5a50;
    --blue: #6ea4e6; --blue-dot: #96c4fa; --amber: #f2b955; --green: #54c882; --violet: #c0a2f5; --for: #45201f; --against: #2e3b4e; --new: #4b4029;
    --ui: "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif;
    --mono: "Cascadia Mono", Consolas, ui-monospace, "SF Mono", Menlo, "Liberation Mono", monospace;
    display: block; color-scheme: dark; color: var(--text); font: 14px/1.45 var(--ui); text-align: left;
}
:host([data-theme=light]) {
    --back: #fff; --surface: #f3f3f3; --surface2: #fff; --surface3: #e4e4e4; --line: #d9d9d9; --line-strong: #a6a6a6;
    --text: #111; --text2: #444; --muted: #666; --red-text: #b81414;
    --blue: #2a6fd0; --blue-dot: #1a5fc7; --amber: #8a5200; --green: #18752f; --violet: #6540b5; --for: #fbe3e1; --against: #e1ebf9; --new: #f7ecd6;
    color-scheme: light;
}
/* How the Lab is laid out depends on its own width, not on the window's. host.js knows the same limit. */
#frame { container: frame / inline-size; position: relative; background: var(--back); }
:host([data-mode=lesson]) #frame { border: 1px solid var(--line); border-radius: 12px; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
h1, h2, h3, p, ol, ul, dl, dd { margin: 0; padding: 0; }
canvas { display: block; }
a { color: var(--blue); }
:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; }
.words:focus { outline: none; }
.unseen { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
a.word { color: inherit; text-decoration: none; border-bottom: 1.5px dotted var(--red-text); cursor: help; }
a.word:hover, a.word[aria-expanded] { color: var(--red-text); }

button, select { min-height: 32px; padding: 4px 13px; border: 1px solid var(--line-strong); border-radius: 8px; background: var(--surface2); color: var(--text); font: 13px var(--ui); cursor: pointer; touch-action: manipulation; }
button:hover:not(:disabled), select:hover { background: var(--surface3); border-color: var(--muted); }
button:active:not(:disabled) { background: var(--line); }
button:disabled { opacity: .4; cursor: default; }
button.primary { background: var(--red-fill); border-color: var(--red); color: #fff; font-weight: 600; }
button.primary:hover:not(:disabled) { background: var(--red-hover); border-color: var(--red-hover); }
button.on, button[aria-pressed=true] { border-color: var(--red-text); background: var(--surface3); }
.small { padding: 4px 10px; }
.buttons, .row { display: flex; flex-wrap: wrap; gap: 8px; }
.buttons:empty { display: none; }
.kicker { display: flex; align-items: center; gap: 6px 14px; flex-wrap: wrap; font: 600 13px var(--ui); color: var(--text2); }
.panel { background: var(--surface); min-width: 0; min-height: 0; }
/* What the course points at. */
.spot { outline: 2px solid var(--amber) !important; outline-offset: 5px; border-radius: 6px; }
canvas.spot { outline-offset: -4px; }

#loading { display: grid; place-content: center; justify-items: center; gap: 12px; min-height: 420px; padding: 24px; text-align: center; }
/* It takes about the room of what comes next, so the page around it stays where it is. */
:host([data-mode=lesson]) #loading { min-height: 1200px; align-content: start; padding-top: 160px; }
#loading p { max-width: 460px; color: var(--text2); }

/* ---- the bar on top: the steps of a lesson, or the networks ---- */
#bar { display: flex; align-items: center; gap: 12px; padding: 8px 12px; border-bottom: 1px solid var(--line); }
#tabs { position: relative; flex: 1; min-width: 0; display: flex; align-items: center; gap: 4px; overflow-x: auto; scrollbar-width: none; }
#tabs::-webkit-scrollbar { display: none; }
#tabs a { flex: none; padding: 7px 13px; border-radius: 8px; color: var(--text2); text-decoration: none; white-space: nowrap; }
#tabs a:hover { color: var(--text); background: var(--surface); }
#tabs a.on { color: var(--text); background: var(--surface3); font-weight: 600; }
#tabs :focus-visible { outline-offset: -2px; }
.step { flex: none; min-width: 34px; padding: 4px; border-radius: 17px; min-height: 34px; }
.step.done { border-color: var(--green); color: var(--green); }
.step.done::after { content: " ✓"; }
button.step.on { background: var(--red-fill); border-color: var(--red-fill); color: #fff; font-weight: 600; }
.step-title { margin-left: 8px; overflow: hidden; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }

/* ---- the guide ---- */
.guide { display: flex; flex-direction: column; gap: 10px; padding: 14px 18px; border-left: 3px solid var(--tone, var(--blue)); }
.guide .kicker { display: block; }
.guide .teach { display: flex; gap: 18px; flex: 1; min-height: 0; }
.guide .words { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow-y: auto; max-width: 900px; }
.guide .words > * { flex: none; }
.guide .reading { flex: 0 1 auto; min-height: 56px; overflow-y: auto; }
.guide .reading:not(:has(.body:not([hidden], :empty))) { display: none; }
.guide h3 { margin: 7px 0 4px; font-size: 17px; line-height: 1.3; }
.guide .body { margin-bottom: 7px; color: var(--text2); white-space: pre-line; }
.guide .body:empty { display: none; }
.guide .task { padding-left: 20px; position: relative; color: var(--amber); font-weight: 600; }
.guide .task::before { content: "›"; position: absolute; left: 4px; }
.guide .task.done { color: var(--green); }
.guide .task.done::before { content: "✓"; left: 0; }
#carGuide .words { max-width: 1100px; }
.guide .curve { flex: none; width: 150px; height: 160px; }
.guide .words.tight { font-size: 13px; line-height: 1.38; }
.tight h3 { margin: 4px 0 2px; font-size: 16px; }
.tight .body { margin-bottom: 4px; }

/* ---- the lab ---- */
.network, .stage, .loss { display: flex; flex-direction: column; gap: 10px; padding: 14px; }
.network canvas, .loss canvas { flex: 1; width: 100%; min-height: 0; }
.key::before { content: ""; display: inline-block; width: 16px; height: 3px; margin-right: 6px; vertical-align: middle; background: var(--red); }
.key.subtracts::before { background: var(--blue); }
.key { text-transform: none; color: var(--muted); }
.network canvas { outline-offset: -2px; }
#lossPicture { touch-action: pan-y; cursor: crosshair; }
#lossLabel { margin-left: auto; text-transform: none; letter-spacing: 0; white-space: pre; color: var(--muted); }
.stage { gap: 10px; }
.tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; }
.tools:not(:has(> :not([hidden]))) { display: none; }
.tools button { min-height: 28px; padding: 2px 11px; }
#dotRed::before, #dotBlue::before { content: ""; display: inline-block; width: 9px; height: 9px; margin-right: 7px; border-radius: 50%; background: var(--red-text); }
#dotBlue::before { background: var(--blue-dot); }
#verdict { margin: -4px 0 -4px auto; text-transform: none; letter-spacing: 0; font: bold 14px var(--mono); color: var(--muted); }
#verdict[data-tone=Normal] { color: var(--green); }
#verdict[data-tone=Unusual] { color: var(--red-text); }
.view { flex: 1; min-height: 0; }
.view canvas { width: 100%; height: 100%; }
#hint { min-height: 1.4em; text-align: center; color: var(--muted); font-size: 13px; }
.digits { display: flex; align-items: center; justify-content: center; gap: 24px; container-type: size; }
.digits #pad { flex: none; --side: min(100cqh, 46cqw, 380px); width: var(--side); height: var(--side); touch-action: none; cursor: crosshair; }
.digits #digitBars { flex: 1; min-width: 0; max-width: 340px; height: min(100%, 300px); }

.text { display: flex; flex-direction: column; gap: 6px; overflow-y: auto; }
.text textarea { flex: none; width: 100%; padding: 8px 10px; border: 1px solid var(--line-strong); border-radius: 5px; background: var(--back); color: var(--text); font: 13px/1.4 var(--ui); resize: none; }
.text textarea:focus { outline: none; border-color: var(--amber); }
.text h3 { display: flex; justify-content: space-between; margin-top: 4px; color: var(--text2); font-size: 13px; font-weight: normal; }
#knows { color: var(--muted); font: 12px var(--mono); }
.guess { display: grid; grid-template-columns: 170px 1fr 44px; align-items: center; gap: 6px; width: 100%; min-height: 0; padding: 2px 0; border: 0; border-radius: 4px; background: none; color: var(--text2); font-size: 13px; text-align: left; }
.guess i { height: 14px; background: linear-gradient(var(--line-strong) 0 0) no-repeat 0 0 / calc(100% * var(--share)) 100% var(--surface3); }
.guess b { color: var(--muted); font: 12px var(--mono); text-align: right; }
.guess:first-child, .guess:first-child b { color: var(--text); }
.guess:first-child i { background-image: linear-gradient(var(--red-fill) 0 0); }
#guesses .guess { grid-template-columns: 124px 1fr 44px; padding: 5px 4px; }
.words-in-use { display: flex; flex-wrap: wrap; gap: 5px; min-height: 26px; }
.chip { padding: 1px 7px; border: 1px solid var(--red); border-radius: 4px; background: var(--for); font-size: 13px; }
.chip.against { border-color: var(--blue); background: var(--against); }
.chip.new { border-color: var(--amber); background: var(--new); color: var(--amber); }
.none { color: var(--muted); font-size: 13px; }
#truth { min-height: 1.5em; margin-top: 4px; color: var(--amber); font-size: 13px; }
#truth.right { color: var(--green); }
#untrained { margin-top: 6px; color: var(--text2); font-size: 13px; }
#check { display: block; font: 12px/1.45 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
#check, #fix { font-size: 12.5px; }
#causes h3:not(#decided h3) { color: var(--amber); }
.text #reportMap { flex: 1; min-height: 200px; }

.side { background: var(--back); }
.run .row, .story .row { flex-wrap: nowrap; }
.run .row button { flex: 1; }
#train { flex: 2; min-height: 36px; }
.run .row button { min-height: 36px; }
.stats { display: flex; gap: 4px 18px; flex-wrap: wrap; margin-top: 8px; font: 13px var(--mono); }
.stats div { display: flex; gap: 7px; }
.stats dt, #pace { color: var(--muted); }
.stats dt { font-family: var(--ui); }
.settings { display: grid; gap: 9px; }
.narrow { display: none; }
.slider { display: grid; grid-template-columns: 1fr auto; color: var(--text2); font-size: 13px; }
.slider output { font-family: var(--mono); color: var(--text); }
.slider input { grid-column: span 2; }
.line { display: flex; align-items: center; gap: 8px; color: var(--text2); font-size: 13px; }
.line > :first-child { flex: 1; }
.line select { width: 150px; }
.layer { display: flex; align-items: center; gap: 8px; padding: 2px 0 2px 8px; font: 13px var(--mono); }
.layer span { flex: 1; }
.layer button { min-width: 34px; min-height: 26px; padding: 0; }
.settings .line button { min-height: 28px; }
.card { min-height: 118px; padding: 9px 12px; border-left: 3px solid var(--red); border-radius: 0 6px 6px 0; background: var(--surface2); }
.card h2 { font: 12px var(--ui); color: var(--muted); }
.card h3 { margin: 3px 0; font-size: 14px; }
.card p { color: var(--text2); font-size: 13px; line-height: 1.4; }
.story { display: grid; align-content: start; gap: 9px; }
.story #walk { flex: 1; }
.story .small { min-width: 40px; font-size: 18px; line-height: 1; }
.weigh h2 { margin-bottom: 4px; font-size: 13px; }
#weights { overflow-y: auto; }
.weight { display: grid; grid-template-columns: 110px 1fr 62px; align-items: center; gap: 8px; height: 30px; padding: 0 6px; border-radius: 5px; }
.weight span { overflow: hidden; color: var(--text2); font: 12px var(--mono); text-overflow: ellipsis; white-space: nowrap; }
.weight.picked { background: var(--surface3); }
.weight input[type=text] { width: 100%; padding: 3px 5px; border: 1px solid transparent; border-radius: 4px; background: none; color: var(--text); font: 13px var(--mono); text-align: right; }
.weight input[type=text]:hover, .weight input[type=text]:focus { border-color: var(--line-strong); background: var(--back); }
.weigh .row { margin-top: 8px; }
.weigh .row button { flex: 1; }

input[type=range] { -webkit-appearance: none; appearance: none; width: 100%; height: 22px; margin: 0; background: none; cursor: pointer; touch-action: pan-y; }
input[type=range]::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: var(--fill, none), var(--line-strong); }
input[type=range]::-moz-range-track { height: 4px; border-radius: 2px; background: var(--fill, none), var(--line-strong); }
input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; margin-top: -5px; border: 0; border-radius: 50%; background: var(--text); }
input[type=range]::-moz-range-thumb { width: 14px; height: 14px; border: 0; border-radius: 50%; background: var(--text); }

/* ---- the car's cameras and maps ---- */
.so-far { display: flex; align-items: center; gap: 14px; padding: 0 16px; color: var(--muted); font-size: 13px; }
#pipeline { display: flex; flex-wrap: wrap; gap: 6px 26px; list-style: none; }
#pipeline li { position: relative; padding: 4px 14px; border: 1px solid var(--line-strong); border-radius: 6px; background: var(--surface2); color: var(--text); }
#pipeline li.new { border-color: var(--amber); color: var(--amber); }
#pipeline li:not(:last-child)::after { content: "→"; position: absolute; right: -21px; color: var(--muted); }
.pictures .panel { padding: 14px; }
.pictures .kicker { margin-bottom: 10px; }
.legend { margin-top: 8px; color: var(--text2); font-size: 13px; }
.road canvas { width: var(--side); height: calc(var(--side) + 54px); margin: 0 auto; }
.front canvas { width: 100%; max-width: 440px; aspect-ratio: 20 / 14; margin: 0 auto; }
.answers { width: 100%; margin-top: 12px; border-collapse: collapse; font-size: 13px; }
.answers th, .answers td { padding: 4px 6px; border-bottom: 1px solid var(--line); text-align: left; font-weight: normal; }
.answers thead th { color: var(--muted); }
.answers td { font-family: var(--mono); }
.answers .right { color: var(--green); }
.answers .wrong { color: var(--red-text); }
.facts p { margin-top: 10px; color: var(--text2); font-size: 13px; }
.score { display: flex; flex-wrap: wrap; justify-content: space-between; margin-bottom: 14px; font-size: 13px; }
.score .none { color: var(--muted); font-weight: normal; }
.bar { flex-basis: 100%; height: 9px; margin-top: 5px; background: linear-gradient(var(--tint, var(--line-strong)) 0 0) no-repeat 0 0 / calc(100% * var(--share)) 100% var(--back); }
.bar.before { --tint: var(--amber); }
.bar.after { --tint: var(--green); }

/* ---- windows ---- */
dialog { width: min(820px, calc(100vw - 24px)); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); padding: 0; border: 1px solid var(--line-strong); border-radius: 10px; background: var(--surface); color: var(--text); overflow-y: auto; }
dialog::backdrop { background: #000a; }
.sheet { padding: 0 20px 20px; }
.sheet > header { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 -20px 12px; padding: 14px 20px 12px; background: var(--surface); }
.sheet header h2 { font-size: 17px; }
#racePicture { width: 100%; height: 230px; margin: 14px 0 10px; }
.scroll { overflow-x: auto; }
#compareWindow table { width: 100%; border-collapse: collapse; font-size: 13px; }
#compareWindow th, #compareWindow td { padding: 6px 8px; border-bottom: 1px solid var(--line); text-align: left; font-weight: normal; }
#compareWindow thead th { color: var(--muted); vertical-align: bottom; }
#compareWindow tbody th::before { content: ""; display: inline-block; width: 14px; height: 4px; margin-right: 8px; vertical-align: middle; background: var(--lane); }
#compareWindow tbody tr { height: 34px; }
#raceTitle { margin: 14px 0 4px; font-size: 15px; }
#raceText { min-height: 110px; margin-bottom: 12px; color: var(--text2); white-space: pre-line; }
#helpWindow { width: min(660px, calc(100vw - 24px)); }
#helpWindow h3 { margin: 18px 0 5px; font-size: 15px; }
#helpWindow li, #helpWindow p, #helpWindow dd { color: var(--text2); }
#helpWindow ul { padding-left: 18px; }
#helpWindow li { margin-bottom: 4px; }
kbd { padding: 1px 6px; border: 1px solid var(--line-strong); border-radius: 4px; background: var(--back); font: 12px var(--mono); }

/* ---- wide: everything on one screen ---- */
@container frame (min-width: 1000px) {
    #lab, #car, #loading { --room: clamp(640px, 100dvh - 150px, 820px); height: var(--room); display: grid; gap: 8px; }
    :host([data-mode=free]) :is(#lab, #loading) { --room: max(620px, 100dvh - 108px); }
    #lab { grid-template: "network stage side" minmax(0, 1fr) "bottom bottom side" 246px / minmax(0, 53fr) minmax(0, 47fr) 340px; }
:host([data-mode=lesson]) #loading { min-height: 0; margin-bottom: 50px; padding-top: 24px; align-content: center; }
    .network { grid-area: network; }
    .stage { grid-area: stage; }
    .loss { grid-area: bottom; margin-right: 73%; }
    #lab .guide { grid-area: bottom; margin-left: calc(27% + 8px); }
    .side { grid-area: side; display: flex; flex-direction: column; gap: 14px; min-height: 0; overflow-y: auto; padding: 12px 14px 12px 6px; }
    .side > * { flex: none; }
    .weigh { flex: 1 0 190px; display: flex; flex-direction: column; min-height: 0; }
    #weights { flex: 1 1 0; min-height: 90px; }
    #news { display: none; }
    #car { grid-template-rows: auto minmax(0, 1fr) 232px; padding-top: 8px; }
    #car .guide { order: 4; }
    .pictures { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 8px; min-height: 0; }
    .pictures .panel { overflow-y: auto; }
    .pictures .road, .pictures .front { container-type: size; }
    .road canvas { --side: min(100cqw, 100cqh - 136px); }
    .front canvas { max-width: min(440px, (100cqh - 172px) * 1.43); }
}

/* ---- narrow: one column, the guide first, and the training buttons always in reach ---- */
@container frame (max-width: 999.98px) {
    button, select { min-height: 40px; }
    .tools button, .settings .line button, .layer button { min-height: 38px; }
    .layer button { min-width: 42px; }
    #lab, #car { display: grid; gap: 8px; }
    /* The training buttons share the grid with everything else and stick to the bottom of the screen. */
    #lab { grid-template-rows: repeat(7, auto) 98px; row-gap: 0; }
    #lab > :not(.side), .side > :not(.run) { margin-bottom: 8px; }
    .guide { scroll-margin-top: 8px; }
    .guide .words, .guide .reading { overflow: visible; }
    .side { display: contents; }
    #guide { grid-area: 1 / 1; } .stage { grid-area: 2 / 1; } .weigh { grid-area: 3 / 1; } .network { grid-area: 4 / 1; } .story { grid-area: 5 / 1; } .loss { grid-area: 6 / 1; } .settings { grid-area: 7 / 1; }
    .weigh, .story, .settings { padding: 14px; background: var(--surface); }
    .narrow { display: flex; }
    #weights { max-height: 212px; }
    .weight { height: 42px; grid-template-columns: 110px 1fr 78px; }
    .weight input[type=text] { font-size: 16px; }
    .weight input[type=range], .slider input { height: 34px; }
    input[type=range]::-webkit-slider-thumb { width: 22px; height: 22px; margin-top: -9px; }
    input[type=range]::-moz-range-thumb { width: 22px; height: 22px; }
    .network canvas { flex: none; height: clamp(280px, 78cqw, 420px); }
    .loss canvas { flex: none; height: 170px; }
    .view { flex: none; }
    #mapPicture { height: min(calc(100cqw - 28px), 420px); }
    #healthPicture { height: 380px; }
    .text textarea { font-size: 16px; }
    .text #reportMap { flex: none; height: 340px; }
    #guesses .guess { min-height: 38px; }
    .digits { height: min(46cqw, 300px); gap: 14px; }
    .run { position: sticky; bottom: 0; grid-area: 1 / 1 / -1 / -1; align-self: end; z-index: 4; padding: 8px 12px calc(8px + env(safe-area-inset-bottom)); border-top: 1px solid var(--line-strong); background: var(--back); }
    .run .row { max-width: 560px; margin: 0 auto; }
    .run .row button { min-height: 44px; }
    .stats { justify-content: center; gap: 2px 14px; margin: 6px 0 0; font-size: 12px; }
    #news { position: absolute; left: 50%; bottom: calc(100% + 10px); translate: -50%; min-height: 38px; border-color: var(--amber); border-radius: 20px; background: var(--surface3); color: var(--amber); white-space: nowrap; box-shadow: 0 6px 18px #000a; }
    #car { padding-top: 10px; }
    .so-far { align-items: baseline; padding: 0 14px; }
    .so-far > span { display: none; }
    #pipeline { gap: 6px 22px; }
    #pipeline li { padding: 2px 9px; font-size: 12px; }
    #pipeline li:not(:last-child)::after { right: -18px; }
    .pictures { display: grid; gap: 8px; }
    .pictures .road { container-type: inline-size; }
    .road canvas { --side: min(100cqw, 460px); }
    #car { padding-bottom: calc(20px + env(safe-area-inset-bottom)); }
}
@container frame (min-width: 720px) and (max-width: 999.98px) {
    #lab, .pictures { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
    #guide { grid-area: 1 / 1 / 2 / -1; } .stage { grid-area: 2 / 1; } .network { grid-area: 2 / 2; } .weigh { grid-area: 3 / 1; } .story { grid-area: 3 / 2; } .loss { grid-area: 4 / 1; } .settings { grid-area: 4 / 2; }
    #mapPicture { height: min(calc(50cqw - 32px), 420px); }
    .network canvas { flex: 1; min-height: 300px; height: auto; }
    .loss canvas { flex: 1; min-height: 170px; height: auto; }
    .digits { height: min(23cqw, 240px); }
}
@container frame (max-width: 560px) {
    .guide { padding: 12px 14px; }
    .guide .teach { flex-direction: column; gap: 10px; }
    .guide .curve { width: 100%; }
    .guess { grid-template-columns: 150px 1fr 40px; }
    .step-title { display: none; }
}
/* The windows are as wide as the screen allows, wherever the Lab is. */
@media (max-width: 560px) {
    #compareWindow table, #compareWindow thead, #compareWindow tbody { display: block; }
    #compareWindow tr { display: grid; grid-template-columns: 1.9fr 1fr 1.3fr 1fr; align-items: end; padding: 7px 0; border-bottom: 1px solid var(--line); }
    #compareWindow tbody tr { height: auto; min-height: 58px; align-items: baseline; }
    #compareWindow th, #compareWindow td { padding: 1px 4px; border: 0; }
    #compareWindow td:last-child { grid-column: 1 / -1; padding-left: 26px; color: var(--text2); }
    #compareWindow thead th:last-child { display: none; }
    #racePicture { height: 180px; }
    .sheet { padding: 0 14px 16px; }
    .sheet > header { margin: 0 -14px 12px; padding: 12px 14px; }
}
/* Short windows, such as a laptop: the same things, closer together. */
@media (max-height: 900px) { @container frame (min-width: 1000px) {
    .side { gap: 9px; padding-block: 9px; }
    .settings, .story { gap: 5px; }
    .settings button, .settings select, .story button, .weigh .row button { min-height: 28px; padding-block: 2px; }
    .settings .layer { padding-block: 0; }
    .settings .layer button { min-height: 24px; }
    .settings input[type=range] { height: 18px; }
    .card { min-height: 104px; padding-block: 6px; }
    .weigh { flex-basis: 128px; }
    .weigh .row { margin-top: 5px; }
    #weights { min-height: 60px; }
    .weight { height: 27px; }
    .stage { gap: 7px; }
    .text { gap: 3px; }
    .text textarea { padding-block: 5px; }
    #report { height: 66px; }
    .text h3 { margin-top: 1px; }
    #truth { margin-top: 0; }
    #guesses .guess { padding-block: 3px; }
    .guess i { height: 12px; }
} }
`;
