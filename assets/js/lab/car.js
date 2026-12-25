// The steps in the Lab that belong to lessons 6 to 14: how a car learns to see. All scenes, pictures and
// networks here are our own and small. Every step trains its networks in the browser.
'use strict';

const car = { step: null, models: {}, queue: [], total: 1, progress: 0, frame: 0, sceneKind: null, turned: 10, join: 0, clicked: false, straight: false,
    bestSeparate: null, reported: 0, really: 0, ago: 0, last: 0, chosen: -1, open: false, ready: false };
// Every weight is one multiplication. Hidden layers have 12 neurons in these networks, and pictures 280 pixels.
const separateWork = 3 * (280 * 12 + 12), sharedWork = 280 * 12 + 36;
const crossingFrames = 8;

// ---- the networks ------------------------------------------------------------
// make prepares one. train works on it for a moment and returns how far it is, 0 to 1. score measures it when done.

function trainEpochs(m) {
    m.net.train(m.data, m.epochs - m.net.epoch, 30);
    return m.net.epoch / m.epochs;
}
const newHeads = questions => ({ net: Net.make([280, 12, questions.length], 'tanh', 'Sigmoid', 0.05, 1), data: carEngine.HighwayData(questions), questions, epochs: 12 });
const scoreHeads = m => carEngine.HighwayScore(m.net.ref, m.questions);
const newRoad = frames => ({ net: Net.make([24 * frames, 48, 14], 'tanh', 'Softmax', 0.01, 1), data: carEngine.CrossingData(frames), frames, epochs: 20 });
const scoreRoad = m => carEngine.CrossingScore(m.net.ref, m.frames);

const carModels = {
    Lane: { make: () => newHeads([0]), train: trainEpochs, score: scoreHeads },
    Others: { make: () => ({ ...newHeads([1]), second: newHeads([2]) }), train: m => m.net.epoch < m.epochs ? 0.5 * trainEpochs(m) : 0.5 + 0.5 * trainEpochs(m.second), score: m => [scoreHeads(m)[0], scoreHeads(m.second)[0]] },
    Shared: { make: () => newHeads([0, 1, 2]), train: trainEpochs, score: scoreHeads },
    Separate: {
        make: () => { const cameras = carEngine.NewCameras(); return { cameras, net: new Net(carEngine.CamerasNetwork(cameras), [8, 32, 5], 'tanh', 'Sigmoid', 0.05), data: carEngine.CamerasData(cameras), epochs: 30 }; },
        train: trainEpochs, score: m => [0, 3, 7].map(join => carEngine.CamerasScore(m.cameras, join))
    },
    Map: {
        make: () => ({ ref: carEngine.NewMapNetwork(), data: carEngine.MapData(4000, 1, 0, false), test: carEngine.MapData(200, 5, 0, false), epochs: 16, seen: 0, now: null }),
        train: m => carEngine.TrainMap(m.ref, m.data, m.epochs, 30),
        score: m => [[0, false], [10, false], [10, true]].map(([turned, straighten]) => carEngine.ScoreMap(m.ref, carEngine.MapData(500, 7777, turned, straighten)))
    },
    Glance: { make: () => newRoad(1), train: trainEpochs, score: scoreRoad },
    Memory: { make: () => newRoad(crossingFrames), train: trainEpochs, score: scoreRoad }
};
const scores = name => car.models[name]?.scores;

// ---- the steps -----------------------------------------------------------------
// parts: the system so far, + marks what is new. needs: networks the step trains. look: which screen to show.

