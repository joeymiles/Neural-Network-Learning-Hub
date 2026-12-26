// The steps in the Lab that belong to lessons 1 to 5, 16 and 20. Those of lessons 6 to 14 are in car.js.
//
// A step has a title and text, and optionally
//   setup  prepares the page, so a learner can also jump straight to this step
//   task   what to do, done  tells when it has been done, show  does it for them
//   after  what to say once it is done, spot  what to point at, curve  show the neuron's curve
'use strict';

function prepareNetwork(name, hidden, rate, speed = 100) {
    if (lab.name !== name) openNetwork(name);
    stopTraining();
    lab.hidden = hidden;
    lab.change = null;
    setActivation(lab.about.activation);
    setRate(rate);
    setSpeed(speed);
    resetNetwork();
    lossView.forgetEarlier();
}
function setBadNeuron() {
    // Weights that get nearly everything wrong, so there is something to fix.
    prepareNetwork('Neuron', [], 0.5, 30);
    lab.net.setNeuronWeights(0, 0, [-2, 1, 1]);
    updateEverything();
}
function openDigits(count, epochs) {
    prepareNetwork('Digits', [24], 0.02, 30);
    setDigitExamples(count);
    resetNetwork();
    if (epochs) { lab.net.train(lab.data, epochs, 3000); updateEverything(); }
    showPressed();
}
const right = () => lab.data ? lab.net.accuracy(lab.data) : 0;
const unseenRight = () => lab.net.accuracy(lab.test);

/** The reports lesson with a network that knows them, so a step can start from there. */
function useTrainedReports() {
    if (lab.name === 'Fault' && !lab.own && lab.net.epoch >= 20) { stopTraining(); return; }
    prepareNetwork('Fault', [12], 0.02, 10);
    lab.net.train(lab.data, 60, 3000);
    updateEverything();
}

