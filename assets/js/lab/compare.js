// The window that compares settings: each one trains from five random starts, side by side.
'use strict';

const compare = { by: null, race: null, lanes: [], finished: true, choice: null, current: -1, picture: null };
const laneColors = () => [ink.blue, ink.amber, ink.green, ink.redText, ink.violet];
const laneNames = ['blue', 'amber', 'green', 'red-text', 'violet'];
const compareTabs = { Change: 'Your change', Activation: 'Activation', LearningRate: 'Learning rate', Size: 'Network size' };

function setUpCompare() {
    compare.picture = new Picture($('racePicture'), g => drawRace(g));
    $('compareTabs').replaceChildren(...Object.entries(compareTabs).map(([by, text]) => make('button', { type: 'button', 'data-by': by, onclick: () => startRace(by) }, text)));
    $('useChoice').onclick = () => {
        const { by, choice } = compare;
        $('compareWindow').close();
        if (by === 'Change') undoChange(); else useChoice(choice);
    };
    $('compareWindow').addEventListener('close', () => { compare.race = null; compare.finished = true; if (compare.address) leaveCompareAddress(); compare.address = false; });
}

function raceLanes(by) {
    const now = { hidden: lab.hidden, activation: lab.net.activation, rate: lab.net.rate };
    switch (by) {
        // The settings before the latest change against the ones after it.
        case 'Change': return [{ ...lab.change.before, label: 'before' }, { ...now, label: 'with your change' }];
        case 'Activation': return ['Sigmoid', 'tanh', 'ReLU', 'Leaky ReLU', 'GELU'].map(activation => ({ ...now, activation, label: activation }));
        case 'LearningRate': return [...new Set([0.1, 1, 10].map(f => +clamp(now.rate * f, 0.001, 5).toPrecision(6)))].map(rate => ({ ...now, rate, label: `rate ${short(rate)}` }));
        case 'Size': return lab.about.sizes.map(hidden => ({ ...now, hidden, label: hidden.length ? `${hidden.join('+')} neuron${hidden.join() === '1' ? '' : 's'}` : 'no hidden layer' }));
    }
}

function showCompare(by) {
    stopTraining();
    stopWalk();
    if (!lab.data) { setNote('Nothing to compare yet', 'Add some red and blue dots first.'); return; }
    setText($('compareTitle'), `Compare settings: ${lab.about.title}`);
    $('compareTabs').querySelector('[data-by=Change]').hidden = !lab.change || sameSetup(lab.change.before, getSetup());
    if (!$('compareWindow').open) $('compareWindow').showModal();
    startRace(by || (lab.hidden.length ? 'Activation' : 'LearningRate'));
}

function startRace(by) {
    Object.assign(compare, { by, finished: false, choice: null, current: -1, frame: 0, lanes: [], epochs: lab.about.raceEpochs });
    $('useChoice').hidden = true;
    for (const b of $('compareTabs').children) { b.classList.toggle('on', b.dataset.by === by); b.setAttribute('aria-pressed', b.dataset.by === by); }
    setText($('raceText'), 'Each setting starts five times from different random weights, because one start can be lucky or unlucky. The lines show the middle one. Everything else stays as you set it.');
    setText($('goalTitle'), `${share(lab.about.goal ?? 0.9)} less error by`);
    setText($('scoreTitle'), lab.test ? 'Unseen right' : lab.about.score ? 'Right' : 'Error gone');
    if (by === 'Activation' && !lab.hidden.length) {
        Object.assign(compare, { race: null, finished: true });
        setText($('raceTitle'), 'Nothing to compare');
        setText($('raceText'), 'The activation belongs to hidden neurons, and this network has none. Add a hidden layer first.');
        showLanes();
        return;
    }
    compare.lanes = raceLanes(by);
    compare.race = engine.NewRace(lab.data, compare.epochs);
    for (const l of compare.lanes) engine.AddLane(compare.race, [lab.net.sizes[0], ...l.hidden, lab.net.sizes[lab.net.layerCount]], l.activation, lab.about.output, l.rate);
    // The settings in use are marked, except where the labels already say it.
    if (by !== 'Change') compare.current = compare.lanes.findIndex(l => sameSetup(l, getSetup()));
    setText($('raceTitle'), 'Training 0%');
    showLanes();
}