const carSteps = {
    6: [
        { id: 'lane', title: 'Start with one camera and one question',
            parts: ['One camera', 'A small network', 'One answer'], look: 'Front', needs: ['Lane'],
            text: 'One camera, one picture at a time, and one question: how far are we from the middle of the lane? That is enough to stay in a lane on a quiet highway, and it is close to where the talk says they began.',
            why: 'This picture has only 280 pixels, so a plain layer that connects every pixel to every neuron still copes. With the 1,228,800 pixels from the text above it would not, and that is where filters come in.',
            task: 'Press Train and watch its answer meet the truth.',
            after: () => `It gets the lane right in ${share(scores('Lane')[0])} of 1,000 pictures it has never seen. Press New picture to try others.` }
    ],
    8: [
        { id: 'three', title: 'Every new question costs a whole network',
            parts: ['One camera', '+Three small networks', '+Three answers'], look: 'Front', needs: ['Lane', 'Others'],
            text: 'The network from lesson 6 finds the lane. Now ask two more things: is there a car right ahead, and is the light red? The lane network can\'t say. The obvious fix is one more network for each question. It works, but look at the work for each picture: every network starts from the raw picture and finds the same edges and shapes all over again.',
            why: 'A real car asks many questions many times a second, on a computer that has to fit in the car. Paying the full price for each one runs out of time.',
            task: 'Press Train to add the two extra networks.', after: 'Three questions, three networks, three times the work.' },
        { id: 'share', title: 'Look once, answer many times',
            parts: ['One camera', '+Shared backbone', '+Three heads'], look: 'Shared', needs: ['Lane', 'Others', 'Shared'],
            text: 'Now build the small version of a HydraNet: one backbone that turns the pixels into features, and three small heads that each answer one question.',
            why: 'What helps to find a lane line, such as edges and bright spots, also helps to find a car. So the expensive part only has to be done once.',
            task: 'Press Train to teach one network all three.', after: () => `The same three answers for ${share(sharedWork / separateWork)} of the work. Each extra question now adds only 12 multiplications.` }
    ],
    9: [
        { id: 'world', title: 'One camera is not enough, so use eight',
            parts: ['+Eight cameras', '+A network for each view', '+Hand-written merging'], look: 'World', needs: [], scene: 'Any',
            text: 'To pull out into traffic you have to see all around. From here on we look at a tiny flat world from above. Our car is the one in the middle, with the windshield. Eight cameras look out in a circle. To keep it small, each camera sees one row of eight pixels, and brighter means taller or closer. The strip below the map shows all 64 pixels.',
            why: 'What the car needs is the map: where things are, in meters. What it gets is the strip. Everything from here on is about getting from the strip to the map.' },
        { id: 'merge', title: 'Ask each camera, then combine',
            parts: ['+Eight cameras', '+A network for each view', '+Hand-written merging'], look: 'Separate', needs: ['Separate'], scene: 'Split',
            text: 'Let one network look at each camera view and report the vehicle it sees and where. Then rules written by hand put all reports on one map. It is the natural next step, and in the talk something like it was good enough for simple jobs.',
            why: 'We picked a scene that goes wrong. A truck this close spans several cameras. Each sees only a piece, has to guess the distance from it, and reports a vehicle of its own.',
            task: 'Press Train to teach the camera network.', after: () => `The dashed boxes are the reports: ${car.reported} for ${car.really} real ${car.really === 1 ? 'vehicle' : 'vehicles'}.` },
        { id: 'rules', title: 'No merging rule is right',
            parts: ['+Eight cameras', '+A network for each view', '+Hand-written merging'], look: 'Merging', needs: ['Separate'], scene: 'Split',
            text: 'Try to repair it by hand: when two reports are close together, call them one vehicle. Use the buttons to change how close. A small distance leaves doubles. A large one swallows real cars that stand next to each other. The count can come out about right on average while the map stays just as wrong.',
            why: 'The rules only see the reports. Whatever a camera left out, such as "this may be part of something longer", is gone before the merging starts. In the talk, code like this also needed endless tuning.' }
    ],
    10: [
        { id: 'map', title: 'Let one network draw the map',
            parts: ['Eight cameras', 'Shared backbone', '+Attention', '+Map'], look: 'Map', needs: ['Separate', 'Map'], scene: 'Any',
            text: 'Give all the cameras to one network and train it on the answer we really want: the map. Nobody writes a merging rule. Training takes about half a minute on most computers and longer on a phone, because here every square of the map has to learn where to look.',
            why: 'The map score is 100% when every square is right. It counts both missed squares and invented ones. Red squares are where the network thinks something is, and the outlines show what is really there.',
            task: 'Press Train and watch the red squares find the vehicles.', after: () => `The map score is ${share(scores('Map')[0])}, against ${share(car.bestSeparate)} for the best hand-written rule.` },
        { id: 'look', title: 'Where does this square look?',
            parts: ['Eight cameras', 'Shared backbone', '+Attention', '+Map'], look: 'Attention', needs: ['Separate', 'Map'], scene: 'Any',
            text: 'Here are the queries and keys from the lesson at work. Each square of the map has a query, and each of the 64 camera pixels has a key. Where they match, the square looks hard. Elsewhere it hardly looks.',
            why: 'Nobody told the squares which camera faces which way. They worked it out from examples. In this small network, a square always looks in the same places. In the network from the talk, what is in the picture also changes where it looks.',
            task: 'Press a square on the "What the network thinks" map. Blue shows where it looks.', done: () => car.clicked, show: () => selectSquare(24),
            after: 'It looks mostly towards itself, across camera borders if it has to. Try the corners, and squares near the car.' }
    ],
    11: [
        { id: 'turned', title: 'Crooked cameras, straight pictures',
            parts: ['Eight cameras', '+Straighten', 'Shared backbone', 'Attention', 'Map'], look: 'Turned', needs: ['Separate', 'Map'], scene: 'Any',
            text: 'The squares learned where to look for perfectly mounted cameras. Here every camera is turned by 10 degrees. Everything lands beside its place, and the score drops. The fix is simple geometry: before the network sees it, shift each picture to what a perfectly placed camera would have seen.',
            why: 'The network can\'t know that the cameras are turned, but we can measure it. If you know a rule exactly, use it, and leave the network the part nobody can write down.',
            task: 'Press Straighten the pictures.', done: () => car.straight, show: () => setStraight(true),
            after: () => `From ${share(scores('Map')[1])} back to ${share(scores('Map')[2])}.` }
    ],
    12: [
        { id: 'hidden', title: 'Out of sight, out of mind',
            parts: ['Eight cameras', 'Straighten', 'Shared backbone', 'Attention', '+Memory', 'Map'], look: 'Glance', needs: ['Glance'], drive: true,
            text: 'So far, every picture is a fresh start. Watch the car pass behind the parked truck. For a moment no camera can see it. A person knows that it is still there. A network that only gets the present moment can\'t know, so it can only guess. It can\'t tell a moving car from a parked one either.',
            why: 'This is not a weak network. The answer simply isn\'t in the picture. When the information is missing from the input, more training can\'t help.',
            task: 'Press Train. This network says where on the far road the car is.', after: () => `It is within 2 meters ${share(scores('Glance')[0])} of the time while the car is in view, and ${share(scores('Glance')[1])} while it is hidden. Watch the red smear behind the truck.` },
        { id: 'remember', title: 'Remember the last few moments',
            parts: ['Eight cameras', 'Straighten', 'Shared backbone', 'Attention', '+Memory', 'Map'], look: 'Memory', needs: ['Glance', 'Memory'], drive: true,
            text: 'Keep the last eight moments in a time queue, about three seconds, and give the network all of them. Now it can see on which side the car went in, and how fast. So it can work out where it must be, even with nothing to see.',
            why: 'We changed what the network gets, not how big its hidden layer is. That is often the better fix: first ask whether the input contains the answer.',
            task: 'Press Train, then compare the two maps.', after: () => `Hidden cars are now found ${share(scores('Memory')[1])} of the time, up from ${share(scores('Glance')[1])}.` }
    ],
    14: [
        { id: 'together', title: 'The first idea and the last, side by side',
            parts: ['Eight cameras', 'Straighten', 'Shared backbone', 'Attention', 'Memory', 'Heads'], look: 'Together', needs: ['Separate', 'Map', 'Memory'], drive: true,
            text: 'The same cameras, the same moment. On the map called "Camera by camera", each camera reports on its own and rules combine the reports. "One map with memory" is drawn from all cameras, and memory keeps track of the car on the far road. Watch what happens as it passes behind the truck.',
            why: 'The squares near us come from the attention network, and the far road from the memory network. We trained those two apart to keep it quick. In Tesla\'s system it is one network, so every part learns to help the final answer.',
            task: 'This needs networks from earlier lessons. Press Train.', after: 'Each part is here because the version before it broke in a way you have now seen.' }
    ]
};

