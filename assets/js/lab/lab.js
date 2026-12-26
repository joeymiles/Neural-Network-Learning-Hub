// The network on screen, its settings, and its training.
'use strict';

const lab = {
    name: null, about: null, net: null, data: null, test: null, hidden: [], sample: 0, values: null, dots: [], pattern: 'Circle',
    running: false, owed: 0, last: 0, slow: 0, coachAt: 0, readingAt: 0, courseAt: 0, frame: 0, pace: 0, walk: null, walkAt: 0,
    change: null, course: null, seen: {}, compared: false, spot: null, stepEpoch: 0, advice: null, heard: null,
    own: null, edited: null, bestUnseen: null, unseen: 0, shown: null
};
const speeds = [1, 3, 10, 30, 100, 300, 1000, Infinity];
const rates = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5];
const activationNotes = {
    Sigmoid: 'Squeezes any sum into 0 to 1. That suits a final yes or no. Between layers it learns slowly, because even at its steepest it passes on only a quarter of each correction.',
    tanh: 'Squeezes any sum into -1 to 1. In the middle it is four times as steep as sigmoid, so corrections get through better and it usually learns faster.',
    ReLU: 'Says 0 for any sum below zero and passes the rest on unchanged. Simple, quick and common in large networks. A neuron that is always below zero stops learning.',
    'Leaky ReLU': 'Like ReLU, but it lets 1% of a sum below zero through. So there is always a small slope, and no neuron can fall silent for good.',
    GELU: 'Like ReLU with a soft corner and a small dip below zero. Language models such as BERT and GPT-2 use it.'
};
let netView, lossView, views, digitBars, guide, weightList;

function setUpLab() {
    netView = new NetworkView($('networkPicture'));
    lossView = new LossView($('lossPicture'), $('lossLabel'));
    views = { Map: new AnswerMap($('mapPicture')), Digits: new PadView($('pad')), Health: new HealthView($('healthPicture')), Reports: new ReportMap($('reportMap')) };
    digitBars = new DigitBars($('digitBars'));
    guide = new Guide($('guide'));
    weightList = new WeightList($('weights'));

    $('train').onclick = () => lab.running ? stopTraining() : startTraining();
    $('step').onclick = trainOnce;
    $('reset').onclick = startFresh;

    $('speed').oninput = () => {
        showSliders();
        setNote('Speed', 'This only sets how fast you watch. It doesn\'t change what the network learns.');
    };
    $('rate').oninput = () => {
        const before = getSetup();
        lab.net.rate = rates[$('rate').value];
        showSliders();
        setNote(`Learning rate ${lab.net.rate}`, 'This sets how far each correction moves the weights. Too small and learning takes forever. Too big and it steps over the answer. It works from the next epoch on.');
        showRateChange(before);
    };
    $('activation').onchange = () => {
        const before = getSetup(), name = $('activation').value;
        lab.net.activation = name;
        lab.edited = { epoch: lab.net.epoch, what: 'activation' };
        lab.seen.activation = true;
        updateEverything();
        setNote(name, lab.hidden.length ? activationNotes[name] : 'This curve is for hidden neurons, and this network has none yet. Add a layer to see it at work.');
        showActivationChange(before);
    };
    $('addLayer').onclick = () => setHiddenLayers([...lab.hidden, 4], 'Added a layer', 'It starts with random weights, so the answers change until you train again.');
    $('dropLayer').onclick = () => setHiddenLayers(lab.hidden.slice(0, -1), 'Removed a layer', 'Fewer layers can only draw simpler shapes.');
    $('compare').onclick = () => showCompare();
    $('walk').onclick = () => lab.walk ? stopWalk() : startWalk();
    $('previous').onclick = () => moveSample(-1);
    $('next').onclick = () => moveSample(1);
    $('randomize').onclick = () => editNeuron(true);
    $('clearBias').onclick = () => editNeuron(false);
    $('dotRed').onclick = () => pickDot(1);
    $('dotBlue').onclick = () => pickDot(0);

    netView.onNode = (l, i) => { stopWalk(); selectNeuron(Math.max(1, l), l ? i : Math.min(i, lab.net.sizes[1] - 1)); setNote(capital(neuronName(l, i)), neuronNote(l, i)); };
    netView.onEdge = (l, i, from) => {
        stopWalk();
        selectNeuron(l, i);
        lab.seen.edge = true;
        weightList.select(lab.shown ? lab.shown.indexOf(from) : from, true);
        setNote('This connection', weightNote(l, i, from));
    };
    netView.tipFor = (l, i, from) => from != null ? weightNote(l, i, from) : neuronNote(l, i);
    weightList.onSelect = i => setNote('This weight', weightNote(netView.layer, netView.index, lab.shown ? lab.shown[i] : i));
    weightList.onChange = (i, value) => {
        if (lab.shown) i = lab.shown[i];
        const { layer, index } = netView, before = editStart();
        lab.net.setWeight(layer - 1, index, i, value);
        updateSample();
        updateLessonView(true);
        updateStats();
        if (!lab.course || courseStep().curve) updateCurve();
        setNote('This weight', weightNote(layer, index, i));
        showWeightChange(before);
    };
    views.Map.onDot = (x, y, color) => {
        setDots([...lab.dots, [x, y, color]]);
        lab.edited = { epoch: lab.net.epoch, what: 'dots' };
        updateSample();
        updateLessonView();
        updateStats();
        lab.change = null;
        updateCoach(true);
    };
    for (const id of ['report', 'sentence']) $(id).addEventListener('input', () => { lab.writing = 0; stopWalk(); showText(); });
    views.Digits.onDraw = () => { updateSample(); digitBars.set(answer(), lab.net.trained); if (!lab.course || courseStep().curve) updateCurve(); };
}

