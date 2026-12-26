// Starts the engine of the Lab. It is the C# engine of PSNeuron, compiled to WebAssembly (the engine folder).
'use strict';

let engine, carEngine;

async function startEngine() {
    let load, files;
    if (location.protocol === 'file:') {
        // A page opened from disk can't load files next to it, so they come packed inside a script.
        await new Promise((done, failed) => { document.head.append(make('script', { src: 'offline/engine.js', onload: done, onerror: () => failed(new Error('offline/engine.js is missing')) })); });
        const packed = window.packedEngine;
        delete window.packedEngine;
        files = Object.fromEntries(Object.entries(packed).map(([name, text]) => {
            const script = name.endsWith('.js');
            // The scripts ask where they are, and a packed one is nowhere. So they get the address of the page.
            const content = script ? atob(text).replaceAll('import.meta.url', JSON.stringify(document.baseURI)) : Uint8Array.from(atob(text), c => c.charCodeAt(0));
            return [name, URL.createObjectURL(new Blob([content], { type: script ? 'text/javascript' : 'application/wasm' }))];
        }));
        load = await import(files['dotnet.js']);
        load.dotnet.withResourceLoader((type, name) => type.includes('js') ? files[name] : fetch(files[name]));
    }
    else load = await import(new URL('engine/dotnet.js?v=2', document.baseURI));
    const runtime = await load.dotnet.create();
    const parts = await runtime.getAssemblyExports('PSNeuron.Web.dll');
    engine = plain(parts.PSNeuron.Web.Engine);
    carEngine = plain(parts.PSNeuron.Web.Car);
}

/** Lists of numbers come back typed. Ordinary ones can hold anything, so they can be mapped and joined freely. */
const plain = part => Object.fromEntries(Object.entries(part).map(([name, call]) => [name, (...a) => { const r = call(...a); return ArrayBuffer.isView(r) ? Array.from(r) : r; }]));

/** A network in the engine, with the settings the page needs to know about. */
class Net {
    constructor(ref, sizes, activation, output, rate) { Object.assign(this, { ref, sizes, output, kind: activation, step: rate }); }

    static make(sizes, activation, output, rate, seed = Math.floor(Math.random() * 2 ** 31)) {
        return new Net(engine.NewNetwork(sizes, activation, output, rate, seed), sizes, activation, output, rate);
    }

    get activation() { return this.kind; }
    set activation(name) { this.kind = name; engine.SetActivation(this.ref, name); }
    get rate() { return this.step; }
    set rate(value) { this.step = value; engine.SetRate(this.ref, value); }
    get epoch() { return engine.Epoch(this.ref); }
    get layerCount() { return this.sizes.length - 1; }
    get hidden() { return this.sizes.slice(1, -1); }

    predict(input) { return engine.Predict(this.ref, input); }
    loss(data) { return engine.Loss(this.ref, data); }
    accuracy(data) { return engine.Accuracy(this.ref, data); }
    train(data, epochs, milliseconds) { this.touched = true; return engine.TrainFor(this.ref, data, Math.min(epochs, 2 ** 31 - 1), milliseconds); }

    /** What every neuron says about this input, one list per layer. */
    values(input) {
        this.predict(input);
        return this.split(engine.Values(this.ref), this.sizes);
    }
    /** One list per layer: each neuron's weights, then its bias. */
    weights() { return this.split(engine.Weights(this.ref), this.sizes.slice(1).map((n, l) => n * (this.sizes[l] + 1))); }
    split(flat, lengths) { let at = 0; return lengths.map(n => flat.slice(at, at += n)); }

    neuronWeights(layer, neuron) { return engine.NeuronWeights(this.ref, layer, neuron); }
    setNeuronWeights(layer, neuron, w) { engine.SetNeuronWeights(this.ref, layer, neuron, w); }
    setWeight(layer, neuron, index, value) { engine.SetWeight(this.ref, layer, neuron, index, value); }
    randomizeNeuron(layer, neuron) { engine.RandomizeNeuron(this.ref, layer, neuron); }
    copyOverlap(old) { engine.CopyOverlap(this.ref, old.ref); this.kept = old.trained && old.sizes.length === this.sizes.length; }
    /** Knows something already, even if it was stopped during its first epoch. */
    get trained() { return this.epoch > 0 || !!this.touched || !!this.kept; }
    /** Every weight as a flat list, to put them back later. */
    copyWeights() { return engine.Weights(this.ref); }
    restoreWeights(flat) {
        let at = 0;
        for (let l = 0; l < this.layerCount; l++) for (let i = 0; i < this.sizes[l + 1]; i++) this.setNeuronWeights(l, i, flat.slice(at, at += this.sizes[l] + 1));
    }

    checkup(data, rows) {
        const [loss, guessLoss, accuracy, silent, stuck, hiddenNeurons, first, before, now, jumpiness, worse] = engine.Checkup(this.ref, data, rows);
        return { loss, guessLoss, accuracy, silent, stuck, hiddenNeurons, first, before, now, jumpiness, worse, learned: guessLoss <= 0 ? 0 : 1 - loss / guessLoss };
    }
}

// ---- numbers as words --------------------------------------------------------

const whole = v => Math.round(v).toLocaleString('en-US');
const short = (v, digits = 4) => String(+v.toFixed(digits));
const formatLoss = v => Number.isFinite(v) ? v.toFixed(v < 0.001 ? 6 : 4) : 'too big to measure';
const formatShort = v => Number.isFinite(v) ? short(v, Math.abs(v) < 0.001 ? 6 : 4) : 'too big to measure';
/** 100% always means all of them, so 99.7% shows as 99%. */
const share = v => `${clamp(Math.round((v || 0) * 100), 0, v < 1 ? 99 : 100)}%`;