// ---- what is on the screen -------------------------------------------------------

function newCarScene(kind) {
    carEngine.NewScene(kind === 'Split' && scores('Separate') ? car.models.Separate.cameras : null);
    car.turned = Math.random() < 0.5 ? 10 : -10;
}

function setUpCar() {
    car.guide = new Guide($('carGuide'));
    car.front = new FrontView($('carFront'));
    car.left = new RoadView($('carLeft'), 'What is really there');
    car.middle = new RoadView($('carMiddle'), 'What the network thinks');
    car.right = new RoadView($('carRight'), 'One map with memory');
    car.middle.onSquare = selectSquare;
}

function showFront() {
    const pixels = carEngine.Picture(), truth = carEngine.PictureTruth(), { Lane, Others, Shared } = car.models, said = car.step.look === 'Shared' ? Shared ? Shared.net.predict(pixels) : [null, null, null]
        : [Lane ? Lane.net.predict(pixels)[0] : null, Others ? Others.net.predict(pixels)[0] : null, Others ? Others.second.net.predict(pixels)[0] : null];
    // The lane is about 3.6 meters wide, and the pictures drift up to 1 meter either way.
    const words = (q, v) => q ? v >= 0.5 ? 'yes' : 'no' : `${Math.abs(2 * v - 1).toFixed(1)} m ${v < 0.5 ? 'left' : 'right'}`;
    car.front.set(pixels, ['Off the middle', 'A car ahead?', 'A red light?'].slice(0, onlyLane() ? 1 : 3).map((name, q) => [name, said[q] == null ? 'can\'t say' : words(q, said[q]), words(q, truth[q]), said[q] == null ? null : carEngine.AnswerRight(q, said[q], truth[q])]));
}