function pickDot(color) {
    views.Map.color = color;
    $('dotRed').setAttribute('aria-pressed', !!color);
    $('dotBlue').setAttribute('aria-pressed', !color);
}

// ---- state -------------------------------------------------------------------

function setNote(heading, text) { setText($('noteTitle'), heading); setText($('noteText'), text); }

function showSliders() {
    const speed = speeds[$('speed').value], text = speed === Infinity ? 'as fast as it can' : whole(speed);
    setText($('speedValue'), text);
    $('speed').setAttribute('aria-valuetext', text);
    const at = rates.reduce((best, r, i) => Math.abs(Math.log(r / lab.net.rate)) < Math.abs(Math.log(rates[best] / lab.net.rate)) ? i : best, 0);
    $('rate').value = at;
    setText($('rateValue'), String(lab.net.rate));
    $('rate').setAttribute('aria-valuetext', String(lab.net.rate));
    for (const s of [$('speed'), $('rate')]) s.style.setProperty('--fill', `linear-gradient(90deg, var(--red) ${100 * s.value / s.max}%, transparent 0)`);
}

function setSpeed(value) { $('speed').value = speeds.indexOf(value); showSliders(); }

function updateSample() {
    lab.values = lab.net.values(sampleInput());
    netView.values = lab.values;
    netView.redraw();
}

function updateStats() {
    const { net, data, about: lesson } = lab;
    setText($('epoch'), whole(net.epoch));
    setText($('pace'), lab.running && lab.pace ? `${whole(lab.pace)}/s` : '');
    const loss = data && net.loss(data);
    setText($('loss'), data ? formatLoss(loss) : '-');
    // After an edit by hand, the line in the graph no longer ends where the network is.
    lossView.setNow(data && handEdited() && Math.abs(loss - lastLoss()) > Math.max(0.00005, 0.01 * lastLoss()) ? loss : null);
    $('scoreRow').hidden = !(lesson.score && data);
    if (lesson.score && data) { setText($('scoreName'), lesson.score); setText($('score'), `${(Math.floor(net.accuracy(lab.test || data) * 1000 + 1e-6) / 10).toFixed(1)}%`); }
}

