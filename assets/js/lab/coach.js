// The coach: measures how a network is really doing, says what that means and what to try next.
'use strict';

/** 1, 2 or 5 times a power of ten, which are the stops on the slider. */
const nearbyRate = rate => rates.reduce((best, r) => Math.abs(Math.log(r / rate)) < Math.abs(Math.log(best / rate)) ? r : best);

function getAdvice(net, data, test) {
    const c = net.checkup(data, 300), epochs = net.epoch, { hidden, rate, activation: kind } = net, count = rowCount(data);
    const yesNo = net.output === 'Softmax' || net.output === 'Sigmoid' && net.sizes[net.layerCount] === 1;
    // Averaged over recent epochs, because a single one can be lucky or unlucky.
    const learned = epochs && c.guessLoss > 0 ? 1 - c.now / c.guessLoss : c.learned;
    const gain = epochs >= 8 && c.now > 0 ? c.before / c.now - 1 : 1;
    const right = share(c.accuracy), score = yesNo ? `It gets ${right} right.` : `It has removed ${share(learned)} of the error you get by always guessing the average.`;

    // Outputs without a limit of their own go wrong at much lower rates.
    const most = net.output === 'Sigmoid' ? 1 : 0.1;
    const lower = nearbyRate(Math.min(most, learned > 0.1 ? rate / 4 : rate / 10)), higher = nearbyRate(Math.max(rate, Math.min(most, rate * 5)));
    const useLower = { label: `Lower the learning rate to ${lower}`, rate: lower, fresh: !(learned > 0.1) }, freshLower = { ...useLower, fresh: true };
    const useTanh = rate > 0.2 ? { label: `Switch to tanh, rate ${lower}`, activation: 'tanh', rate: lower, fresh: true } : { label: 'Switch to tanh', activation: 'tanh', fresh: true };
    const say = (state, title, text, why, tries = [], mood = 'Bad') => ({ state, title, text, why, mood, tries: tries.filter(Boolean), learned, checkup: c });

    if (!epochs && net.touched) return say('Early', 'It has only just started', `It stopped before it had tried every example once. ${score}`, 'One epoch is one round through all the examples. Keep going and watch the red line.', [], 'Plain');
    if (!epochs) return say('New', 'It has not learned anything yet', `Every weight is a random number, so the answers are noise. ${score}`, 'Training will try each example, measure the mistake, and nudge the weights to make it smaller.', [], 'Plain');
    if (!Number.isFinite(c.now)) return say('BlewUp', 'The numbers blew up', 'The weights grew until they were too big to calculate with.', 'Each nudge was so large that it made the next mistake bigger, and so did the one after that.', [freshLower]);
    if (epochs < 12 && count < 1000) return say('Early', 'It has just started', `${epochs === 1 ? `After one epoch, the loss is ${formatShort(c.now)}.` : `Loss went from ${formatShort(c.first)} after the first epoch to ${formatShort(c.now)} after ${epochs}.`} ${score}`, 'A few epochs are too few to judge by. Keep going and watch the red line.', [], 'Plain');

    if (learned < 0.9) {
        if (c.hiddenNeurons && c.silent === c.hiddenNeurons)
            return say('AllSilent', 'Every hidden neuron has gone silent', `${c.hiddenNeurons === 1 ? 'The only hidden neuron says 0, whatever you show it.' : `All ${c.hiddenNeurons} hidden neurons say 0, whatever you show them.`} ${score}`, 'ReLU says 0 for any sum below zero, and it is flat there, so training gets no hint which way to move. Big steps can push every neuron into that zone, and they can\'t climb out.', [freshLower, useTanh]);
        if (c.hiddenNeurons && c.stuck >= 0.4 * c.hiddenNeurons && gain < 0.1)
            return say('Stuck', c.stuck === 1 ? 'A neuron is pushed to its limit' : 'Many neurons are pushed to their limit', `${c.hiddenNeurons === 1 ? 'The only hidden neuron gives' : `${c.stuck} of ${c.hiddenNeurons} hidden neurons give${c.stuck === 1 ? 's' : ''}`} nearly the same extreme answer to everything. ${score}`, `The sums got so large that they sit on the flat end of the ${kind} curve. A nudge there changes almost nothing, so learning stops. Steps that are too big usually cause this.`, [freshLower]);
        if (!hidden.length && gain < 0.02 && epochs >= 30)
            return say('NoHidden', 'It can only draw one straight line', `${score} The loss has stopped falling.`, 'Without a hidden layer, the network can only add up its inputs and compare the total with a limit. On a map that is one straight border. More training will not help. It needs neurons in between.', [{ label: 'Add a hidden layer', hidden: [8], fresh: true }]);
        const jumpy = c.jumpiness > 0.04 && c.worse > 0.3;
        if (jumpy && epochs >= 20 && learned < 0.1)
            return say('TooFast', 'The steps are too big', `The loss keeps jumping up and down, and it is no better than guessing. ${score}`, `Picture walking down into a valley with giant strides: you step over the bottom every time. The learning rate, ${rate}, sets the size of the stride.`, [useLower]);
        if (c.hiddenNeurons && c.hiddenNeurons < 4 && gain < 0.02 && epochs >= 60)
            return say('TooSmall', 'The network is too small for this', `${score} With ${plural(c.hiddenNeurons, 'hidden neuron')}, the loss has nearly stopped falling.`, 'Each hidden neuron can add one bend to the answer. With so few, it can\'t make the shape this problem needs.', [{ label: 'Use more neurons', hidden: hidden.map(n => Math.max(8, n)), fresh: true }]);
        if (c.silent >= 0.3 * c.hiddenNeurons && c.silent > 0 && gain < 0.02 && epochs >= 30)
            return say('SomeSilent', `${c.silent} of ${c.hiddenNeurons} hidden neurons ${c.silent === 1 ? 'does' : 'do'} nothing`, `${c.silent === 1 ? 'It says' : 'They say'} 0 for every example, and the loss has nearly stopped falling. ${score}`, 'ReLU gives 0 for any sum below zero, and a neuron that is always there gets no hint how to improve. The few that are left can\'t do the job. tanh has no dead zone like that.', [useTanh, { label: 'Start over', fresh: true }]);
        if (jumpy && gain < 0.02 && epochs >= 150)
            return say('Bouncing', 'It is bouncing around the answer', `The loss moves about ${share(c.jumpiness)} up or down each epoch but no longer gets lower overall. ${score}`, 'The steps are too big to settle into the best spot. Smaller ones, set by the learning rate, let it get closer.', [useLower]);
        // How many epochs until the loss halves at this pace.
        const size = clamp(Math.floor(epochs / 8), 1, 200), halving = gain > 0 ? Math.log(2) / Math.log(1 + gain) * size : Infinity;
        if (halving > 3 * epochs && epochs >= 30) {
            const slowCurve = kind === 'Sigmoid' && hidden.length;
            const why = slowCurve ? 'Sigmoid is gentle: at its steepest it passes on a quarter of the correction, and less with every layer. It often sits still for a long time and then suddenly drops.'
                : 'The loss often sits on a flat stretch before it drops. Small steps take a long time to cross it, so waiting can work, and bigger steps can be quicker.';
            const faster = higher > rate && { label: `Raise the learning rate to ${higher}`, rate: higher };
            const bigger = hidden.length && { label: 'Use more neurons', hidden: hidden.map(n => Math.min(32, n * 2)), fresh: true };
            return say('Slow', 'It is hardly moving', `${score} The loss has barely changed over the last ${whole(2 * size)} epochs.`, why, slowCurve ? [faster, useTanh] : learned > 0.25 ? [bigger, faster] : [faster, bigger], 'Slow');
        }
        return say('Improving', 'It is learning', `Loss fell from ${formatShort(c.first)} to ${formatShort(c.now)}. ${score}`, 'Each nudge makes the next guess a little less wrong. While the red line heads down, the best thing to do is wait.', [], 'Good');
    }

    if (test) {
        const unseen = net.accuracy(test), both = word => `It gets ${right} of its practice examples right${word} ${share(unseen)} of examples it has never seen.`;
        if (c.accuracy - unseen > 0.12) return say('Memorizing', 'It is memorizing, not learning', both(', but'), `With only ${whole(count)} examples, it can remember each one instead of finding what they have in common. This is called overfitting. The best cure is more examples.`, [], 'Slow');
        return say('Good', 'It works on examples it has never seen', both(' and'), 'That second number is the one that counts. The gap between the two is how much it memorized instead of learned.', [], 'Good');
    }
    if (c.jumpiness > 0.2 && epochs >= 60 && gain < 0.1)
        return say('GoodButRough', 'It has learned this, but it can\'t settle', `${score} The loss still jumps about ${share(c.jumpiness)} each epoch.`, 'It is near the best answer and keeps stepping past it. Many people start with big steps and finish with small ones.', [useLower], 'Good');
    if (gain >= 0.05 && learned < 0.99) return say('Polishing', 'It has the idea and is polishing it', score, 'The big mistakes are gone, so there is less to correct and each step helps less. That is why the line flattens out.', [], 'Good');
    return say('Good', 'It has learned this', score, yesNo ? 'The network is big enough for the shape of the problem, and the steps are small enough to settle. More training will change little.'
        : 'More training will change little. What is left may be randomness in the data, which no network can predict.', [], 'Good');
}