/** Lesson 6 asks for the lane alone. The other two questions, and what they cost, come in lesson 8. */
const onlyLane = () => car.step.needs.length === 1;

function showHeadBars() {
    const shared = car.step.look === 'Shared', all = shared ? scores('Shared') || [] : [scores('Lane')?.[0], ...(scores('Others') || [])];
    showBars($('carFacts'), shared ? 'One network, three heads' : 'How often it is right', ['Lane', 'Car ahead', 'Red light'].slice(0, onlyLane() ? 1 : 3).map((name, q) => [name, all[q] ?? null, share(all[q]), 'after']),
        'Measured on 1,000 pictures it has never seen.\n\nThese drawn pictures are far easier than a real road, so nearly every answer is right.' + (onlyLane() ? '' : ' The point here is the cost.'));
    const count = (scores('Lane') ? 1 : 0) + (scores('Others') ? 2 : 0);
    showBars($('carBars'), 'Work for each picture', shared
        ? [['Three separate networks', 1, whole(separateWork), 'before'], ['One backbone, three heads', scores('Shared') ? sharedWork / separateWork : null, whole(sharedWork), 'after']]
        : [[onlyLane() ? 'One network' : count ? plural(count, 'network') : 'No networks', count ? onlyLane() ? 1 : count / 3 : null, whole(separateWork / 3 * (onlyLane() ? 1 : count)), 'before']],
        'Counted in multiplications, one for each weight. That is most of the work a network does.' + (onlyLane() ? '' : '\n\nTesla\'s cameras delivered 1280 by 960 pixels, 36 times a second. At that size, doing the same work three times really hurts.'));
}

