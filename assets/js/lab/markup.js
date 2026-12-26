// What the Lab puts on the page.
'use strict';

const labMarkup = `<div id="frame">
<div id="loading"><h2>Starting the Lab…</h2><p>The first time, this can take a few seconds.</p></div>
<div id="bar" hidden><nav id="tabs"></nav><button type="button" id="help">Help</button></div>

<div id="lab" hidden>
    <section id="guide" class="guide panel" aria-label="Guide"></section>

    <section class="network panel" aria-label="Network">
        <h2 class="kicker">Network <span class="key adds">adds</span> <span class="key subtracts">subtracts</span></h2>
        <canvas id="networkPicture" tabindex="0" role="img" aria-label="The network: circles are neurons and lines are weights. The arrow keys choose a neuron, and the What just happened card describes it."></canvas>
    </section>

    <section id="stage" class="stage panel" aria-labelledby="stageTitle">
        <h2 class="kicker"><span id="stageTitle"></span> <strong id="verdict" role="status"></strong></h2>
        <div class="view" data-view="Map"><canvas id="mapPicture" role="img" aria-label="A map of every possible input: red where the network answers 1, blue where it answers 0"></canvas></div>
        <div class="view digits" data-view="Digits"><canvas id="pad" role="img" aria-label="Drawing pad for a digit"></canvas><canvas id="digitBars" role="img" aria-label="How sure the network is of each digit"></canvas></div>
        <div class="view" data-view="Health"><canvas id="healthPicture" role="img" aria-label="Six server readings, what the network expected of each, and how surprised it was lately"></canvas></div>
        <div class="view text" data-view="Fault">
            <textarea id="report" rows="4" maxlength="6000" spellcheck="false" aria-labelledby="stageTitle"></textarea>
            <div id="causes">
                <div id="causeBars"></div>
                <p id="untrained">Not trained yet, so this is a random guess. Press Train.</p>
                <div id="decided"><h3>Words that decided it <span id="knows"></span></h3><p id="clues" class="words-in-use"></p></div>
                <p id="truth"></p>
                <div><h3>Check it, with your own names</h3><code id="check"></code></div>
                <div><h3>Fix, written by a person</h3><p id="fix"></p></div>
            </div>
            <canvas id="reportMap" role="img" aria-label="Every practice report as a dot, colored by its cause" hidden></canvas>
        </div>
        <div class="view text" data-view="Words">
            <textarea id="sentence" rows="2" maxlength="6000" spellcheck="false" aria-labelledby="stageTitle"></textarea>
            <h3 id="sees"></h3>
            <p id="seen" class="words-in-use"></p>
            <h3 id="expects"></h3>
            <div id="guesses"></div>
        </div>
        <div class="tools">
            <div id="lessonButtons" class="buttons"></div>
            <div id="dotColors" class="buttons" role="group" aria-label="Color of the dots you add">
                <button type="button" id="dotRed" aria-pressed="true">Red dots</button>
                <button type="button" id="dotBlue" aria-pressed="false">Blue dots</button>
            </div>
        </div>
        <p id="hint"></p>
    </section>

    <section class="loss panel" aria-label="Loss">
        <h2 class="kicker">Loss <span id="lossLabel"></span></h2>
        <canvas id="lossPicture" role="img" aria-label="Loss over time. Lower is better."></canvas>
    </section>

    <div class="side">
        <section class="run" aria-label="Training">
            <button type="button" id="news" hidden></button>
            <div class="row">
                <button type="button" id="train" class="primary">Train</button>
                <button type="button" id="step" title="Train for one epoch">Step</button>
                <button type="button" id="reset" title="Start over with new random weights">Reset</button>
            </div>
            <dl class="stats">
                <div><dt>Epoch</dt><dd id="epoch">0</dd><dd id="pace"></dd></div>
                <div><dt>Loss</dt><dd id="loss">-</dd></div>
                <div id="scoreRow"><dt id="scoreName"></dt><dd id="score"></dd></div>
            </dl>
        </section>
        <section class="settings" aria-label="Settings">
            <h2 class="kicker narrow">Settings</h2>
            <div class="slider"><label for="speed">Speed (epochs per second)</label><output id="speedValue" for="speed"></output><input type="range" id="speed" min="0" max="7" value="3"></div>
            <div class="slider" id="rateBox"><label for="rate">Learning rate</label><output id="rateValue" for="rate"></output><input type="range" id="rate" min="0" max="11" value="8"></div>
            <div class="line"><label for="activation">Activation</label><select id="activation"><option>Sigmoid</option><option>tanh</option><option>ReLU</option><option>Leaky ReLU</option><option>GELU</option></select></div>
            <div class="line"><span>Hidden layers (0 to 3)</span><button type="button" id="dropLayer" class="small">− layer</button><button type="button" id="addLayer" class="small">+ layer</button></div>
            <div id="layers"></div>
            <button type="button" id="compare">Compare settings</button>
        </section>
        <section class="story" aria-label="What just happened">
            <div class="card">
                <h2>What just happened</h2>
                <h3 id="noteTitle"></h3>
                <p id="noteText"></p>
            </div>
            <div class="row">
                <button type="button" id="walk">Follow one example</button>
                <button type="button" id="previous" class="small" aria-label="Previous example">‹</button>
                <button type="button" id="next" class="small" aria-label="Next example">›</button>
            </div>
        </section>
        <section class="weigh" aria-labelledby="weightsTitle">
            <h2 id="weightsTitle"></h2>
            <div id="weights"></div>
            <div class="row"><button type="button" id="randomize" class="small">Randomize neuron</button><button type="button" id="clearBias" class="small">Clear bias</button></div>
        </section>
    </div>
</div>

<div id="car" hidden>
    <div class="so-far"><span>The system so far</span><ol id="pipeline"></ol></div>
    <section id="carGuide" class="guide panel" aria-label="Guide"></section>
    <div class="pictures">
        <section id="carFront" class="panel front"></section>
        <section id="carLeft" class="panel road"></section>
        <section id="carMiddle" class="panel road"></section>
        <section id="carRight" class="panel road"></section>
        <section id="carFacts" class="panel facts"></section>
        <section id="carBars" class="panel facts"></section>
    </div>
</div>

<dialog id="compareWindow" aria-labelledby="compareTitle">
    <div class="sheet">
        <header><h2 id="compareTitle"></h2><button type="button" class="close">Close</button></header>
        <div id="compareTabs" class="buttons"></div>
        <canvas id="racePicture" role="img" aria-label="The error of each setting over time"></canvas>
        <div class="scroll"><table>
            <thead><tr><th scope="col">Setting</th><th scope="col" id="scoreTitle"></th><th scope="col" id="goalTitle"></th><th scope="col">Starts OK</th><th scope="col">In the coach's words</th></tr></thead>
            <tbody id="lanes"></tbody>
        </table></div>
        <h3 id="raceTitle"></h3>
        <p id="raceText"></p>
        <button type="button" id="useChoice" class="primary" hidden></button>
    </div>
</dialog>

<dialog id="helpWindow" aria-labelledby="helpTitle">
    <div class="sheet">
        <header><h2 id="helpTitle">Help for the Lab</h2><button type="button" class="close">Close</button></header>
        <h3>What you are looking at</h3>
        <p>Circles are neurons. Lines are weights: how strongly one neuron listens to another. Red means positive and blue means negative, everywhere: a red line adds, a blue line subtracts, and thicker lines count for more. A bright red circle is saying something near 1.</p>
        <h3>Training</h3>
        <p>An epoch tries every example once. After each example, every weight is nudged a little so the next guess is less wrong. Loss measures how wrong the guesses are, and lower is better.</p>
        <h3>Your coach</h3>
        <p>The guide tells you what is going on. In a lesson it shows the step. In the Lab it is your coach: it says why a run goes well or badly and offers something to try. When you change a setting, it explains what you did and follows the effect. Compare settings trains several choices side by side and shows which works best.</p>
        <h3>How to get better results</h3>
        <p>Change one thing at a time. If the loss jumps around, lower the learning rate. If it barely moves, raise it or give it more time. If it levels off too early, add neurons. If it does well on its examples but badly on new ones, get more examples. The coach checks these for you.</p>
        <h3>Things to try</h3>
        <ul>
            <li>Click a neuron, then drag its weights and watch the answer change. Click a weight's number to type a value.</li>
            <li>In Troubleshooting, type a problem in your own words and see which words decide the answer. Nothing you type leaves this device.</li>
            <li>In Next word, press Sample text to load sentences about a kitchen, train again, and see how its writing changes.</li>
            <li>Randomize a neuron or clear its bias with the buttons below its weights.</li>
        </ul>
        <h3>Keys</h3>
        <p><kbd>Space</kbd> train one epoch &nbsp; <kbd>Esc</kbd> stop &nbsp; <kbd>R</kbd> reset</p>
        <h3>Words</h3>
        <p>Every word is explained in the <a href="#/glossary">glossary</a>.</p>
    </div>
</dialog>

<p id="announce" role="status" class="unseen"></p>
</div>`;