function updateWeights() {
    if (weightList.busy) return;
    if (netView.layer === 1 && lab.about.onlyActive) {
        // With an input for every word, only the ones that are on matter now. The bias goes last.
        const { index } = netView, all = lab.net.neuronWeights(0, index), size = lab.net.sizes[0];
        lab.shown = [...lab.values[0].map((_, i) => i).filter(i => lab.values[0][i]), size];
        weightList.set(lab.shown.map(i => i === size ? 'bias' : lab.about.inputNames[i]), lab.shown.map(i => all[i]));
        setText($('weightsTitle'), lab.net.layerCount === 1 ? `Weights into '${lab.about.outputNames[index]}'` : `Weights into H1.${index + 1}, for the words in use`);
        return;
    }
    lab.shown = null;
    const { layer, index } = netView, names = Array.from({ length: lab.net.sizes[layer - 1] }, (_, i) =>
        layer > 1 ? `H${layer - 1}.${i + 1}` : lab.about.inputNames?.[i] ?? `px ${Math.floor(i / 8) + 1},${i % 8 + 1}`);
    weightList.set([...names, 'bias'], lab.net.neuronWeights(layer - 1, index));
    setText($('weightsTitle'), layer === lab.net.layerCount ? `Weights into ${neuronName(layer, index)}` : `Weights into H${layer}.${index + 1} (layer ${layer}, neuron ${index + 1})`);
}

function updateEverything() {
    // Each step below runs the network, so the sample goes first: its values are the ones on show.
    updateSample();
    updateLessonView(true);
    updateStats();
    updateWeights();
    lossView.follow(lab.net);
    if (!lab.course) updateCurve();
}

function selectNeuron(layer, index) {
    Object.assign(netView, { layer, index });
    weightList.names = '';
    updateWeights();
    if (!lab.course || courseStep().curve) updateCurve();
    netView.redraw();
}

function newNetwork() {
    const { about: lesson } = lab;
    return Net.make([lesson.inputNames?.length ?? 64, ...lab.hidden, lesson.outputNames.length], $('activation').value, lesson.output, lab.net?.rate ?? lesson.rate);
}

function useNetwork(net) {
    stopWalk();
    if (lab.net !== net) lab.edited = null;
    lab.net = net;
    netView.connect(net, lab.about);
    $('activation').value = net.activation;
    showSliders();
    $('layers').replaceChildren(...lab.hidden.map((n, i) => make('div', { class: 'layer' }, make('span', {}, `Layer ${i + 1}: ${plural(n, 'neuron')}`),
        make('button', { type: 'button', class: 'small', disabled: n <= 1, 'aria-label': `Remove a neuron from layer ${i + 1}`, onclick: () => setNeurons(i, -1) }, '−'),
        make('button', { type: 'button', class: 'small', disabled: n >= 32, 'aria-label': `Add a neuron to layer ${i + 1}`, onclick: () => setNeurons(i, 1) }, '+'))));
    $('addLayer').disabled = lab.hidden.length >= 3;
    $('dropLayer').disabled = !lab.hidden.length;
    lab.bestUnseen = null;
    lab.freshMap = true;
    views.Health.limit = 0;
    views.Health.clear();
    Object.assign(netView, { layer: 1, index: 0 });
    weightList.names = '';
    updateEverything();
    updateCoach(true);
}

function resetNetwork() {
    lab.change = null;
    stopTraining();
    lossView.keepAsEarlier();
    useNetwork(newNetwork());
}

function startFresh() {
    resetNetwork();
    setNote('Fresh start', `New random weights. The network knows nothing again.${lossView.earlier ? ' The gray line in the graph is the run before.' : ''}`);
}

function setHiddenLayers(hidden, heading, text) {
    // A new shape means a new network, so its graph starts over and the old line stays as the gray one.
    const focus = shadow.activeElement?.getAttribute('aria-label');
    stopTraining();
    const before = getSetup(), old = lab.net;
    lossView.keepAsEarlier();
    lab.hidden = hidden;
    const net = newNetwork();
    net.copyOverlap(old);
    useNetwork(net);
    if (focus) [...$('layers').querySelectorAll('button')].find(b => b.getAttribute('aria-label') === focus)?.focus();
    setNote(heading, text);
    if (before.hidden.length !== hidden.length) showLayerChange(before);
    else hidden.forEach((n, i) => { if (n !== before.hidden[i]) showNeuronChange(before, i, n - before.hidden[i]); });
}

