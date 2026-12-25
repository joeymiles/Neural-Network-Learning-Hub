// The two networks that work with text: finding the cause of a support report, and guessing the next word.
'use strict';

/** Reports with known causes. Each word that at least two of them share becomes an input. */
function setReportLesson(lesson) {
    const list = which => engine.LessonTexts(lesson, which);
    lab.reports = { lesson, names: list('names'), causes: list('causes'), checks: list('checks'), fixes: list('fixes'), tests: list('tests'), others: list('others'),
        testCauses: engine.ReportCauses(lesson, true), learnCauses: engine.ReportCauses(lesson, false) };
    lab.about.inputNames = lab.reports.names;
    lab.about.outputNames = lab.reports.causes;
    lab.data = engine.LessonData(lesson, false);
    lab.test = engine.LessonData(lesson, true);
    lab.freshMap = true;
}

/** One input for each word at each place, and one output for each word that can come next. */
function setWordLesson(lookBack) {
    const lesson = engine.NewWordLesson(lab.text, lookBack), names = engine.LessonTexts(lesson, 'names');
    Object.assign(lab, { wordLesson: lesson, lookBack, starts: engine.LessonTexts(lesson, 'starts'), data: engine.LessonData(lesson, false), test: engine.LessonData(lesson, true) });
    lab.about.inputNames = Array.from({ length: lookBack }, (_, i) => lookBack - i).flatMap(place => names.map(n => `${n}, ${place} back`));
    lab.about.outputNames = names;
}

function setLookBack(words) {
    stopTraining();
    lab.writing = 0;
    setWordLesson(words);
    resetNetwork();
    showPressed();
}

// ---- the text boxes --------------------------------------------------------------

/** Cause is the known answer: -1 for a problem outside the lesson. */
function fillBox(id, text, cause, kind) {
    $(id).value = text;
    if (id === 'report') lab.report = { text: $(id).value, cause, kind };
    $(id).scrollTop = id === 'sentence' ? 1e6 : 0;
}
function setBox(...a) { fillBox(...a); showText(); }

/** -2 when nobody has said what the cause is. */
const knownCause = () => $('report').value === lab.report.text ? lab.report.cause : -2;

function showText() {
    updateSample();
    updateLessonView(true);
    updateWeights();
    if (!lab.course || courseStep().curve) updateCurve();
}

function showTestReport() {
    const i = lab.sample % lab.reports.tests.length;
    setBox('report', lab.reports.tests[i], lab.reports.testCauses[i], `test report ${i + 1}`);
}

/** Rows that stay where they are while the numbers change, so they can be read and pressed during training. */
function showBarsIn(root, rows, click) {
    while (root.children.length < rows.length) {
        const row = make(click ? 'button' : 'div', { class: 'guess', ...click ? { type: 'button', onclick: () => click(row.dataset.name) } : {} }, make('span'), make('i'), make('b'));
        root.append(row);
    }
    [...root.children].forEach((row, i) => {
        row.hidden = !rows[i];
        if (!rows[i]) return;
        const [name, part, text = name] = rows[i], [label, bar, number] = row.children;
        row.dataset.name = name;
        setText(label, text);
        setText(number, share(part));
        bar.style.setProperty('--share', part || 0);
    });
}
/** Each word is a text and a class. */
function showWords(root, words, none) {
    const key = JSON.stringify(words);
    if (root.dataset.key === key) return;
    root.dataset.key = key;
    root.replaceChildren(...words.length ? words.map(([text, kind]) => make('span', { class: `chip ${kind}` }, text)) : [make('span', { class: 'none' }, none)]);
}
const best = (shares, count) => shares.map((_, i) => i).sort((a, b) => shares[b] - shares[a]).slice(0, count);

// ---- finding a cause ---------------------------------------------------------------