function showCarViews() {
    const { look, drive } = car.step, front = look === 'Front' || look === 'Shared', together = look === 'Together';
    for (const [id, on] of [['carFront', front], ['carLeft', !front], ['carMiddle', !front], ['carFacts', front], ['carRight', together], ['carBars', !together]]) $(id).hidden = !on;
    if (front) { showFront(); showHeadBars(); }
    else if (drive) showCrossing();
    else showStill();
}

function showStill() {
    const { look } = car.step, turned = look === 'Turned' ? car.turned : 0, vehicles = carEngine.SceneBoxes(), seen = carEngine.SeeScene(turned);
    car.left.set({ title: 'What is really there', legend: turned ? 'The strip shows what the turned cameras see.' : 'The strip is what the cameras see: brighter is taller or closer.', vehicles, row: seen });
    const middle = what => car.middle.set({ vehicles, outline: true, row: seen, ...what });
    if (look === 'World') {
        middle({ title: 'What the car should work out', legend: 'The same scene as squares of about 3 meters: red where something stands.', squares: carEngine.SceneMap() });
        showBars($('carBars'), 'Three things that make it hard', [], 'Distance. The strip doesn\'t say how far away something is. A tall truck far off and a low car nearby can look the same.\n\nBorders. A long truck beside us can fill three cameras, and none of them sees all of it.\n\nHiding. Whatever stands behind something else isn\'t in any picture.\n\nPress New scene a few times and try to guess the map from the strip.');
        return;
    }
    if (look === 'Separate' || look === 'Merging') {
        const join = look === 'Merging' ? car.join : 0, reports = car.models.Separate ? carEngine.Detect(car.models.Separate.cameras, seen, join) : [];
        Object.assign(car, { reported: reports.length / 5, really: vehicles.length / 5 });
        middle({ title: 'What the cameras report', legend: car.models.Separate ? `Dashed: reported vehicles${join ? `, merged within ${join} meters` : ''}. Outlines: what is really there.` : 'The network has not been trained yet.', reports });
        showSeparateBars();
        return;
    }
    const map = car.models.Map, row = turned && car.straight ? carEngine.Straighten(seen, turned) : seen, chosen = look === 'Attention' ? car.chosen : -1, looking = chosen >= 0 && map;
    middle({ title: 'What the network thinks', row, squares: map ? carEngine.PredictMap(map.ref, row) : null, canChoose: look === 'Attention' && !!scores('Map'), chosen, look: looking ? carEngine.LookOf(map.ref, chosen) : null,
        legend: looking ? 'Blue: the directions and pixels this square looks at.' : map ? 'Red: how sure the network is that something is there.' : 'The network has not been trained yet.' });
    const s = scores('Map'), now = s ? s[0] : map?.now ?? null, best = car.bestSeparate;
    const rows = [['Camera by camera', best, share(best), 'before'], ['One network for the map', now, share(now), 'after']];
    if (look === 'Turned') rows.push(['The same, cameras turned', s?.[1] ?? null, share(s?.[1]), 'before'], ...(s && !car.straight ? [] : [['Turned, then straightened', s?.[2] ?? null, share(s?.[2]), 'after']]));
    showBars($('carBars'), 'Map score', rows, {
        Turned: 'Same network, same weights. Only the pictures changed.',
        Attention: 'The deeper the blue, the more that pixel counts for the square.\n\nMost squares look in a narrow beam. Those right beside the car take in much more.'
    }[look] || 'Measured on 500 scenes it has never seen.\n\nIt still makes mistakes. A distant or half-hidden car is hard to place with so few pixels, and this network is tiny.');
}