const labSteps = {
    1: [
        { id: 'weight', title: 'Meet the neuron', setup: setBadNeuron, spot: 'network', curve: true,
            text: 'Each dot on the map is a server: further right is busier, further up has more errors. Red ones need attention, blue ones are fine. The circle with the amber ring is the only neuron. The curve squeezes its total into a number from 0 to 1, and the amber dot is the server it is looking at.',
            task: 'Click one of the two lines. A line is a weight.', done: () => lab.seen.edge, show: () => netView.onEdge(1, 0, 0),
            after: 'The "What just happened" card says what that weight does to this server\'s total.' },
        { id: 'hand', title: 'Set the weights by hand', setup: setBadNeuron, spot: 'weights',
            text: 'The weights and the bias are all a neuron knows. Right now they are bad: the red area is where it says "needs attention", and most dots are on the wrong side. Drag the three sliders and watch the border move. A weight above zero means "more of this is a reason to worry".',
            task: 'Get at least 90% right by dragging the weights.', done: () => right() >= 0.9, show: () => { lab.net.setNeuronWeights(0, 0, [4, 6, -5]); updateEverything(); },
            after: 'You just did by hand what training does. With a million weights, nobody could.' },
        { id: 'train', title: 'Let the examples set the weights', setup: () => { if (lab.name !== 'Neuron' || lab.hidden.length) setBadNeuron(); else stopTraining(); }, spot: 'train',
            text: 'For each weight, the computer works out one thing: would the mistake grow or shrink if this weight went up a tiny bit? Then it moves every weight a small step in the direction that shrinks the mistake, and repeats. The next lesson shows how.',
            task: 'Press Train and wait until it gets 95% right.', done: () => lab.net.epoch > 5 && right() >= 0.95, show: startTraining,
            after: 'It found good weights without you, from the examples alone.' }
    ],
    2: [
        { id: 'loss', title: 'Watch the loss', setup: setBadNeuron, spot: 'step',
            text: 'This is the neuron from lesson 1, with bad weights again. Its loss is worked out as in the text above: compare each answer with the right one, square the difference, and take the average. An epoch is one round through all the examples, with a small correction after each.',
            task: 'Press Step to train for one epoch.', done: () => lab.net.epoch >= 1, show: trainOnce,
            after: 'The border moved a little and the loss changed. The loss graph keeps track of it.' },
        { id: 'small', title: 'Steps that are too small', setup: () => prepareNetwork('Dots', [8, 8], 0.002, 100), spot: 'train',
            text: 'A bigger network now, with 16 neurons between the inputs and the answer. (The next lesson is about those.) The red dots are in the middle with blue all around, so it has to bend its border into a loop. Training moves every weight by a small step each time, and the learning rate sets how small. Here it is set to 0.002.',
            task: 'Press Train and watch for 300 epochs.', done: () => lab.net.epoch >= 300, show: startTraining,
            after: 'Hardly any progress. The steps point the right way, but they are tiny.' },
        { id: 'big', title: 'Steps that are too big', setup: () => { if (lab.name !== 'Dots') prepareNetwork('Dots', [8, 8], 0.002, 100); }, spot: 'rate',
            text: 'So why not take giant steps? In the valley of the exercise, a huge stride went right over the bottom and landed high on the other side. Here you can see what that does to a real network.',
            task: 'Drag the learning rate all the way to 5, then press Train.', done: () => lab.net.rate >= 2 && lab.net.epoch > lab.stepEpoch + 150, show: () => { setRate(5); resetNetwork(); lab.stepEpoch = 0; startTraining(); },
            after: 'The loss jumps around and the map is useless. The size of a step matters as much as its direction.' },
        { id: 'right', title: 'Steps that are about right', setup: () => { if (lab.name !== 'Dots') prepareNetwork('Dots', [8, 8], 5, 100); }, spot: 'rate',
            text: 'There is no formula for the best learning rate. People try a few, look at the loss, and adjust. Those giant steps have also pushed the weights to extremes, so start over with fresh ones.',
            task: 'Set the learning rate to 0.1, press Reset, then Train.', done: () => lab.net.rate <= 0.5 && lab.net.epoch > 5 && right() >= 0.98, show: () => { setRate(0.1); resetNetwork(); startTraining(); },
            after: 'The border has closed into a loop around the red dots. The gray line in the graph is the run before, so you can compare.' }
    ],
    3: [
        { id: 'wall', title: 'One neuron hits a wall', setup: () => prepareNetwork('XOR', [], 0.5, 300), spot: 'train',
            text: 'This is the puzzle with the four corners. Red corners should get a 1, blue ones a 0. We use a single neuron and the same training as before.',
            task: 'Press Train and watch the loss for a few seconds.', done: () => lab.net.epoch >= 600, show: startTraining,
            after: 'Nothing. The loss is stuck near 0.25, which is what you get by always answering "maybe".' },
        { id: 'layer', title: 'Put neurons in between', setup: () => { if (lab.name !== 'XOR' || lab.hidden.length) prepareNetwork('XOR', [], 0.5, 300); else stopTraining(); }, spot: 'addLayer',
            text: 'Look at the map: whatever the neuron does, its border is one straight line, and no straight line puts both red corners on one side and both blue corners on the other. More training can\'t help. The model itself is too simple.',
            task: 'Press + layer to put neurons between the inputs and the answer.', done: () => lab.hidden.length >= 1, show: () => $('addLayer').click(),
            after: 'The new neurons are called a hidden layer, because they are neither input nor answer.' },
        { id: 'solve', title: 'Let the hidden layer work', setup: () => { if (lab.name !== 'XOR' || !lab.hidden.length) prepareNetwork('XOR', [4], 0.5, 300); }, spot: 'train',
            text: 'Now each hidden neuron can draw its own line, and the last neuron combines them. Be patient. The loss often sits still for a while and then suddenly drops, once the hidden neurons have found useful lines.',
            task: 'Press Train until all four are right and the loss is low.', done: () => right() === 1 && lab.net.loss(lab.data) < 0.05, show: startTraining,
            after: 'Solved. If a run ever gets stuck, press Reset: it starts from new random weights, and some starts are luckier than others.' },
        { id: 'curve', title: 'Change the bend', setup: () => prepareNetwork('Dots', [8, 8], 0.1, 100), spot: 'activation', curve: true,
            text: 'Each hidden neuron bends its total with its activation function. This network has to draw a loop around the red dots, and it can do that with any of the curves from the table. They differ in how quickly they learn.',
            task: 'Pick another activation in the list and see the curve change.', done: () => lab.seen.activation, show: () => { setActivation('ReLU'); lab.seen.activation = true; updateEverything(); setNote('ReLU', activationNotes.ReLU); },
            after: 'The "What just happened" card says what that curve is good at.' },
        { id: 'compare', title: 'Test it instead of believing it', setup: () => prepareNetwork('Dots', [8, 8], 0.1, 100), spot: 'compare', compare: true,
            text: 'Why does one choice learn quickly and another crawl? You can find out by experiment: change one thing, keep the rest the same, and try several random starts so luck doesn\'t fool you. The Lab can do that for you.',
            task: 'Press Compare settings, and wait for the result.', done: () => lab.compared,
            after: 'This is how people really choose settings. The button also compares learning rates and network sizes.' }
    ],
    4: [
        { id: 'follow', title: 'Follow one guess forward', spot: 'walk', curve: true,
            setup: () => { if (lab.name !== 'XOR' || !lab.hidden.length) { prepareNetwork('XOR', [4], 0.5, 300); lab.net.train(lab.data, 4000, 2000); updateEverything(); } else stopTraining(); },
            text: 'This network has already solved the four corners from lesson 3. Follow one example from left to right through it: multiply, add, bend, and pass it on.',
            task: 'Press Follow one example.', done: () => !!lab.walk, show: startWalk,
            after: 'Read along in the "What just happened" card. You can go on at any time.' },
        { id: 'back', title: 'Then send the blame back', setup: () => prepareNetwork('XOR', [4], 0.5, 300), spot: 'step',
            text: 'Here is the same network with fresh, random weights. One press of Step tries all four examples. For each one it runs forward, compares the answer with the right one, passes the blame back from right to left, and moves every weight a little. The sums are the ones from the exercise, only for 17 weights and biases at once.',
            task: 'Press Step.', done: () => lab.net.epoch >= 1, show: trainOnce,
            after: 'That was one epoch: four runs forward and four sweeps back. One such round changes little, so press Train to see thousands of them.' }
    ],
    5: [
        { id: 'sixty', title: 'It looks perfect', setup: () => openDigits(60), spot: 'train',
            text: 'Real data this time: 8 by 8 pictures of numbers written by people. Each pixel is an input, and there are ten outputs, one for each digit. We give the network only 60 pictures to learn from, and keep 297 others hidden as the test set.',
            task: 'Press Train until it knows its 60 pictures.', done: () => lab.net.epoch >= 60 && right() >= 0.99, show: startTraining,
            after: () => `It gets ${share(right())} of its own 60 pictures right, but only ${share(unseenRight())} of the hidden ones. It memorized its examples instead of learning what a digit looks like.` },
        { id: 'more', title: 'Give it more examples', setup: () => { if (lab.name !== 'Digits') openDigits(60); }, spot: 'Learn from 1,500',
            text: 'That is overfitting, now in a real network. The network is not the problem, its examples are. With 1,500 of them, memorizing gets hard and finding the pattern gets easier.',
            task: 'Press Learn from 1,500 below the drawing pad, then Train.', done: () => rowCount(lab.data) > 1000 && lab.net.epoch >= 8 && unseenRight() >= 0.88, show: () => { pressLessonButton('Learn from 1,500'); startTraining(); },
            after: () => `The same network now reads ${share(unseenRight())} of the hidden pictures. More examples did what more training could not.` },
        { id: 'draw', title: 'Try it with your own handwriting', setup: () => { if (lab.name !== 'Digits' || rowCount(lab.data) < 1000 || lab.net.epoch < 5) openDigits(1500, 30); else stopTraining(); pressLessonButton('Clear'); }, spot: 'pad',
            text: 'Nobody told it what a 7 looks like. It worked that out from the examples. Draw large and in the middle, and watch the bars: they show how sure it is of each digit. It will also get some wrong. A drawing that looks unlike its examples can fool it, and it may still sound sure.',
            task: 'Draw a digit with your mouse or finger.', done: () => views.Digits.hasDrawing, show: () => views.Digits.drawSeven(),
            after: 'Press Clear to draw another.' },
        { id: 'words', title: 'From dots to words', setup: () => prepareNetwork('Fault', [12], 0.02, 10), spot: 'train',
            text: () => `The same recipe works on text. Here a support report is the example, and its cause is the label, such as an expired certificate or a changed host key. Each word the network knows becomes one input: 1 if the report has it, 0 if not. The map of lesson 3 had two directions. This one has ${lab.reports.names.length}. It learns from ${lab.reports.learnCauses.length} made-up reports with a known cause. ${lab.reports.tests.length} others are kept back as the test set.`,
            task: 'Press Train until it gets 85% of the unseen reports right.', done: () => lab.net.epoch >= 20 && unseenRight() >= 0.85, show: startTraining,
            after: () => `It finds the cause of ${share(unseenRight())} of the reports it has never seen. The red words spoke for its answer, the blue ones against. The network only picks the cause. The fix below it was written by a person.` },
        { id: 'map', title: 'See the reports as dots', setup: () => useTrainedReports(), spot: 'Show map',
            text: 'The hidden layer turns each report into a few numbers of its own, and training pushes reports with the same cause together. Flattened to two directions, you can look at it, just like the decision map. The amber ring is the report in the box.',
            task: 'Press Show map below the report.', done: () => !$('reportMap').hidden, show: () => pressLessonButton('Show map'),
            after: 'Each color is a cause. Change a few words in the box and watch the ring move. Press Reset and Train to see the groups form.' },
        { id: 'limits', title: 'What it can\'t do', setup: () => { useTrainedReports(); if (!$('reportMap').hidden) showMap(false); if (lab.report.cause === -1) showTestReport(); }, spot: 'Unknown problem',
            text: 'It learned eight causes, and it divides 100% between those eight, whatever you show it. So a full disk or a slow website also gets a certificate or an SSH cause. A sure answer isn\'t always a right answer.',
            task: 'Press Unknown problem.', done: () => lab.report.cause === -1, show: () => pressLessonButton('Unknown problem'),
            after: 'Wrong, and it can\'t tell you so. A few familiar words are enough to fool it. That is why the check comes before the fix: a guess tells you where to look first, and the check tells you if it is true.' }
    ],
    16: [
        { id: 'one', title: 'Guess the next word', setup: () => { prepareNetwork('Words', [16], 0.05, 3); setLookBack(1); lossView.forgetEarlier(); }, spot: 'train',
            text: 'A network that writes has one job: given the start of a sentence, guess the next piece. Here the pieces are words, and the text is about certificates and keys. The answers come free, because the text itself shows what follows. This first version sees only one word.',
            task: 'Press Train and wait for 20 epochs.', done: () => lab.net.epoch >= 20, show: startTraining,
            after: () => `It gets ${share(unseenRight())} of the next words right in sentences it has never seen, and more training hardly helps. After "the", nearly anything can follow.` },
        { id: 'three', title: 'Let it look further back', setup: () => { if (lab.name !== 'Words' || lab.own) { prepareNetwork('Words', [16], 0.05, 3); setLookBack(1); } else stopTraining(); }, spot: 'Look back 3',
            text: 'The wall is not the network but what it gets to see. Seeing only "the", it has little to go on. With three words, "browser checks the" and "server sends the" lead to different guesses. Chat assistants look back over many thousands of words, and use attention to find the ones that matter.',
            task: 'Press Look back 3, then Train for 20 epochs.', done: () => lab.lookBack === 3 && lab.net.epoch >= 20, show: () => { pressLessonButton('Look back 3'); startTraining(); },
            after: () => `Now it gets ${share(unseenRight())} right. The gray line is the run before, with one word.` },
        { id: 'write', title: 'Let it write', spot: 'Write on',
            setup: () => { if (lab.name !== 'Words' || lab.own || lab.lookBack !== 3 || lab.net.epoch < 10) { prepareNetwork('Words', [16], 0.05, 3); setWordLesson(3); resetNetwork(); lossView.forgetEarlier(); lab.net.train(lab.data, 25, 4000); updateEverything(); showPressed(); } else stopTraining(); lab.wrote = false; lab.writing = 0; setBox('sentence', 'the browser'); },
            text: 'To write, it guesses a word, adds it to the text, and guesses again. The lanes network does the same with pieces of a lane. It doesn\'t always take the likeliest word, or it would always write the same sentence.',
            task: 'Press Write on, and watch the bars change with each word.', done: () => lab.wrote, show: () => pressLessonButton('Write on'),
            after: 'Read it closely. It sounds like its text, but it may not be true, because it only knows which words tend to follow each other. Bigger models with far more text do much better, and can still make things up.' },
        { id: 'health', title: 'The same recipe, another job', setup: () => { if (lab.name !== 'Health') openNetwork('Health'); }, spot: 'Runaway process',
            text: 'Lesson 1 put things into groups. Guessing what comes next is another job. A third is to learn what normal looks like, and to notice when something doesn\'t fit. This network squeezes six server readings through two neurons and tries to repeat them. It only ever sees healthy servers. (The readings are made up.)',
            task: 'Press Train, stop after 60 epochs or so, then press Runaway process.', done: () => lab.fault === 'RunawayProcess' && lab.net.epoch >= 60, show: () => { if (lab.net.epoch < 60) { stopTraining(); lab.net.train(lab.data, 100, 3000); updateEverything(); } pressLessonButton('Runaway process'); },
            after: 'It repeats healthy readings well and fails at these. The failure is the signal: the amber lines show what it expected. Predicting a number, such as a price, works with the same recipe too.' },
        { id: 'not', title: 'When not to use a network',
            text: 'If you can write the rule yourself, write the rule. A network needs many examples, can\'t say why it chose an answer, and can be badly wrong about things unlike its examples. It is also just one kind of machine learning. A decision tree asks a chain of yes or no questions, and nearest neighbors looks up the most similar past cases. For ordinary tables of numbers, those are often a better first try. Lesson 17 lets you try them.' }
    ],
    20: [
        { id: 'surprise', title: 'How unsure is it?', setup: () => { prepareNetwork('Words', [16], 0.05, 3); setWordLesson(3); resetNetwork(); lossView.forgetEarlier(); showPressed(); }, spot: 'train',
            text: () => `This is the Next word network from lesson 16, looking back three words. Its loss is cross-entropy. It has not been trained yet, and its loss is about ${lab.net.loss(lab.data).toFixed(1)}. That is what you get when all ${lab.about.outputNames.length} words it knows get nearly the same share, so it might as well roll a die.`,
            task: 'Press Train and wait for 20 epochs.', done: () => lab.net.epoch >= 20, show: startTraining,
            after: () => { const loss = lab.net.loss(lab.test); return `On sentences it has never seen, the loss is now about ${loss.toFixed(1)}. That is as unsure as choosing between ${Math.round(Math.exp(loss))} equally likely words, and no longer between ${lab.about.outputNames.length}. Nobody wrote a label for this. The text was enough.`; } },
        { id: 'long', title: 'Too much of the same text', setup: () => { if (lab.name !== 'Words' || lab.own || lab.lookBack !== 3) { prepareNetwork('Words', [16], 0.05, 3); setWordLesson(3); resetNetwork(); lossView.forgetEarlier(); showPressed(); } else stopTraining(); }, spot: 'train',
            text: 'Its text has only about 100 sentences. Let it read them again and again. The loss in the graph is for its own sentences, and that keeps falling. But the Lab also checks sentences that it has never seen.',
            task: 'Press Train and keep going until the loss on unseen sentences has clearly gone up again.', done: () => !!lab.bestUnseen && lab.net.epoch > lab.bestUnseen.epoch + 15 && lab.unseen > 1.06 * lab.bestUnseen.loss, show: startTraining,
            after: () => `On unseen sentences the loss was lowest around epoch ${lab.bestUnseen.epoch}, at ${lab.bestUnseen.loss.toFixed(2)}. Now it is ${lab.unseen.toFixed(2)}. The network is learning its own sentences by heart. Large models face the same problem, and the main answer is far more text.` }
    ]
};