function compareFrame() {
    const { race } = compare;
    if (!race || compare.finished) return;
    const finished = engine.RunRace(race, 24);
    if (!finished && ++compare.frame % 4) return;
    compare.lanes.forEach((l, i) => { l.curve = engine.LaneCurve(race, i); });
    if (!finished) { setText($('raceTitle'), `Training ${Math.floor(100 * engine.RaceProgress(race))}%`); compare.picture.redraw(); compare.guess ||= raceGuess(); return; }
    compare.finished = lab.compared = true;
    compare.lanes.forEach((l, i) => {
        const net = new Net(engine.LaneNetwork(race, i), [lab.net.sizes[0], ...l.hidden, lab.net.sizes[lab.net.layerCount]], l.activation, lab.about.output, l.rate);
        const advice = getAdvice(net, lab.data), limit = (1 - (lab.about.goal ?? 0.9)) * advice.checkup.guessLoss;
        l.learned = clamp(advice.learned || 0, 0, 1);
        l.accuracy = net.accuracy(lab.test || lab.data);
        // The first epoch at which enough of the error was gone. 0 means never.
        l.readyAt = l.curve.findIndex(v => v <= limit) + 1;
        l.worked = engine.LaneEnds(race, i).filter(v => v <= limit).length;
        l.verdict = advice.title;
    });
    setText($('raceTitle'), 'What this shows');
    setText($('raceText'), raceStory());
    // The quickest one that isn't in use yet can be taken over with one click.
    const best = winners()[0];
    if (best && !sameSetup(best, getSetup())) {
        compare.choice = best;
        setText($('useChoice'), compare.by === 'Change' ? 'Go back to before' : `Use ${best.label}`);
        $('useChoice').hidden = false;
    }
    showLanes();
    announce('The comparison is finished.');
}

const raceGuess = () => lab.net.checkup(lab.data, 2000).guessLoss;
const winners = () => compare.lanes.filter(l => l.readyAt && l.worked * 2 > 5).sort((a, b) => a.readyAt - b.readyAt);

function showLanes() {
    compare.guess = lab.data && raceGuess();
    $('lanes').replaceChildren(...compare.lanes.map((l, i) => {
        const done = l.verdict != null, score = share(lab.about.score ? l.accuracy : l.learned);
        const cells = [`${l.label}${i === compare.current ? ' (now)' : ''}`, done ? score : '', done ? l.readyAt ? `epoch ${whole(l.readyAt)}` : 'not yet' : '', done ? `${l.worked} of 5` : '', l.verdict || ''];
        const row = make('tr', {}, ...cells.map((text, k) => make(k ? 'td' : 'th', k ? {} : { scope: 'row' }, text)));
        row.style.setProperty('--lane', `var(--${laneNames[i % laneNames.length]})`);
        return row;
    }));
    compare.picture.redraw();
}

function drawRace(g) {
    const w = compare.picture.width, h = compare.picture.height - 20, top = 1.25, down = v => h - 3 - clamp(v, 0, top) / top * (h - 6);
    box(g, 0, 0, w, h, ink.back);
    stroke(g, [[0, down(1)], [w, down(1)]], ink.muted, 1, [5, 4]);
    write(g, 'always guessing the average', font.small, ink.muted, w - 6, down(1) - 9, { align: 'right' });
    compare.lanes.forEach((l, k) => {
        const curve = l.curve || [], end = curve.findIndex(Number.isNaN), count = end < 0 ? curve.length : end;
        if (count < 2) return;
        const points = Math.min(count, Math.max(2, Math.floor(w / 2)));
        stroke(g, Array.from({ length: points }, (_, i) => { const e = Math.floor(i * (count - 1) / (points - 1)); return [w * e / Math.max(1, compare.epochs - 1), down(curve[e] / compare.guess)]; }), laneColors()[k % laneNames.length], 2.2);
    });
    write(g, 'epoch 1', font.small, ink.muted, 0, h + 12);
    write(g, `epoch ${whole(compare.epochs)}`, font.small, ink.muted, w, h + 12, { align: 'right' });
}