function showSeparateBars() {
    const s = scores('Separate'), merging = car.step.look === 'Merging', per = i => s[i][1].toFixed(1);
    const rows = [['No merging', 0], ['Merge within 3 m', 3], ['Merge within 7 m', 7]].slice(0, merging ? 3 : 1).map(([name, join], i) => [`${name}: map score`, s?.[i][0] ?? null, share(s?.[i][0]), merging && car.join === join ? 'before' : 'plain']);
    showBars($('carBars'), 'How good is the map?', rows, !s ? 'The map score is 100% when every square of the map is right, counting missed and invented ones.'
        : merging ? `Vehicles reported per scene: ${per(0)} without merging, ${per(1)} within 3 m, ${per(2)} within 7 m. Really there: ${s[0][2].toFixed(1)}.\n\nMerging fixes the count, but not the map.`
            : `Over 500 scenes, the cameras report ${per(0)} vehicles for every ${s[0][2].toFixed(1)} that are there.\n\nThe map score is 100% when every square of the map is right, counting missed and invented ones.`);
}

function showCrossing() {
    const { ago, step: { look } } = car, vehicles = carEngine.CrossingBoxes(ago), row = carEngine.CrossingRow(ago), base = { vehicles, outline: true, row };
    car.left.set({ title: 'What is really there', legend: vehicles.length < 10 ? 'The car is out of range.' : carEngine.CrossingHidden(ago) ? 'Right now, no camera can see the car.' : 'The car on the far road is in view.', vehicles, row });
    const spots = name => car.models[name] ? carEngine.CrossingSpots(car.models[name].net.ref, car.models[name].frames, ago) : null;
    if (look === 'Together') {
        car.middle.set({ ...base, title: 'Camera by camera', legend: 'Dashed: reported vehicles, merged within 3 meters.', reports: car.models.Separate ? carEngine.Detect(car.models.Separate.cameras, row, 3) : [] });
        // The far road belongs to the memory network, so its rows are left to it.
        car.right.set({ ...base, title: 'One map with memory', legend: 'Red: how sure the networks are. Outlines: what is really there.', squares: car.models.Map ? carEngine.PredictMap(car.models.Map.ref, row).fill(0, 0, 20) : null, spots: spots('Memory') });
        return;
    }
    const which = look === 'Glance' || !car.models.Memory ? 'Glance' : 'Memory';
    car.middle.set({ ...base, title: which === 'Glance' ? 'Only the present moment' : 'With the last eight moments', legend: car.models[which] ? 'Red: where on the far road it thinks the car is.' : 'The network has not been trained yet.', spots: spots(which) });
    const pair = (name, label, kind) => ['in view', 'hidden'].map((where, k) => [`${label}, car ${where}`, scores(name)?.[k] ?? null, share(scores(name)?.[k]), kind]);
    showBars($('carBars'), 'Within 2 meters of the truth', [...pair('Glance', 'Only now', 'before'), ...(look === 'Memory' ? pair('Memory', 'With memory', 'after') : [])],
        look === 'Glance' ? 'Measured on 1,500 crossings it has never seen.\n\nWhile the car is hidden, the best it can do is to spread its guess over the truck\'s shadow.' : 'Measured on 1,500 crossings neither has seen.');
}

function selectSquare(cell) { Object.assign(car, { clicked: true, chosen: cell }); showCarViews(); updateCarStep(); }
function setStraight(on) { car.straight = on; showCarViews(); updateCarStep(); }

// ---- moving through the course -----------------------------------------------------

const missing = () => car.step.needs.filter(name => !scores(name));

function openCar() {
    if (!car.ready) { car.ready = true; carEngine.NewPicture(); newCarScene('Any'); car.ago = carEngine.NewCrossing(); }
    Object.assign(car, { open: true, step: courseStep(), queue: [], clicked: false, straight: false, join: 0, chosen: -1, last: performance.now() });
    $('pipeline').replaceChildren(...car.step.parts.map(p => make('li', { class: p[0] === '+' ? 'new' : '' }, p.replace('+', ''))));
    const { scene } = car.step;
    if (scene && (car.sceneKind !== scene || scene === 'Split')) { car.sceneKind = scene; newCarScene(scene); }
    showCarViews();
    updateCarStep();
}
function closeCar() { car.open = false; car.queue = []; }