function updateCauses(full) {
    if (!full && lab.frame % 6) return;
    const { causes, names, checks, fixes, lesson, learnCauses } = lab.reports, shares = answer(), row = lab.values[0], trained = lab.net.trained;
    const [first, ...others] = best(shares, 3), clues = engine.Clues(lab.net.ref, row, first), on = row.flatMap((v, i) => v ? [i] : []);
    showBarsIn($('causeBars'), [first, ...others].map(i => [causes[i], shares[i]]));
    $('untrained').hidden = trained;
    $('decided').hidden = !trained;
    // Words that hardly move the answer are left out.
    const decided = on.filter(i => Math.abs(clues[i]) > 0.1).sort((a, b) => Math.abs(clues[b]) - Math.abs(clues[a])).slice(0, 8);
    showWords($('clues'), decided.map(i => [names[i], clues[i] > 0 ? 'for' : 'against']), on.length ? 'none stands out' : 'none: it knows no word of this report');
    setText($('knows'), `knows ${on.length} of ${plural(engine.CountWords($('report').value), 'word')}`);
    const known = knownCause(), right = known === first;
    setText($('truth'), known === -2 ? '' : known === -1 ? 'None of its causes fits. It has to pick one anyway.' : right ? 'Right. It had never seen this report.' : `Wrong. The cause was: ${causes[known]}`);
    $('truth').classList.toggle('right', right);
    // A fix for a problem that it can't know would only mislead.
    const show = trained && known !== -1 && on.length > 0;
    for (const [id, text] of [['check', checks[first]], ['fix', fixes[first]]]) { setText($(id), text); $(id).parentElement.hidden = !show || !text; }

    // A long fix needs the room of the least likely causes. A window too small even for that scrolls.
    const rows = [...$('causeBars').children], view = $('causes').closest('.view');
    if (view.scrollHeight - view.clientHeight < 60) for (const r of rows.slice(1).reverse()) if (view.scrollHeight > view.clientHeight + 1) r.hidden = true;

    if ($('reportMap').hidden) return;
    views.Reports.set(engine.ReportMap(lab.net.ref, lesson, row, lab.freshMap), learnCauses, causes);
    lab.freshMap = false;
    setText($('hint'), trained ? 'Dots: practice reports. Amber ring: the report above.' : 'Not trained yet, so the causes are still mixed up.');
}

function showMap(on) {
    for (const b of $('lessonButtons').children) if (b.textContent === (on ? 'Show map' : 'Show fix')) b.textContent = on ? 'Show fix' : 'Show map';
    $('reportMap').hidden = !on;
    $('causes').hidden = on;
    if (!on) setText($('hint'), '');
    updateLessonView(true);
}

// ---- guessing words -------------------------------------------------------------------

function updateGuesses() {
    if (lab.running && lab.frame % 6) return;
    const names = lab.about.outputNames, shares = answer(), seen = engine.SentenceWords($('sentence').value).slice(-lab.lookBack);
    setText($('sees'), lab.lookBack === 1 ? 'It sees only the last word:' : `It sees only the last ${lab.lookBack} words:`);
    showWords($('seen'), seen.map(w => names.includes(w) ? [w, 'for'] : [`${w} (new to it)`, 'new']), 'none, so this is how a sentence starts');
    setText($('expects'), lab.net.trained ? 'What it expects next. Press a word to add it.' : 'Not trained yet, so these are random.');
    showBarsIn($('guesses'), best(shares, 8).map(i => [names[i], shares[i], { '.': '(end of sentence)', ',': '(comma)' }[names[i]]]), word => { lab.writing = 0; addWord(word); });
}

function addWord(word) {
    let text = $('sentence').value.trimEnd();
    // Only the newest sentences are kept, so the box doesn't fill up.
    if (text.length > 160 && text.endsWith('.')) text = '';
    stopWalk();
    setBox('sentence', word === '.' || word === ',' ? text + word : text ? `${text} ${word}` : word);
}

/** Guess a word, add it, and use the longer text for the next guess. */
function stepWriting() {
    const word = lab.about.outputNames[engine.Pick(answer(), 0.7)];
    lab.writing = word === '.' ? 0 : lab.writing - 1;
    addWord(word);
    if (lab.writing) return;
    lab.wrote = true;
    setNote('It wrote that', 'Each word was picked by its chance, like drawing from a hat with more tickets for likely words. Press Write on again and it may turn out differently.');
}

