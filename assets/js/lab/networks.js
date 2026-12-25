// The networks of the Lab: how each one starts, where its data comes from, and what to show beside it.
'use strict';

const networks = {
    Neuron: {
        slug: 'one-neuron', title: 'One neuron', tab: 'One neuron',
        intro: 'Which servers need attention? Each dot is a made-up server: further right is busier, further up has more errors. One neuron can learn where to draw the line.',
        kind: 'This is classification: sorting things into groups.',
        hidden: [], activation: 'tanh', output: 'Sigmoid', rate: 0.5,
        inputNames: ['load', 'errors'], outputNames: ['alert?'], view: 'Map', score: 'Accuracy', raceEpochs: 300, sizes: [[], [2], [8]]
    },
    XOR: {
        slug: 'xor', title: 'XOR', tab: 'XOR puzzle',
        intro: 'Say 1 when exactly one input is 1. No single straight line can split the red corners from the blue ones, so the network needs a hidden layer.',
        kind: 'Classification, and the classic example of a problem one neuron can\'t solve.',
        hidden: [4], activation: 'Sigmoid', output: 'Sigmoid', rate: 0.5,
        inputNames: ['input A', 'input B'], outputNames: ['answer'], view: 'Map', score: 'Accuracy', raceEpochs: 3000, sizes: [[], [2], [4], [8]]
    },
    Dots: {
        slug: 'decision-map', title: 'Decision map', tab: 'Decision map',
        intro: 'Separate two colors of dots. Pick a pattern, or press the map to add dots of your own. Then train and watch the border bend to fit.',
        kind: 'Classification again. Spam filters and medical screening work the same way, with more inputs than two.',
        hidden: [8, 8], activation: 'tanh', output: 'Sigmoid', rate: 0.1,
        inputNames: ['across', 'up'], outputNames: ['red?'], view: 'Map', score: 'Accuracy', raceEpochs: 600, sizes: [[], [2], [8], [8, 8]],
        buttons: ['Circle', 'Moons', 'Spiral', 'Corners', 'Clear']
    },
    Fault: {
        slug: 'troubleshooting', title: 'Troubleshooting', tab: 'Troubleshooting',
        intro: 'On the decision map, two numbers placed a dot, and the network found the border between two colors. Here a support report is the dot. Each word it contains is one input, and the network finds the borders between eight causes of certificate and SSH trouble.',
        kind: 'Classification again, with more inputs and more answers. The network picks a cause. The fix was written by a person.',
        hidden: [12], activation: 'tanh', output: 'Softmax', rate: 0.02, speed: 10, onlyActive: true,
        inputNames: null, outputNames: null, view: 'Fault', score: 'Unseen reports right', raceEpochs: 60, sizes: [[], [2], [4], [12]],
        buttons: ['New report', 'Unknown problem', 'Show map', 'Sample CSV']
    },
    Digits: {
        slug: 'digits', title: 'Handwritten digits', tab: 'Digits',
        intro: 'Learn to read numbers from 1,500 real handwritten examples. Train for a few seconds, then draw your own digit. The score uses 297 digits it has never seen.',
        kind: 'Image recognition. Banks and post offices used networks like this early on to read checks and addresses.',
        hidden: [24], activation: 'tanh', output: 'Softmax', rate: 0.02,
        inputNames: null, outputNames: [...'0123456789'], inputPicture: 8, view: 'Digits', score: 'Unseen digits read', raceEpochs: 30, sizes: [[], [2], [8], [24]],
        buttons: ['Clear', 'Test digit', 'Learn from 60', 'Learn from 1,500']
    },
    Health: {
        slug: 'server-health', title: 'Server health', tab: 'Server health',
        intro: 'Learn what normal looks like, then notice when it changes. The network squeezes six readings through two neurons and tries to repeat them. When it can\'t, something is odd. The readings are made up.',
        kind: 'This is anomaly detection. The same idea is used to notice card fraud and failing machines.',
        hidden: [8, 2, 8], activation: 'tanh', output: 'Sigmoid', rate: 0.1,
        inputNames: ['CPU', 'memory', 'disk', 'network', 'requests', 'reply time'], outputNames: ['CPU', 'memory', 'disk', 'network', 'requests', 'reply time'],
        view: 'Health', score: null, raceEpochs: 60, sizes: [[8, 1, 8], [8, 2, 8], [8, 4, 8]],
        buttons: ['Healthy', 'Runaway process', 'Slow replies']
    },
    Words: {
        slug: 'next-word', title: 'Next word', tab: 'Next word',
        intro: 'Give it a few words and it guesses the next one. It learns from about 100 short sentences on certificates and keys, one word at a time. Then it can write by itself: guess a word, add it, and guess again.',
        kind: 'Chat assistants are trained on the same task, with billions of weights and far more text. This one has a few thousand, so it can only echo its sentences.',
        hidden: [16], activation: 'tanh', output: 'Softmax', rate: 0.05, speed: 3, onlyActive: true,
        inputNames: null, outputNames: null, view: 'Words', score: 'Unseen words right', raceEpochs: 40, goal: 0.55, sizes: [[], [2], [8], [16]],
        buttons: ['Write on', 'Look back 1', 'Look back 3', 'Sample text']
    }
};