function showAdvice(advice) {
    lab.advice = advice;
    if (lab.course || lab.change) return;
    const tone = { Good: 'green', Slow: 'amber', Plain: 'blue' }[advice.mood] || 'red-text';
    if (advice.state === 'New') {
        guide.show({ kicker: 'What this is', title: lab.about.title, text: lab.own ? lab.own() : `${lab.about.intro}\n${lab.about.kind}`, task: 'Press Train to start.', tone, linked: true });
        guide.buttons([]);
        return;
    }
    if (lab.name === 'Words') { showWordAdvice(advice, tone); return; }
    let { text, why } = advice;
    if (lab.name === 'Health' && advice.mood === 'Good' && !(Math.min(...lab.hidden) < 6)) {
        text = 'It repeats the readings very well, maybe too well.';
        why = 'There is no narrow spot in the middle, so it can copy each reading straight across without learning how they belong together. It would copy a fault just as happily.';
    }
    guide.show({ kicker: 'Coach', title: advice.title, text, why, tone });
    guide.buttons([...tryButtons(advice.tries), lab.name === 'Digits' && advice.state === 'Memorizing' && rowCount(lab.data) < 1500 && { text: 'Learn from 1,500', click: () => { pressLessonButton('Learn from 1,500'); startTraining(); }, primary: true }]);
}