// ---- the buttons -------------------------------------------------------------------------

const textButtons = {
    'New report'() {
        lab.sample = (lab.sample + 1) % lab.reports.tests.length;
        showTestReport();
        setNote('A new report', `One of ${lab.reports.tests.length} that were kept back. The network has never learned from it, so this is a fair test.`);
    },
    'Unknown problem'() {
        const { others } = lab.reports;
        lab.other = (lab.other + 1 || 0) % others.length;
        setBox('report', others[lab.other], -1, 'a problem of another kind');
        setNote('A problem of another kind', 'It never learned about this. It can\'t say "I don\'t know", so it picks one of its causes anyway, and may sound very sure. Being sure and being right are two things.');
    },
    'Show map'() {
        showMap(true);
        setNote('Reports as dots', `A map with ${lab.reports.names.length} directions, one per word, can't be drawn. This flattens what the last hidden layer says into two. Some groups overlap here that the network can still tell apart.`);
    },
    'Show fix'() { showMap(false); setNote('Back to the answer', 'The causes it finds likeliest for the report in the box, and the words that decided it.'); },
    'Sample CSV'() { loadSampleReports(true); },
    'First reports'() { loadSampleReports(false); },
    'Sample text'() { loadSampleText(true); },
    'First text'() { loadSampleText(false); },
    'Write on'() {
        lab.writing = 14;
        lab.wordAt = 0;
        setNote('Writing', 'It guesses a word, adds it, and guesses again from the longer text.');
    },
    'Look back 1'() { setLookBack(1); setNote('One word back', 'A fresh network that sees only the word before. After "the", nearly anything can follow. Train it and see how far it gets.'); },
    'Look back 3'() { setLookBack(3); setNote('Three words back', 'A fresh network that sees the last three words, so it has three times as many inputs. Train it and compare.'); }
};

/** What loads a sample file, and what goes back to the examples the network came with. */
const sampleButtons = [['Sample CSV', 'First reports'], ['Sample text', 'First text']];

/** The sample is part of this site and made up. Visitors can't load files of their own. */
function loadSampleReports(sample) {
    stopTraining();
    const { file, csv } = LAB_SAMPLES.reports;
    setReportLesson(sample ? lab.csvReports ??= engine.NewReportLesson(csv) : lab.sampleReports);
    const { names, causes, tests, learnCauses } = lab.reports, counts = `${learnCauses.length} reports to learn from, ${tests.length} kept back as a test, ${causes.length} causes.`;
    lab.own = sample ? () => `These are made-up helpdesk reports from ${file}. Each of the ${names.length} words they share is an input, and the network learns which words go with which of the ${causes.length} causes: ${causes.join(', ')}.` : null;
    lab.sample = 0;
    lab.other = undefined;
    fillBox('report', tests[0], lab.reports.testCauses[0], 'test report 1');
    freshStart();
    if (sample) setNote(file, `A CSV file is a table saved as plain text: one report per line, with commas between the columns ${csv.slice(0, csv.indexOf('\n')).split(',').join(', ')}. ${counts} Press Train.`);
    else setNote('Back to certificates and SSH', `${counts} Press Train.`);
}

function loadSampleText(sample) {
    stopTraining();
    const { file, text } = LAB_SAMPLES.text;
    lab.text = sample ? text : null;
    setWordLesson(lab.lookBack);
    lab.own = sample ? () => `These are made-up sentences about a kitchen from ${file}. The network learns which word tends to follow the ${lab.lookBack === 1 ? 'one' : lab.lookBack} before it. Every sixth sentence is kept back as a test.` : null;
    lab.writing = lab.sample = 0;
    fillBox('sentence', sample ? 'the cook' : 'the browser checks');
    freshStart();
    setNote(sample ? file : 'Back to certificates and keys', `${whole(rowCount(lab.data))} places to learn from and ${lab.about.outputNames.length} different words. Press Train.`);
}

function freshStart() {
    resetNetwork();
    lossView.forgetEarlier();
    showPressed();
}