const headings = { Map: 'What it has learned', Digits: 'Draw a digit', Health: 'Live readings', Fault: 'Paste or type a report', Words: 'Start a sentence' };

function setDots(rows) {
    lab.dots = rows;
    lab.data = rows.length ? engine.NewData(rows.flat(), 2, 1) : null;
}
const inThrees = flat => Array.from({ length: flat.length / 3 }, (_, i) => flat.slice(i * 3, i * 3 + 3));

function loadLessonData() {
    lab.test = lab.own = null;
    lab.sample = lab.writing = 0;
    switch (lab.name) {
        case 'Neuron': setDots(inThrees(engine.AlertRows())); break;
        case 'XOR': setDots([[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]]); break;
        case 'Dots': setDots(inThrees(engine.DotRows('Circle'))); break;
        case 'Digits': {
            lab.digits ??= engine.Digits();
            setDigitExamples(1500);
            lab.test = engine.Slice(lab.digits, 1500, 297);
            break;
        }
        case 'Health':
            lab.fault = 'None';
            lab.data = lab.healthy ??= engine.HealthyReadings();
            lab.reading = engine.InputRow(lab.data, 0);
            break;
        case 'Fault':
            setReportLesson(lab.sampleReports ??= engine.NewReportLesson(null));
            fillBox('report', lab.reports.tests[0], lab.reports.testCauses[0], 'test report 1');
            break;
        case 'Words':
            lab.text = null;
            setWordLesson(3);
            fillBox('sentence', 'the browser checks');
            break;
    }
}

/** Fewer examples make it easy to see a network memorize instead of learn. */
function setDigitExamples(count) { lab.data = engine.Slice(lab.digits, 0, count); }

const rowCount = data => engine.RowCount(data);

/** The inputs currently shown flowing through the network. */
function sampleInput() {
    if (lab.name === 'Digits') return views.Digits.hasDrawing ? views.Digits.grid() : views.Digits.sample || Array(64).fill(0);
    if (lab.name === 'Health') return lab.reading;
    if (lab.name === 'Fault') return engine.MarkText(lab.reports.lesson, $('report').value);
    if (lab.name === 'Words') return engine.MarkText(lab.wordLesson, $('sentence').value);
    return lab.data ? engine.InputRow(lab.data, lab.sample % rowCount(lab.data)) : [0.5, 0.5];
}

function sampleLabel() {
    if (lab.name === 'Digits') return views.Digits.hasDrawing ? 'your drawing' : !views.Digits.sample ? 'an empty picture' : `test digit ${lab.sample + 1} (a ${engine.TargetRow(lab.test, lab.sample).indexOf(1)})`;
    if (lab.name === 'Health') return 'the latest reading';
    if (lab.name === 'Words') return 'your sentence';
    if (lab.name === 'Fault') return knownCause() === -2 ? 'your report' : lab.report.kind;
    return lab.data ? `example ${lab.sample % rowCount(lab.data) + 1} of ${rowCount(lab.data)}` : 'the middle of the map';
}

const answer = () => lab.values[lab.values.length - 1];