const tryButtons = tries => tries.map((t, i) => ({ text: t.label, click: () => tryAdvice(t), primary: !i }));

/** Remembers the best moment on the sentences it doesn't learn from. */
function watchUnseen() {
    if (lab.name !== 'Words' || !lab.net.epoch) return;
    lab.unseen = lab.net.loss(lab.test);
    if (!lab.bestUnseen || lab.unseen < lab.bestUnseen.loss) lab.bestUnseen = { loss: lab.unseen, epoch: lab.net.epoch };
}

/** Guessing words needs its own words from the coach, because nobody can get them all right. */
function showWordAdvice(advice, tone) {
    let { title, text, why, tries } = advice;
    if (!['BlewUp', 'AllSilent', 'Stuck', 'TooFast', 'Early'].includes(advice.state) && lab.net.epoch >= 12) {
        const score = `It gets ${share(unseenRight())} of the next words right in sentences it has never seen.`;
        tone = 'amber';
        if (lab.bestUnseen && lab.net.epoch > lab.bestUnseen.epoch + 15 && lab.unseen > 1.06 * lab.bestUnseen.loss) {
            title = 'It has trained for too long';
            text = `The loss on its own sentences still falls. On sentences it has never seen, it was lowest around epoch ${whole(lab.bestUnseen.epoch)} and has grown since. ${score}`;
            why = 'It is learning its text by heart now, instead of how words follow each other. That is why people keep some text back and stop when the results on it get worse.';
            tries = [{ label: 'Start over and stop sooner', fresh: true }];
        }
        else if (lab.lookBack === 1) {
            title = 'One word is too little to go on';
            text = score;
            why = 'After "the" can come "server", "browser", "key" and many more. To know which, it has to see what came before. More training can\'t make up for something it isn\'t shown.';
            tries = [{ label: 'Let it look back 3 words', lookBack: 3 }];
        }
        else {
            title = 'It has learned how these sentences go';
            text = `${score} Press Write on and read what it makes of it.`;
            why = '100% isn\'t possible here: after "the browser checks the", several words are fine. It knows which words tend to follow each other, but not whether a sentence is true.';
            tries = [];
            tone = 'green';
        }
    }
    guide.show({ kicker: 'Coach', title, text, why, tone });
    guide.buttons([...tryButtons(tries)]);
}