function setNeurons(layer, by) {
    const hidden = lab.hidden.map((n, i) => i === layer ? n + by : n);
    if (by > 0) setHiddenLayers(hidden, 'Added a neuron', 'Nothing listens to it yet, so the answers are the same as before. Train to put it to work.');
    else setHiddenLayers(hidden, 'Removed a neuron', 'What is left keeps its weights, but may need more training to make up for it.');
}

function openNetwork(name) {
    lab.change = null;
    stopTraining();
    clearSpot();
    const lesson = networks[name];
    Object.assign(lab, { name, about: lesson, hidden: [...lesson.hidden], pattern: 'Circle', net: null });
    $('activation').value = lesson.activation;
    setText($('stageTitle'), headings[lesson.view]);
    for (const view of $('stage').querySelectorAll('[data-view]')) view.hidden = view.dataset.view !== lesson.view;
    $('causes').hidden = false;
    $('reportMap').hidden = true;
    setText($('hint'), { Dots: `Press the map to add a dot.${matchMedia('(pointer: fine)').matches ? ' A right-click always adds a blue one.' : ''}`, Digits: 'Draw your own here. The network sees it as 8 x 8 squares.', Health: '', Fault: '', Words: 'Type your own start, or press Write on.' }[name] ?? 'Red side: answers 1.  Blue side: answers 0.');
    $('dotColors').hidden = name !== 'Dots';
    $('verdict').hidden = lesson.view !== 'Health';
    $('lessonButtons').hidden = !lesson.buttons;
    $('lessonButtons').replaceChildren(...(lesson.buttons || []).map(text => make('button', { type: 'button', onclick: e => pressLessonButton(e.currentTarget.textContent) }, text)));
    views.Map.canDraw = name === 'Dots';
    $('mapPicture').style.cursor = name === 'Dots' ? 'crosshair' : 'default';
    pickDot(1);
    views.Digits.clear();
    digitBars.set(null);
    loadLessonData();
    if (name === 'Digits') views.Digits.showSample(engine.InputRow(lab.test, 0));
    useNetwork(newNetwork());
    setSpeed(lesson.speed || 100);
    lossView.forgetEarlier();
    showPressed();
    setNote('Look around', 'Click any circle or line to see what it is doing. Press Train to let the network learn.');
}

// ---- training ----------------------------------------------------------------

function startTraining() {
    if (!lab.data) { setNote('Nothing to learn from', 'Add some dots first.'); return; }
    stopWalk();
    const now = performance.now();
    Object.assign(lab, { running: true, owed: 1, last: now, slow: now, coachAt: now, pace: 0, from: [now, lab.net.epoch] });
    setText($('train'), 'Stop');
    netView.flowing = true;
    updateChange();
}

function stopTraining() {
    if (!lab.running) return;
    lab.running = false;
    setText($('train'), 'Train');
    netView.flowing = false;
    updateEverything();
    if (lab.net.epoch) setNote(`Stopped at epoch ${whole(lab.net.epoch)}`, trainingNote());
    else setNote('Stopped during the first epoch', 'It has tried some of its examples, so it has learned a little already. Press Train to go on from there.');
    updateCoach(true);
    updateChange();
}

function trainOnce() {
    if (lab.running) return;
    if (!lab.data) { setNote('Nothing to learn from', 'Add some dots first.'); return; }
    stopWalk();
    const before = lab.net.loss(lab.data);
    lab.net.train(lab.data, 1, 1e9);
    updateEverything();
    const after = engine.LossAt(lab.net.ref, lab.net.epoch - 1);
    setNote(`Epoch ${whole(lab.net.epoch)}`, `Tried ${examplesText()} and nudged the weights after each one. Loss went from ${formatLoss(before)} to ${formatLoss(after)}. ${after < before ? 'The guesses got closer.' : 'The guesses got worse this time, which is common in single steps.'}`);
    if (lab.change) { lab.change.tried = true; updateChange(); } else updateCoach(true);
}