/** Full redoes the slower parts. They are skipped on most frames while training. */
function updateLessonView(full) {
    if (lab.about.view === 'Map') {
        Object.assign(views.Map, { net: lab.net, dots: lab.dots });
        views.Map.redraw();
    }
    if (lab.about.view === 'Fault') updateCauses(full);
    if (lab.about.view === 'Words') updateGuesses();
    if (lab.about.view === 'Digits') { if (views.Digits.hasDrawing || views.Digits.sample) digitBars.set(answer(), lab.net.trained); }
    if (lab.about.view === 'Health') {
        if (full && lab.net.epoch >= 10) {
            // Surprises from before it knew anything would dwarf the rest of the chart.
            if (!views.Health.limit) views.Health.clear();
            views.Health.limit = engine.UsualSurprise(lab.net.ref, lab.data) * 1.1;
        }
        showReading(false);
        setText($('hint'), views.Health.limit ? 'Pick a fault to see it react.' : 'Press Train first. Then pick a fault to see it react.');
    }
}

function showReading(remember) {
    views.Health.set(lab.about.inputNames, lab.reading, answer(), engine.Surprise(lab.net.ref, lab.reading), remember);
    const { verdict } = views.Health;
    setText($('verdict'), verdict);
    $('verdict').dataset.tone = verdict;
}

function addReading() {
    lab.reading = engine.Reading(lab.fault);
    updateSample();
    showReading(true);
}

function showTestDigit() {
    views.Digits.showSample(engine.InputRow(lab.test, lab.sample));
    updateSample();
    digitBars.set(answer(), lab.net.trained);
}

function pressLessonButton(name) {
    const faults = {
        'Healthy': ['None', 'Readings rise and fall together, so the network can repeat them.'],
        'Runaway process': ['RunawayProcess', 'CPU is busy although there are few requests. A CPU this busy is fine on its own. The mismatch is what gives it away.'],
        'Slow replies': ['SlowReplies', 'Replies are slow although the server is quiet. A fixed limit on reply time would miss it.']
    };
    if (faults[name]) {
        lab.fault = faults[name][0];
        addReading();
        showPressed();
        setNote(name, faults[name][1] + (lab.net.epoch < 10 ? ' The network needs some training before it can tell.' : ''));
        return;
    }
    if (textButtons[name]) { textButtons[name](); return; }
    switch (name) {
        case 'Circle': case 'Moons': case 'Spiral': case 'Corners': {
            setDots(inThrees(engine.DotRows(name)));
            lab.sample = 0;
            lab.pattern = name;
            let grown = '';
            if (name === 'Spiral' && lab.hidden.reduce((a, b) => a + b, 0) < 20) { lab.hidden = [10, 10]; grown = ' A spiral is hard, so the network grew to two hidden layers of 10.'; }
            resetNetwork();
            setNote(name, `New dots, fresh network.${grown} Press Train.`);
            break;
        }
        case 'Clear':
            if (lab.name === 'Digits') { views.Digits.clear(); updateSample(); digitBars.set(null); if (!lab.course || courseStep().curve) updateCurve(); return; }
            stopTraining();
            lab.pattern = null;
            lab.change = null;
            setDots([]);
            updateEverything();
            updateCoach(true);
            setNote('Empty map', 'Press the map to add dots. You need some red ones and some blue ones.');
            break;
        case 'Test digit': lab.sample = Math.floor(Math.random() * 297); showTestDigit(); break;
        case 'Learn from 60': case 'Learn from 1,500': {
            const few = name === 'Learn from 60';
            stopTraining();
            setDigitExamples(few ? 60 : 1500);
            resetNetwork();
            setNote(few ? '60 examples' : '1,500 examples', few ? 'A fresh network that only gets to see 60 pictures. Train it, then compare how it does on pictures it has never seen.'
                : 'A fresh network with all the practice pictures. The 297 test pictures stay hidden from it.');
            break;
        }
    }
    showPressed();
}