const allSteps = lesson => labSteps[lesson] || carSteps[lesson];
const courseStep = () => allSteps(lab.course.lesson)[lab.course.step];
const spots = { network: 'networkPicture', weights: 'weights', rate: 'rateBox' };
const findSpot = name => name && ($(spots[name] || name) || [...$('lessonButtons').children].find(b => b.textContent === name));
function clearSpot() { lab.spot?.classList.remove('spot'); lab.spot = null; }

/** Opens a step of a lesson. Its number is kept, so the lesson opens there the next time. */
function openStep(lesson, step) {
    lab.course = { lesson, step, done: false };
    keepStep(lesson, step);
    showStepList();
    const car = !!courseStep().look;
    $('lab').hidden = car;
    $('car').hidden = !car;
    if (car) openCar(); else openLabStep();
}

function closeSteps() {
    if (!lab.course) return;
    clearSpot();
    lab.course = lab.change = null;
}

function openLabStep() {
    const step = courseStep();
    stopWalk();
    clearSpot();
    Object.assign(lab, { seen: {}, compared: false, change: null });
    step.setup?.();
    lab.change = null;
    lab.stepEpoch = lab.net.epoch;
    lab.spot = findSpot(step.spot);
    lab.spot?.classList.add('spot');
    updateCourseText();
}