function labFrame(now) {
    if (now - lab.courseAt > 160) { lab.courseAt = now; updateCourse(); }
    if (lab.name === 'Words' && lab.writing > 0 && now - lab.wordAt > 330) { lab.wordAt = now; stepWriting(); }
    if (lab.name === 'Health' && now - lab.readingAt > 500) { lab.readingAt = now; addReading(); }
    if (lab.walk && now - lab.walkTime > 2200) stepWalk();
    if (!lab.running) return;
    // The first frame can carry a time just before the press of Train, so the time passed never counts as less than nothing.
    const speed = speeds[$('speed').value], passed = clamp((now - lab.last) / 1000, 0, 0.25);
    lab.owed = speed === Infinity ? 1e9 : lab.owed + speed * passed;
    lab.last = Math.max(now, lab.last);
    const most = Math.floor(lab.owed);
    if (most >= 1) {
        const done = lab.net.train(lab.data, most, 18);
        // Work it could not finish in time is forgotten, so slowing down takes effect at once.
        lab.owed = done < most ? 1 : lab.owed - done;
    }
    const slow = now - lab.slow > 300;
    updateSample();
    if (lab.about.view !== 'Map' || ++lab.frame % 2) updateLessonView(slow);
    netView.phase = now / 950 % 1;
    lossView.redraw();
    if (!slow) return;
    lab.slow = now;
    lab.pace = (lab.net.epoch - lab.from[1]) / Math.max(0.001, (now - lab.from[0]) / 1000);
    lab.from = [now, lab.net.epoch];
    updateStats();
    updateWeights();
    setNote('Training', trainingNote());
    if (!lab.course) updateCurve();
    if (lab.change) updateChange();
    else if (now - lab.coachAt > 900) { lab.coachAt = now; updateCoach(); }
    if (lab.net.epoch && Number.isNaN(engine.LossAt(lab.net.ref, lab.net.epoch - 1))) {
        const advice = getAdvice(lab.net, lab.data);
        resetNetwork();
        showAdvice(advice);
        setNote('It blew up', `The weights grew without limit, so the network was reset.${lab.course ? ' Try a lower learning rate.' : ' The coach says why.'}`);
    }
}

// ---- following one example -----------------------------------------------------

function startWalk() {
    stopTraining();
    updateSample();
    lab.walk = walkSteps();
    lab.walkAt = -1;
    setText($('walk'), 'Stop following');
    stepWalk();
}

function stepWalk() {
    lab.walkTime = performance.now();
    if (++lab.walkAt >= lab.walk.length) {
        stopWalk();
        setNote('That was one guess', 'Training does this for every example, then works backwards from the mistake to decide which weights to nudge.');
        return;
    }
    netView.walk = lab.walk[lab.walkAt];
    netView.redraw();
    setNote(`Step ${lab.walkAt + 1} of ${lab.walk.length}: ${sampleLabel()}`, netView.walk.text);
}

function stopWalk() {
    if (!lab.walk) return;
    lab.walk = netView.walk = null;
    setText($('walk'), 'Follow one example');
    netView.redraw();
}

function moveSample(by) {
    stopWalk();
    if (lab.name === 'Health') { addReading(); setNote('Showing', 'The network now shows a new reading.'); return; }
    if (lab.name === 'Words') {
        lab.writing = 0;
        lab.sample = (lab.sample + by + rowCount(lab.data)) % rowCount(lab.data);
        setBox('sentence', lab.starts[lab.sample]);
        setNote('From its text', `In its sentences, the next word here is "${lab.about.outputNames[engine.TargetRow(lab.data, lab.sample).indexOf(1)]}".`);
        return;
    }
    if (!lab.data) { setNote('No examples yet', 'Add some dots first.'); return; }
    const count = rowCount(lab.test || lab.data);
    lab.sample = (lab.sample + by + count) % count;
    if (lab.name === 'Digits') showTestDigit(); else if (lab.name === 'Fault') showTestReport(); else updateSample();
    if (!lab.course || courseStep().curve) updateCurve();
    setNote('Showing', `The network now shows ${sampleLabel()}.`);
}

function editNeuron(randomize) {
    const { layer, index } = netView, before = editStart();
    if (randomize) lab.net.randomizeNeuron(layer - 1, index); else lab.net.setWeight(layer - 1, index, lab.net.sizes[layer - 1], 0);
    updateEverything();
    setNote('Changed', `${randomize ? 'New random weights.' : 'The bias is 0 now.'} ${neuronNote(layer, index)}`);
    showWeightChange(before, randomize ? 'random' : 'bias');
}
