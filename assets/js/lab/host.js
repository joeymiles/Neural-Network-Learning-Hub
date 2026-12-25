// Puts the Lab on a page and starts its engine. There is one Lab, and it moves to wherever it is needed:
//   { lesson: 5, step: 2 }          the steps of a lesson, at one of them or where the reader left off
//   { name: 'XOR', compare: true }  one of the networks to explore, with Compare settings open or not
'use strict';

const isNarrow = () => $('frame').clientWidth < 1000;
const smooth = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
const networkNamed = slug => Object.keys(networks).find(name => networks[name].slug === slug);
/** Tells people who use a screen reader what they would otherwise have to see. */
const announce = text => { $('announce').textContent = text; };
/** Text with the words from the glossary linked. */
function setLinked(e, text) {
    if (e.dataset.text === text) return;
    e.dataset.text = e.textContent = text;
    mark(e, lab.course ? lab.course.lesson : 0);
}

let labPlace = null, labState = 'new', checkNews;

/** Puts the Lab into a box on the page. The engine is a few megabytes, so in a lesson it waits until the reader gets near. */
function mountLab(box, place) {
    const { host } = shadow;
    host.dataset.mode = place.lesson ? 'lesson' : 'free';
    box.append(host);
    styleLab();
    labPlace = place;
    if (labState === 'ready') { showPlace(); box.style.minHeight = ''; return; }
    if (!place.lesson || place.step != null) { startLab(); return; }
    const near = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { near.disconnect(); startLab(); } }, { root: main, rootMargin: '800px 0px' });
    near.observe(host);
}

function unmountLab() {
    labPlace = null;
    if (labState !== 'ready') return;
    stopTraining();
    stopWalk();
    lab.writing = 0;
    closeCar();
    for (const d of shadow.querySelectorAll('dialog[open]')) { compare.address = false; d.close(); }
}

function styleLab() {
    if (labState !== 'new') return;
    labState = 'styled';
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(labStyles);
    shadow.adoptedStyleSheets = [sheet];
    shadow.innerHTML = labMarkup;
}

async function startLab() {
    if (labState !== 'styled') return;
    labState = 'starting';
    try { await startEngine(); }
    catch (problem) {
        console.error(problem);
        labState = 'failed';
        $('loading').replaceChildren(make('h2', {}, 'The Lab could not start'), make('p', {}, 'It needs a current version of Chrome, Edge, Firefox or Safari, and a working connection for the first visit. The rest of the page works without it.'),
            make('button', { type: 'button', class: 'primary', onclick: () => location.reload() }, 'Reload the page'));
        return;
    }
    setUpLab();
    setUpCompare();
    setUpCar();
    $('help').onclick = () => $('helpWindow').showModal();
    for (const d of shadow.querySelectorAll('dialog')) {
        d.querySelector('.close').onclick = () => d.close();
        d.addEventListener('click', e => { if (e.target === d) d.close(); });
    }
    document.addEventListener('keydown', pressKey);
    checkNews = watchGuide();
    openNetwork('Neuron');
    labState = 'ready';
    $('loading').remove();
    $('bar').hidden = false;
    if (labPlace) { showPlace(); shadow.host.parentNode.style.minHeight = ''; }
    showTopButton();
    requestAnimationFrame(frameLab);
}

/** Shows what the page asks for. A network that is still the same keeps what it has learned. */
function showPlace() {
    const { lesson, step, name, compare: comparing } = labPlace;
    if (lesson) {
        lab.free = false;
        const { course } = lab;
        if (course && course.lesson === lesson && (step == null || step === course.step)) { if (courseStep().look) { car.open = true; car.last = performance.now(); } return; }
        openStep(lesson, step ?? keptStep(lesson));
        return;
    }
    const same = lab.name === name && (lab.free || lab.keep);
    closeSteps();
    Object.assign(lab, { free: true, keep: false });
    $('car').hidden = true;
    $('lab').hidden = false;
    $('tabs').setAttribute('aria-label', 'Networks');
    $('tabs').replaceChildren(...Object.entries(networks).map(([key, l]) => make('a', { href: `#/lab/${l.slug}`, title: l.kind, class: key === name ? 'on' : '', 'aria-current': key === name ? 'page' : null }, l.tab)));
    const on = $('tabs').querySelector('.on');
    $('tabs').scrollLeft = on.offsetLeft - ($('tabs').clientWidth - on.offsetWidth) / 2;
    if (!same) openNetwork(name); else showGuide();
    if (comparing) { showCompare(); compare.address = true; }
}

function frameLab(now) {
    requestAnimationFrame(frameLab);
    if (document.hidden || !labPlace) return;
    if (car.open) { carFrame(now); return; }
    compareFrame();
    labFrame(now);
    checkNews();
}

/** On its own page the Lab takes the keys. In a lesson it only does while the reader is working in it. */
function pressKey(e) {
    const at = e.composedPath()[0], inside = shadow.contains(at);
    if (!labPlace || e.ctrlKey || e.metaKey || e.altKey || shadow.querySelector('dialog[open]') || $('lab').hidden || !inside && (labPlace.lesson || at !== document.body && at !== main)) return;
    if (at.closest('input[type=text], textarea, select')) return;
    if (e.key === 'Escape') { stopWalk(); stopTraining(); }
    else if (e.key === ' ' && !at.closest('button, a')) { e.preventDefault(); trainOnce(); }
    else if (e.key.toLowerCase() === 'r' && !e.repeat) startFresh();
}

/** Brings the top of the Lab back into view when a new step starts there. */
function showTop() {
    const top = shadow.host.getBoundingClientRect().top - main.getBoundingClientRect().top;
    if (top < 0 || top > main.clientHeight / 2) main.scrollTop += top - 12;
}

/** On a small screen the guide can be out of view. Then a button above the controls says that it has news. */
function watchGuide() {
    let seen = true, last = '';
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) $('news').hidden = true; }, { threshold: 0.35 }).observe($('guide'));
    $('news').onclick = () => { $('news').hidden = true; $('guide').scrollIntoView({ behavior: smooth(), block: 'start' }); };
    return () => {
        const done = guide.task.classList.contains('done'), now = `${guide.title.textContent}|${done}`;
        if (now === last) return;
        last = now;
        setText($('news'), done && lab.course ? 'Step done. Read what happened' : 'New in the guide. Show it');
        $('news').hidden = seen || !isNarrow();
    };
}

// The site takes no files. Without this, a file dropped on the page would open in its place.
for (const event of ['dragover', 'drop']) {
    addEventListener(event, e => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'none'; } });
}