/** The words and buttons under the pictures. */
function updateCarStep() {
    const { step: at, lesson } = lab.course, { step: s } = car, steps = carSteps[lesson], training = car.queue.length > 0, needs = missing().length > 0, done = !needs && (!s.done || s.done());
    const last = at === steps.length - 1, earlier = 'This needs networks from earlier in the course. Press Train.';
    const task = training ? `Training: ${Math.floor(100 * car.progress)}%` : needs ? s.done ? earlier : s.task ?? earlier : done ? typeof s.after === 'function' ? s.after() : s.after : s.task;
    if (done && s.task && !isStepDone(lesson, s.id)) { markStepDone(lesson, s.id); showStepList(); }
    car.guide.show({ kicker: `Step ${at + 1} of ${steps.length}`, title: s.title, text: s.text, why: s.why, task, done, tone: 'amber', linked: true });
    car.guide.buttons([
        at && { text: 'Back', click: () => moveTo(at - 1) },
        training ? { text: 'Stop', click: () => { car.queue = []; showCarViews(); updateCarStep(); } } : needs && { text: 'Train', click: startCarTraining, primary: true },
        !needs && !done && (s.look === 'Turned' ? { text: 'Straighten the pictures', click: () => setStraight(true), primary: true } : { text: 'Do it for me', click: s.show }),
        !last && { text: done ? 'Next' : 'Skip', click: () => moveTo(at + 1), primary: done },
        last && { text: 'Go on with the lesson', click: leaveSteps, primary: done },
        ...training ? [] : [
            (s.look === 'Front' || s.look === 'Shared') && { text: 'New picture', click: () => { carEngine.NewPicture(); showCarViews(); } },
            s.scene && { text: 'New scene', click: () => { newCarScene(s.scene); showCarViews(); updateCarStep(); } },
            ...s.look === 'Merging' && !needs ? [['No merging', 0], ['Within 3 m', 3], ['Within 7 m', 7]].map(([text, join]) => ({ text, on: car.join === join, click: () => { car.join = join; showCarViews(); updateCarStep(); } })) : [],
            s.look === 'Turned' && car.straight && { text: 'Turn them again', click: () => setStraight(false) }]
    ]);
}

// ---- training ------------------------------------------------------------------------

function startCarTraining() {
    car.queue = missing();
    car.total = car.queue.length;
    car.progress = 0;
    updateCarStep();
}

/** One moment of training, so that the page keeps answering. */
function trainCar() {
    const name = car.queue[0], recipe = carModels[name];
    if (!car.models[name]) { car.models[name] = recipe.make(); return; }
    const m = car.models[name], part = recipe.train(m);
    car.progress = (car.total - car.queue.length + part) / car.total;
    if (name === 'Map' && carEngine.MapEpoch(m.ref) !== m.seen) { m.seen = carEngine.MapEpoch(m.ref); m.now = carEngine.ScoreMap(m.ref, m.test); }
    if (part < 1) return;
    m.scores = recipe.score(m);
    if (name === 'Separate') car.bestSeparate = Math.max(...m.scores.map(s => s[0]));
    m.data = m.test = null;
    if (m.second) m.second.data = null;
    car.queue.shift();
    if (name === 'Separate' && car.step.scene === 'Split') newCarScene('Split');
    showCarViews();
    updateCarStep();
    if (!car.queue.length) announce(`Training finished. ${car.guide.task.textContent}`);
}

function carFrame(now) {
    const training = car.queue.length > 0;
    if (training) trainCar();
    if (car.step.drive) {
        car.ago -= Math.min(0.2, (now - car.last) / 1000) / 0.4;
        if (car.ago < 0) car.ago = carEngine.NewCrossing();
    }
    car.last = now;
    // Pictures cost time too, so while it trains they are redrawn less often.
    if (training && car.queue.length && ++car.frame % 5) return;
    if (training) updateCarStep();
    if (training || car.step.drive) showCarViews();
}