function updateCoach(now) {
    if (!lab.data) {
        lab.advice = null;
        if (lab.course) return;
        guide.show({ kicker: 'Coach', title: 'Nothing to learn from yet', text: 'Pick a color and press the map to add dots. A network needs examples of both colors.', tone: 'blue' });
        guide.buttons([]);
        return;
    }
    const advice = getAdvice(lab.net, lab.data, lab.test);
    // The verdict goes by the training so far, which says nothing about weights changed by hand since then.
    if (handEdited() && !lab.running) {
        const { loss, guessLoss } = advice.checkup;
        if (loss > lastLoss() + 0.1 * guessLoss) { lab.heard = null; showEdited(advice); return; }
    }
    watchUnseen();
    // While it trains, a verdict has to hold for two looks in a row, so the words don't flicker.
    if (!now && lab.advice && advice.state !== lab.advice.state && advice.state !== lab.heard && lab.advice.state !== 'New') { lab.heard = advice.state; return; }
    lab.heard = advice.state;
    showAdvice(advice);
}

/** True from a change by hand until the next epoch: the last training results no longer describe the network. */
const handEdited = () => !!lab.edited && lab.net.epoch > 0 && lab.edited.epoch === lab.net.epoch;

const lastLoss = () => engine.LossAt(lab.net.ref, lab.net.epoch - 1);

function showEdited(advice) {
    // As with a new network, the coach's next words don't have to wait.
    lab.advice = { ...advice, state: 'New' };
    if (lab.course || lab.change) return;
    const dots = lab.edited.what === 'dots';
    guide.show({ kicker: 'Coach', tone: 'blue', title: dots ? 'It hasn\'t learned from the new dots yet' : 'It hasn\'t trained since you changed it', text: `The loss was ${formatLoss(lastLoss())} after training. With ${dots ? 'the new dots' : 'your change'} it is ${formatLoss(lab.net.loss(lab.data))}${dots ? ', because it has never trained on them' : ', so the answers got worse'}.`,
        why: dots ? 'Adding an example doesn\'t change the network. Only training moves the weights, and with them the border.'
            : lab.edited.what === 'activation' ? 'The weights are the same, but they were learned for another curve. Press Train and watch them adapt to this one.'
            : 'What it had learned is in the weights, and some of them are different now. Press Train and watch it repair them.' });
    guide.buttons([]);
}

function updateCurve() {
    if (lab.change) return;
    const { layer, index } = netView, kind = layer === lab.net.layerCount ? lab.net.output : lab.net.activation;
    // Softmax compares all outputs with each other, so it has no curve of its own.
    if (kind === 'Softmax') guide.setCurve(null); else guide.setCurve(kind, neuronSum(layer, index));
}