/** Marks the lesson buttons that say what is in use now. */
function showPressed() {
    const now = { Dots: lab.pattern, Health: { None: 'Healthy', RunawayProcess: 'Runaway process', SlowReplies: 'Slow replies' }[lab.fault],
        Words: lab.name === 'Words' && `Look back ${lab.lookBack}`, Digits: lab.name === 'Digits' && (rowCount(lab.data) === 60 ? 'Learn from 60' : 'Learn from 1,500') }[lab.name];
    for (const b of $('lessonButtons').children) {
        // The same button loads the sample file and goes back, so nothing moves.
        for (const [load, back] of sampleButtons) if (b.textContent === load || b.textContent === back) setText(b, lab.own ? back : load);
        b.classList.toggle('on', b.textContent === now);
    }
}

// ---- saying what is on screen --------------------------------------------------

function neuronName(layer, i) {
    if (layer === 0) return lab.about.inputNames?.[i] ?? `pixel ${Math.floor(i / 8) + 1},${i % 8 + 1}`;
    return layer === lab.net.layerCount ? `output '${lab.about.outputNames[i]}'` : `H${layer}.${i + 1}`;
}

function neuronSum(layer, i) {
    const w = lab.net.neuronWeights(layer - 1, i), said = lab.values[layer - 1];
    return said.reduce((sum, v, k) => sum + v * w[k], w[said.length]);
}

const capital = text => text[0].toUpperCase() + text.slice(1);

function neuronNote(layer, i) {
    const value = lab.values[layer][i], name = neuronName(layer, i);
    if (layer === 0) return `${capital(name)} is ${value.toFixed(2)} in ${sampleLabel()}. It feeds the first layer.`;
    const bend = layer === lab.net.layerCount ? lab.net.output : lab.net.activation;
    return `${capital(name)} adds up its weighted inputs and bias to ${neuronSum(layer, i).toFixed(2)}. ${capital(bend)} turns that into ${value.toFixed(2)}.`;
}

function weightNote(layer, i, from) {
    const w = lab.net.neuronWeights(layer - 1, i)[from], to = neuronName(layer, i), said = lab.values[layer - 1];
    if (from === said.length) return `Bias ${w.toFixed(2)}: a push ${to} always gets, whatever the inputs are.`;
    const push = w * said[from], effect = push > 0.05 ? 'pushes it up' : push < -0.05 ? 'pushes it down' : 'barely moves it';
    return `${capital(neuronName(layer - 1, from))} is ${said[from].toFixed(2)}. Times the weight ${w.toFixed(2)} that gives ${push.toFixed(2)}, which ${effect} (${to}).`;
}

/** Follows one example through the network. Big layers show only their strongest parts. */
function walkSteps() {
    const steps = [], add = (layer, index, from, text) => steps.push({ layer, index, from, text });
    const strongest = (list, size, count) => [...list].sort((a, b) => size(b) - size(a)).slice(0, count).sort((a, b) => a - b);
    // Only neurons that are drawn, so that each step can be seen.
    const inputs = netView.chosen(0, 14), few = lab.values[0].length <= 8;
    if (inputs.length <= 8) for (const i of inputs) add(0, i, -1, neuronNote(0, i));
    for (let l = 1; l <= lab.net.layerCount; l++) {
        const said = lab.values[l - 1];
        for (const n of strongest(netView.chosen(l, 14), i => Math.abs(lab.values[l][i]), 4)) {
            const w = lab.net.neuronWeights(l - 1, n);
            // An input at 0 adds nothing, whatever its weight is, so long lists leave those out.
            for (const s of strongest(netView.chosen(l - 1, 14), i => Math.abs(w[i] * said[i]), 3)) if (few || said[s]) add(l, n, s, weightNote(l, n, s));
            add(l, n, -1, neuronNote(l, n));
        }
    }
    return steps;
}

const examplesText = () => rowCount(lab.data) === 1 ? 'the only example' : `all ${whole(rowCount(lab.data))} examples`;

function trainingNote() {
    const count = lab.net.epoch;
    if (count < 2) return 'Each epoch tries every example once and nudges the weights towards a better answer.';
    return `Each epoch tries ${examplesText()} and nudges every weight after each one. Loss went from ${formatLoss(engine.LossAt(lab.net.ref, 0))} to ${formatLoss(engine.LossAt(lab.net.ref, count - 1))}.${lab.course ? '' : ' The coach says what that means.'}`;
}
