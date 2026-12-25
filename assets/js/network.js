// A small neural network, written to be read. The exercises train it live in the page.
function makeRandom(seed) {              // the same seed always gives the same numbers
  var s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    var t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gaussian(random) { return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()); }

var CURVES = {
  tanh:    { f: Math.tanh, slope: function (y) { return 1 - y * y; } },
  ReLU:    { f: function (x) { return x > 0 ? x : 0; }, slope: function (y) { return y > 0 ? 1 : 0; } },
  Sigmoid: { f: function (x) { return 1 / (1 + Math.exp(-x)); }, slope: function (y) { return y * (1 - y); } },
  None:    { f: function (x) { return x; }, slope: function () { return 1; } }
};

// sizes: for example [2, 4, 1] is two inputs, four hidden neurons and one answer between 0 and 1.
function Network(sizes, curve, seed) {
  var random = makeRandom(seed);
  this.sizes = sizes; this.curve = CURVES[curve]; this.layers = [];
  for (var l = 1; l < sizes.length; l++) {
    var layer = [];
    for (var n = 0; n < sizes[l]; n++) {
      var w = [];
      for (var i = 0; i < sizes[l - 1]; i++) w.push(gaussian(random) / Math.sqrt(sizes[l - 1]) * 1.4);
      layer.push({ w: w, b: 0 });
    }
    this.layers.push(layer);
  }
}
// Forward: multiply, add, bend, pass on.
Network.prototype.run = function (input) {
  var values = [input];
  for (var l = 0; l < this.layers.length; l++) {
    var last = l === this.layers.length - 1, before = values[l], now = [];
    for (var n = 0; n < this.layers[l].length; n++) {
      var neuron = this.layers[l][n], sum = neuron.b;
      for (var i = 0; i < before.length; i++) sum += neuron.w[i] * before[i];
      now.push(last ? CURVES.Sigmoid.f(sum) : this.curve.f(sum));
    }
    values.push(now);
  }
  return values;
};
Network.prototype.predict = function (input) { var v = this.run(input); return v[v.length - 1][0]; };
// Backward: pass the blame from the answer to the start, and move every weight a small step.
Network.prototype.learn = function (input, target, rate) {
  var values = this.run(input), last = this.layers.length - 1;
  var blame = [values[last + 1][0] - target];
  for (var l = last; l >= 0; l--) {
    var before = values[l], next = before.map(function () { return 0; });
    for (var n = 0; n < this.layers[l].length; n++) {
      var neuron = this.layers[l][n];
      for (var i = 0; i < before.length; i++) {
        next[i] += neuron.w[i] * blame[n];
        neuron.w[i] -= rate * blame[n] * before[i];
      }
      neuron.b -= rate * blame[n];
    }
    if (l > 0) for (var j = 0; j < next.length; j++) next[j] *= this.curve.slope(before[j]);
    blame = next;
  }
};
Network.prototype.score = function (data) {
  var loss = 0, right = 0;
  for (var i = 0; i < data.length; i++) {
    var p = Math.min(1 - 1e-7, Math.max(1e-7, this.predict(data[i].x))), t = data[i].y;
    loss -= t * Math.log(p) + (1 - t) * Math.log(1 - p);
    if ((p >= 0.5) === (t === 1)) right++;
  }
  return { loss: loss / data.length, right: right / data.length };
};