function setRate(rate) { lab.net.rate = rate; showSliders(); }
function setActivation(name) { lab.net.activation = name; $('activation').value = name; }

/** Does what the coach suggested and trains again, so the difference shows at once. */
function tryAdvice(t) {
    stopTraining();
    lab.change = null;
    if (t.lookBack) setLookBack(t.lookBack);
    if (t.rate) setRate(t.rate);
    if (t.activation) setActivation(t.activation);
    if (t.hidden) lab.hidden = t.hidden;
    if (t.fresh) resetNetwork(); else lossView.keepAsEarlier();
    setNote('Trying it', `${t.label}. ${t.fresh ? 'It starts again from new random weights, so the gray line shows the run before.' : 'It carries on from where it was.'}`);
    startTraining();
}

// ---- explaining each change ------------------------------------------------------

const getSetup = () => ({ hidden: [...lab.hidden], activation: lab.net.activation, rate: lab.net.rate, net: lab.net, loss: lab.data ? lab.net.loss(lab.data) : 0, trained: lab.net.epoch, edited: lab.edited });
const sameSetup = (a, b) => a.hidden.join() === b.hidden.join() && a.activation === b.activation && Math.abs(a.rate - b.rate) < 1e-7;
const layersText = hidden => hidden.length ? `${plural(hidden.length, 'hidden layer')} (${hidden.join(', then ')} neuron${hidden[hidden.length - 1] === 1 ? '' : 's'})` : 'no hidden layer';
function weightCount(hidden) { const s = [lab.net.sizes[0], ...hidden, lab.net.sizes[lab.net.layerCount]]; return s.slice(1).reduce((sum, n, i) => sum + (s[i] + 1) * n, 0); }

/** Several changes in a row, with no training in between, count as one. So does one drag of a slider. */
function changeStart(kind, before) {
    const c = lab.change;
    return c && (!c.tried && c.epoch === before.trained || c.kind === kind && performance.now() - c.time < 1500) ? c.before : before;
}

function showChange(kind, before, title, text, why) {
    if (!lab.data) return;
    before = changeStart(kind, before);
    // A step that asks for this very change has its own words for it.
    if (lab.course && kind === 'Weights' && courseStep().spot === 'weights') return;
    if (lab.course && !lab.course.done && { addLayer: 'Layers', rate: 'Rate', activation: 'Activation' }[courseStep().spot] === kind) return;
    if (!before.weights && sameSetup(before, getSetup())) { lab.change = null; showGuide(); return; }
    lab.change = { kind, before, title, text, why, tried: lab.running, from: lab.net.epoch, loss: lab.net.loss(lab.data), epoch: lab.net.epoch, time: performance.now() };
    // The step's amber frame would point at something else meanwhile. showGuide brings it back.
    lab.spot?.classList.remove('spot');
    updateChange();
}

/** The last line follows the training, so the effect can be watched as it happens. */
function updateChange() {
    const c = lab.change;
    if (!c) return;
    if (lab.running) c.tried = true;
    const epochs = lab.net.epoch - c.from;
    let tone = 'blue', done = false, task = 'Press Train and watch the red loss line.';
    if (c.tried && epochs >= 1) {
        const now = lab.net.loss(lab.data), was = c.before.loss;
        task = `${plural(epochs, 'epoch')} later, the loss is ${formatLoss(now)}. `;
        if (!c.before.trained) task += `It was ${formatLoss(c.loss)} when you made the change, before any training.`;
        else task += `Before the change it was ${formatLoss(was)}, so it is ${now < was * 0.9 ? 'lower, which is better' : now > was * 1.1 ? 'higher, which is worse so far' : 'about the same'}.`;
        const advice = lab.advice = getAdvice(lab.net, lab.data, lab.test);
        if (advice.mood === 'Bad') task += ` The coach says: ${advice.title[0].toLowerCase()}${advice.title.slice(1)}.`;
        done = advice.mood === 'Good' && now < was * 1.1;
        if (done) tone = 'green';
    }
    guide.setCurve(c.kind === 'Activation' && lab.hidden.length ? lab.net.activation : null);
    guide.show({ kicker: 'You changed something', title: c.title, text: c.text, why: c.why, task, done, tone });
    guide.buttons([!sameSetup(c.before, getSetup()) && { text: 'Compare before and after', click: () => showCompare('Change') },
        { text: 'Undo', click: undoChange }, { text: lab.course ? 'Back to the step' : 'Back to the coach', click: () => { lab.change = null; showGuide(); } }]);
}