/** The numbers above the network: which step this is, and which are done. */
function showStepList() {
    const { lesson, step: at } = lab.course;
    $('tabs').setAttribute('aria-label', 'Steps');
    $('tabs').replaceChildren(...allSteps(lesson).map((s, i) => {
        const done = !!s.task && isStepDone(lesson, s.id);
        return make('button', { type: 'button', class: `step${i === at ? ' on' : ''}${done ? ' done' : ''}`, title: s.title, 'aria-current': i === at ? 'step' : null, 'aria-label': `Step ${i + 1}: ${s.title}${done ? ' (done)' : ''}`, onclick: () => moveTo(i) }, String(i + 1));
    }), make('span', { class: 'step-title' }, courseStep().title));
}

function updateCourseText() {
    const { step: at, lesson, done } = lab.course, step = courseStep(), steps = labSteps[lesson], last = at === steps.length - 1;
    const after = typeof step.after === 'function' ? step.after() : step.after;
    guide.show({ kicker: `Step ${at + 1} of ${steps.length}`, title: step.title, text: typeof step.text === 'function' ? step.text() : step.text, task: done ? after : step.task, done, tone: 'amber', linked: true });
    if (step.curve) updateCurve(); else guide.setCurve(null);
    const waiting = step.task && !done;
    guide.buttons([
        at && { text: 'Back', click: () => moveTo(at - 1) },
        waiting && (step.compare ? { text: 'Compare settings', click: () => showCompare(), primary: true } : { text: 'Do it for me', click: step.show }),
        // On a small screen the place it points at can be further down. Train and Step are always in view.
        waiting && isNarrow() && lab.spot && !lab.spot.closest('.run') && { text: 'Show me where', click: () => lab.spot?.scrollIntoView({ behavior: smooth(), block: 'center' }) },
        !last && { text: waiting ? 'Skip' : 'Next', click: () => moveTo(at + 1), primary: !waiting },
        last && { text: 'Go on with the lesson', click: leaveSteps, primary: !waiting },
        last && !waiting && { text: 'Explore this network', click: exploreHere }
    ]);
}

function moveTo(step) { openStep(lab.course.lesson, step); showTop(); }

/** Notices when the learner has done what the step asks for. */
function updateCourse() {
    if (!lab.course) return;
    const step = courseStep();
    if (step.task && !lab.course.done && step.done()) {
        lab.course.done = true;
        lab.change = null;
        clearSpot();
        markStepDone(lab.course.lesson, step.id);
        showStepList();
        updateCourseText();
        announce(`Done. ${guide.task.textContent}`);
    }
    else if (step.curve && !lab.change) updateCurve();
}