/** "ReLU", "ReLU and GELU" or "tanh, ReLU and GELU". */
const namesOf = lanes => lanes.map(l => l.label).join(', ').replace(/, ([^,]*)$/, ' and $1');

/** First what happened here, from the results. Then why, which holds in general. */
function raceStory() {
    const { by, lanes } = compare;
    if (by === 'Change') {
        const [a, b] = lanes, epochs = l => plural(l.readyAt, 'epoch');
        let story;
        if (a.readyAt && b.readyAt) story = `${b.readyAt < a.readyAt / 1.3 ? 'Your change helped here: it got there sooner' : b.readyAt > a.readyAt * 1.3 ? 'Your change slowed it down here: it got there later' : 'Your change made little difference to the speed'}, after ${epochs(b)}, against ${whole(a.readyAt)} before.`;
        else if (b.readyAt) story = `Your change made the difference: it got there after ${epochs(b)}, and the old settings didn't in this time.`;
        else if (a.readyAt) story = `Your change hurt here: it didn't get there in this time, and the old settings did after ${epochs(a)}.`;
        else story = `Neither got there in this time. The old settings removed ${share(a.learned)} of the error, and yours ${share(b.learned)}.`;
        return `${story} It worked from ${b.worked} of 5 random starts, against ${a.worked} before.\n\nWhy: ${lab.change.why}`;
    }
    const best = winners(), failed = lanes.filter(l => !l.readyAt), risky = lanes.filter(l => l.readyAt && l.worked < 5);
    const story = [!best.length ? 'None of these got there reliably in the time given.'
        : best[1] && best[1].readyAt <= best[0].readyAt * 1.3 ? `${best[0].label} and ${best[1].label} were about equally quick here.` : `${best[0].label} got there first here, after ${plural(best[0].readyAt, 'epoch')}.`];
    if (failed.length && best.length) story.push(`${namesOf(failed)} didn't get there in time.`);
    if (risky.length === 1) story.push(`${risky[0].label} worked from only ${risky[0].worked} of 5 random starts, so it depends on luck.`);
    if (risky.length > 1) story.push(`${namesOf(risky)} didn't work from all 5 random starts, so they depend on luck.`);
    const why = {
        Activation: () => 'Sigmoid passes on at most a quarter of each correction, and that shrinks with every layer. The others pass on up to all of it or slightly more, so they usually learn sooner. ReLU neurons can fall silent for good, which is why it sometimes depends on the start. Leaky ReLU and GELU avoid that, but an unlucky start can slow them down too. Small gaps between the lines are often just luck.',
        LearningRate: () => 'The learning rate is the size of each step. Small steps are safe but slow. Bigger ones are faster until they start stepping over the answer. The right size depends on the problem, so people try a few, as you just did.',
        Size: () => lab.name === 'Health' ? 'The middle layer is a narrow gate. With one neuron there, too little gets through to rebuild six readings. The sample was made from two hidden causes, how busy the server is and how much disk it uses, so two neurons are enough.'
            : lab.name === 'Fault' || lab.name === 'Words' ? 'Two neurons are a narrow gate: everything has to squeeze through two numbers, and too much gets lost. Without a hidden layer there is no gate, and every word simply votes for the answers it goes with. That already works well here. Look at the unseen score too, not only at the speed.'
            : best[0]?.label === 'no hidden layer' ? 'Bigger is not always better. This problem can be solved by adding up the inputs with the right weights, so hidden layers add work and gain little.'
                : 'Each hidden neuron adds a bend to what the network can draw. Too few can\'t make the shape, however long you train. Extra ones cost time and make it easier to memorize, so aim for just enough.'
    }[by]();
    // Sentences can start with a label such as "rate 0.1".
    return `${story.map(capital).join(' ')}\n\nWhy: ${why}`;
}

/** Takes over the winner of a comparison, with fresh weights as in the comparison. */
function useChoice({ hidden, activation, rate, label }) {
    const before = getSetup();
    useSetup({ hidden, activation, rate });
    showChange('Compare', before, `You are now using ${label}`, `It got there first in the comparison. The network starts again from new random weights: ${layersText(hidden)}, ${activation}, learning rate ${rate}.`, 'The winner on this problem may lose on another one. That is why people compare instead of trusting a rule.');
}