/** Whatever belongs in the guide when no change is being explained. */
function showGuide() {
    lab.spot?.classList.add('spot');
    if (lab.course) updateCourseText(); else { updateCurve(); updateCoach(true); }
}

/** Brings back settings, and the network that had them if there is one. */
function useSetup(setup) {
    stopTraining();
    lab.change = null;
    lab.hidden = [...setup.hidden];
    setRate(setup.rate);
    setActivation(setup.activation);
    if (!setup.net) lossView.keepAsEarlier();
    const net = setup.net || newNetwork();
    if (setup.weights) net.restoreWeights(setup.weights);
    net.activation = setup.activation;
    net.rate = setup.rate;
    useNetwork(net);
}

function undoChange() {
    const { before } = lab.change, moved = before.net === lab.net && (before.weights || before.activation !== lab.net.activation);
    const { layer, index } = netView;
    useSetup(before);
    if (layer <= lab.net.layerCount && index < lab.net.sizes[layer]) selectNeuron(layer, index);
    // Without training in between, the network is as it was, with or without an earlier change by hand.
    lab.edited = lab.net.epoch === before.trained ? before.edited : moved ? { epoch: lab.net.epoch, what: before.weights ? 'weights' : 'activation' } : null;
    updateStats();
    showGuide();
    setNote('Undone', before.weights ? 'Every weight is back to what it was before you changed it by hand.' : `Back to ${layersText(before.hidden)}, ${before.activation}, learning rate ${before.rate}.`);
}

function showLayerChange(before) {
    const now = lab.hidden, was = before.hidden, weights = `That makes ${whole(weightCount(now))} weights to learn instead of ${whole(weightCount(was))}.`;
    const hint = { Neuron: ' This problem needs only one straight border, so hidden layers mostly add work here.', XOR: now.length ? ' For this puzzle, one hidden layer is enough.' : '',
        Fault: ' Adding up the right words is often enough to find a cause, so this network works even without hidden layers. Compare settings shows it.',
        Words: ' Here the first layer gives every word its own set of weights, so words that are used alike can end up with similar ones.',
        Health: ' Here the narrow middle layer matters most: it forces the network to sum up six readings in a few numbers.' }[lab.name] || '';
    if (now.length > was.length) {
        if (now.length === 1) showChange('Layers', before, 'You added hidden layer 1', `The answer used to come straight from the inputs. ${now[0] === 1 ? 'Now one neuron sits in between, and the answer only gets to see what it finds.' : `Now ${now[0]} neurons sit in between. Each looks for something of its own, and the answer combines what they find.`} ${weights}`,
            `One neuron alone can only draw a straight border. Several together can draw corners and curves.${hint}`);
        else showChange('Layers', before, `You added hidden layer ${now.length}`, `Layer ${now.length} doesn't see the inputs. It works with what layer ${now.length - 1} found, so the network can build bigger ideas out of smaller ones. ${weights}`,
            `Deeper networks can draw more complicated shapes, but they take longer to train and memorize more easily.${hint}`);
        return;
    }
    showChange('Layers', before, 'You removed a hidden layer', now.length ? `The network is shallower now: ${layersText(now)}. The answer listens to layer ${now.length} directly. ${weights}` : `Nothing sits between the inputs and the answer any more. ${weights}`,
        (now.length ? 'A smaller network trains faster and memorizes less. If the problem needs the extra layer, the loss will stop at a higher level.' : 'Without hidden neurons, the network can only weigh the inputs against each other. On a map, that is one straight border.') + hint);
}

function showNeuronChange(before, layer, by) {
    const n = lab.hidden[layer], weights = `${whole(weightCount(lab.hidden))} weights in all, it had ${whole(weightCount(before.hidden))}.`;
    if (by > 0) showChange('Neurons', before, `You added a neuron to layer ${layer + 1}`, `Layer ${layer + 1} now has ${n} neurons: ${weights} The answers haven't changed yet, because nothing listens to the new neuron until you train.`,
        'Each neuron adds one more bend to what the network can draw. With too few, it can\'t make the shape. Extra ones cost time and make memorizing easier.');
    else showChange('Neurons', before, `You removed a neuron from layer ${layer + 1}`, `Layer ${layer + 1} now has ${plural(n, 'neuron')}: ${weights} ${n === 1 ? 'It keeps what it learned, but has' : 'The others keep what they learned, but have'} to make up for the missing one.`,
        'Fewer neurons means simpler shapes and less to train. Take away too many, and the loss gets stuck however long you train.');
}

/** Call before changing weights by hand. The weights are kept once for each change, not for every move of a slider. */
function editStart() {
    const before = getSetup();
    lab.edited = { epoch: lab.net.epoch, what: 'weights' };
    const start = changeStart('Weights', before);
    if (start.net === lab.net && !start.weights) start.weights = lab.net.copyWeights();
    return before.net === start.net ? start : before;
}

function showWeightChange(before, what) {
    if (!lab.data) return;
    const { layer, index } = netView, name = neuronName(layer, index), was = formatLoss(changeStart('Weights', before).loss), now = formatLoss(lab.net.loss(lab.data));
    const loss = was === now ? `The loss is still ${now}.` : `The loss went from ${was} to ${now} at once, without any training.`;
    if (what === 'random') showChange('Weights', before, `You gave ${name} new random weights`, `Whatever this neuron had learned is gone, and the rest of the network still counts on it. ${loss}`, 'Training can find it a new job. It may well end up doing something else than before.');
    else if (what === 'bias') showChange('Weights', before, `You set the bias of ${name} to 0`, `The bias is a push the neuron always gets. Now only its inputs decide. ${loss}`, 'Training is free to move the bias away from 0 again, if that lowers the loss.');
    else showChange('Weights', before, `You changed a weight of ${name}`, loss, 'Training does the same, but to every weight at once, and each time in the direction that makes the loss smaller.');
}

function showRateChange(before) {
    const { rate } = lab.net, was = changeStart('Rate', before).rate;
    if (Math.abs(rate - was) < 1e-7) {
        // Back to where it was. Another change may still stand.
        if (lab.change && !sameSetup(lab.change.before, getSetup())) updateChange(); else if (lab.change) { lab.change = null; showGuide(); }
        return;
    }
    const up = rate > was;
    showChange('Rate', before, `You ${up ? 'raised' : 'lowered'} the learning rate from ${was} to ${rate}`, `After each example, every weight moves a little to shrink the mistake. The learning rate sets how far. The steps are now ${short(up ? rate / was : was / rate, 1)} times ${up ? 'bigger' : 'smaller'} than before.`,
        up ? 'Bigger steps learn faster, until they jump over the answer. Then the loss line zigzags or shoots up.' : 'Smaller steps are safer and settle more precisely, but take longer to get anywhere.');
}

function showActivationChange(before) {
    const name = lab.net.activation;
    if (!lab.hidden.length) showChange('Activation', before, `You chose ${name}, but nothing uses it yet`, 'The activation is the curve inside hidden neurons, and this network has none. The result will be the same as before.', 'Add a hidden layer first. Then this choice starts to matter.');
    else showChange('Activation', before, `You switched the hidden neurons to ${name}`, `${activationNotes[name]} The weights stayed the same, so the answers shift until you train.`, 'Every hidden neuron adds up its inputs and then bends the total with this curve. The bend is what lets layers do more than a straight line.');
}
