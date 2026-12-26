// Lessons 1 to 5: how a network learns.
// kind: start = the simplest version, wall = where it breaks, fix = the idea that gets past it, more = extra detail,
// deep = parts that a first-time reader can skip. An exercise section shows the lesson's exercise, or the one named in use.
var SRC = {
  talk: ["Tesla Full Self Driving explained by Andrej Karpathy (the talk, 25:55)", "https://www.youtube.com/watch?v=3SypMvnQT_s"],
  transcript: ["Transcript of Tesla AI Day 2021, part 1", "https://elonmuskinterviews.wordpress.com/2021/08/31/tesla-ai-day-the-presentation-i/"],
  transcript2: ["Transcript of Tesla AI Day 2021, part 2", "https://elonmuskinterviews.wordpress.com/2021/09/29/tesla-ai-day-the-presentation-ii/"],
  chen: ["Kimbo Chen: write-up of the vision part of the talk", "https://kimbochen.github.io/blog/2021/11/09/tesla-ai-day-vision.html"],
  backprop: ["Rumelhart, Hinton and Williams (1986): Learning representations by back-propagating errors", "https://link.springer.com/article/10.1038/323533a0"],
  history: ["Schmidhuber (2014): Deep Learning in Neural Networks, an overview with the history of backpropagation", "https://arxiv.org/abs/1404.7828"],
  zero: ["Andrej Karpathy: Neural Networks, Zero to Hero (free video course)", "https://karpathy.ai/zero-to-hero.html"],
  google: ["Google Machine Learning Crash Course: overfitting", "https://developers.google.com/machine-learning/crash-course/overfitting/overfitting"],
  mit: ["MIT Introduction to Machine Learning: convolutional networks (PDF)", "https://introml.mit.edu/_static/fall24/LectureNotes/chapter_Convolutional_Neural_Networks.pdf"],
  resnet: ["He and others (2015): Deep Residual Learning for Image Recognition", "https://arxiv.org/abs/1512.03385"],
  regnet: ["Radosavovic and others (2020): Designing Network Design Spaces (RegNet)", "https://arxiv.org/abs/2003.13678"],
  bifpn: ["Tan, Pang and Le (2019): EfficientDet (BiFPN)", "https://arxiv.org/abs/1911.09070"],
  yolo: ["Redmon and others (2015): You Only Look Once", "https://arxiv.org/abs/1506.02640"],
  attention: ["Vaswani and others (2017): Attention Is All You Need", "https://arxiv.org/abs/1706.03762"],
  lift: ["Philion and Fidler (2020): Lift, Splat, Shoot", "https://arxiv.org/abs/2008.05711"],
  bev: ["Li and others (2022): BEVFormer", "https://arxiv.org/abs/2203.17270"],
  cvpr: ["TechTalks: Karpathy's CVPR 2021 talk on driving without radar", "https://bdtechtalks.com/2021/06/28/tesla-computer-vision-autonomous-driving/"],
  ai22: ["David Burkland: notes on Tesla AI Day 2022", "https://www.dburkland.com/tesla-ai-day-2022-2022-09-30/"],
  occ: ["42HOW: the occupancy network explained", "https://en.42how.com/2022/10/26/tesla-fsd-occupancy-network-explained/"],
  crossentropy: ["Google Machine Learning Crash Course: logistic regression, loss and regularization", "https://developers.google.com/machine-learning/crash-course/logistic-regression/loss-regularization"],
  adam: ["Kingma and Ba (2014): Adam, a Method for Stochastic Optimization", "https://arxiv.org/abs/1412.6980"],
  adamw: ["Loshchilov and Hutter (2017): Decoupled Weight Decay Regularization (AdamW)", "https://arxiv.org/abs/1711.05101"],
  cosine: ["Loshchilov and Hutter (2016): SGDR (cosine schedules)", "https://arxiv.org/abs/1608.03983"],
  gelu: ["Hendrycks and Gimpel (2016): Gaussian Error Linear Units (GELU)", "https://arxiv.org/abs/1606.08415"],
  he: ["He and others (2015): Delving Deep into Rectifiers (PReLU and He initialization)", "https://arxiv.org/abs/1502.01852"],
  elu: ["Clevert, Unterthiner and Hochreiter (2015): Exponential Linear Units (ELU)", "https://arxiv.org/abs/1511.07289"],
  glu: ["Shazeer (2020): GLU Variants Improve Transformer (SwiGLU)", "https://arxiv.org/abs/2002.05202"],
  xavier: ["Glorot and Bengio (2010): Understanding the difficulty of training deep feedforward neural networks", "https://proceedings.mlr.press/v9/glorot10a.html"],
  clipping: ["Pascanu, Mikolov and Bengio (2012): On the difficulty of training recurrent neural networks", "https://arxiv.org/abs/1211.5063"],
  batchnorm: ["Ioffe and Szegedy (2015): Batch Normalization", "https://arxiv.org/abs/1502.03167"],
  layernorm: ["Ba, Kiros and Hinton (2016): Layer Normalization", "https://arxiv.org/abs/1607.06450"],
  rmsnorm: ["Zhang and Sennrich (2019): Root Mean Square Layer Normalization", "https://arxiv.org/abs/1910.07467"],
  dropout: ["Srivastava and others (2014): Dropout", "https://jmlr.org/papers/v15/srivastava14a.html"],
  metrics: ["Google Machine Learning Crash Course: accuracy, precision and recall", "https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall"],
  e2e: ["42HOW: Tesla's move to end-to-end driving", "https://en.42how.com/2024/03/19/end-to-end-teslas-cutting-edge-in-autonomous-driving/"]
};
var LESSONS = [
{
  n: 1, stage: 0, title: "One neuron", minutes: 12,
  summary: "The smallest useful network is a single neuron. It makes a decision by weighing its inputs, and it can learn those weights from examples.",
  goals: ["Say what a neuron does in one sentence", "Explain what a weight and a bias change", "Tell machine learning apart from writing rules"],
  sections: [
    { kind: "start", h: "Write the rule yourself", html: `
<p>Say you look after some servers and want a warning when one needs attention. You could write a rule: <em>if it is more than 80% busy, warn me</em>. That works until you find a busy server that is fine and a quiet one that throws errors. So you add errors to the rule. Then you argue about how much each should count.</p>
<p>A neuron is exactly that argument, written as arithmetic. It multiplies each input by a number called a weight, adds the results, and adds one more fixed number, the bias. Then a curve squeezes the total into a number from 0 to 1.</p>
<div class="formula">answer = squeeze( busy × weight 1 + errors × weight 2 + bias )</div>
<p>Close to 1 means "needs attention". Close to 0 means "fine". A large weight means "this input matters a lot". A weight below zero means "more of this is a good sign".</p>` },
    { kind: "wall", h: "Nobody can set a million weights by hand", html: `
<p>With two inputs you can set the weights by feel, as you will in the Lab below. But a picture can have a million inputs, and a useful network can have millions of weights. No person can pick those.</p>` },
    { kind: "fix", h: "Let the examples set the weights", html: `
<p>So we turn the job around. Instead of the rule, we write down examples: this server was fine, that one was not. The right answer that comes with an example is its label. Then the computer changes the weights little by little until its answers fit the labels. That is machine learning, and the changing is called training.</p>
<p>What comes out is still a rule. It is just a rule made of numbers that were found, not written.</p>` },
    { kind: "lab", h: "Meet a real neuron", text: "Here is the neuron from above, with 60 made-up servers to learn from. First look at it, then set its weights yourself, then let the examples do it." },
    { kind: "more", h: "Words you will hear", html: `
<p>Sorting things into groups like this is called classification. The whole thing that turns inputs into an answer is a model. Many neurons working together make a neural network, which is one kind of model. All the numbers training can change, weights and biases together, are its parameters. When you read that a model has "a billion parameters", it means a billion of these little numbers.</p>
<p>The name "neuron" comes from biology, but the likeness is loose. A brain cell is a living thing with timing and chemistry. This is a multiplication and an addition.</p>` }
  ],
  talk: { at: "1:33", text: "Karpathy opens by comparing the car to an animal built from scratch, and its vision software to the part of the brain that sees. You will hear \"neuron\" and \"network\" all through the talk. This lesson is all he means by a neuron." },
  discuss: [
    ["When would you rather write the rule yourself than train a neuron?", "When the rule is known, short and must be exact, such as \"no login without a password\". A learned rule can be wrong in ways nobody chose, and it needs examples. Learning pays off when people can do the task but can't write down how."],
    ["Two servers get the same answer, 0.93. Does that mean there is a 93% chance that something is wrong?", "Not by itself. It means the total was high. Whether \"0.93\" really happens 93 times out of 100 has to be checked against real outcomes. Many networks sound surer than they should."]
  ],
  sources: [SRC.zero, SRC.google]
},
{
  n: 2, stage: 0, title: "Learning in small steps", minutes: 28, exercise: "descent",
  summary: "A network learns by measuring how wrong it is and moving each weight a small step in the direction that helps.",
  goals: ["Explain what the loss is for", "Describe gradient descent without mathematics", "Spot a learning rate that is too big or too small"],
  sections: [
    { kind: "start", h: "Try random changes", html: `
<p>To improve, a machine first needs to know how bad it is. The loss boils all its mistakes down to one number. Compare each answer with the right one, turn the difference into a penalty, and take the average. Zero is perfect.</p>
<p>Now you could change a weight at random and keep the change if the loss goes down.</p>` },
    { kind: "wall", h: "Random changes take forever", html: `
<p>With one weight that is fine. With a million weights, most random changes make things worse, and testing each one means running every example again.</p>` },
    { kind: "fix", h: "Feel which way is down", html: `
<p>Think of standing on a hillside in thick fog. You can't see the valley, but your feet tell you which way the ground slopes. So you take a step downhill, feel again, and take another.</p>
<p>The slope is called the gradient. For every weight it says: if this went up a tiny bit, would the loss go up or down, and how fast? Moving all the weights a little against their gradients is gradient descent. Nearly every network you have heard of was trained this way.</p>
<div class="formula">new weight = old weight − learning rate × gradient</div>
<p>The learning rate sets how big the steps are. It is a hyperparameter: a setting that you pick and training does not change.</p>` },
    { kind: "exercise" },
    { kind: "lab", h: "See it in a real network", text: "The same idea, now with real neurons. See what the learning rate does to training when it is too small, too big and about right." },
    { kind: "more", h: "What it looks like in practice", html: `
<table><thead><tr><th>What the loss does</th><th>Likely reason</th><th>What to try</th></tr></thead><tbody>
<tr><td>Creeps down very slowly</td><td>Steps are too small</td><td>A higher learning rate</td></tr>
<tr><td>Jumps up and down, or explodes</td><td>Steps are too big</td><td>A lower learning rate, and fresh weights</td></tr>
<tr><td>Drops, then goes flat too high</td><td>The network is too simple, or it is stuck</td><td>More neurons, or a new random start</td></tr>
<tr><td>Drops nicely, then barely moves</td><td>It is close to done</td><td>Stop, and test it on new examples</td></tr></tbody></table>
<p>Real training rarely uses all examples for each step. It takes a handful, makes a rough step, and moves on. That is stochastic gradient descent. One round through all the examples is called an epoch.</p>` },
    { kind: "deep", h: "Two ways to measure wrong", html: `
<p>From here on, the lesson goes further. On a first read you can skip to the questions at the end and come back later.</p>
<p>This lesson squares each difference and takes the average. That loss is called mean squared error. It suits answers that are numbers, such as a price or a distance.</p>
<p>When the answer is a choice between groups, another loss is more common: cross-entropy. It asks one thing. What share did the network give to the right answer? The smaller that share, the bigger the penalty.</p>
<table><thead><tr><th>Share given to the right answer</th><th>Penalty</th></tr></thead><tbody>
<tr><td>100%</td><td>0</td></tr><tr><td>90%</td><td>0.11</td></tr><tr><td>50%</td><td>0.69</td></tr><tr><td>10%</td><td>2.30</td></tr><tr><td>1%</td><td>4.61</td></tr></tbody></table>
<p>So being sure and wrong costs far more than being unsure. In the Lab, the networks that choose between many answers use cross-entropy: digits, support reports and the next word. The small networks of lessons 1 to 3 use the squared difference.</p>` },
    { kind: "deep", h: "One example, a few, or all of them", html: `
<p>How many examples should the network look at before it takes a step? Say you have 1,500.</p>
<table><thead><tr><th>Batch</th><th>Steps in one epoch</th><th>What it is like</th></tr></thead><tbody>
<tr><td>One example</td><td>1,500</td><td>Many quick, rough steps. The network in the Lab above learns this way</td></tr>
<tr><td>A mini-batch, say 50</td><td>30</td><td>Averages the gradients of 50 examples and takes one step. This is the usual choice</td></tr>
<tr><td>All examples (full batch)</td><td>1</td><td>One exact but expensive step</td></tr></tbody></table>
<p>Mini-batches are popular for a practical reason too. Graphics processors can work on many examples side by side, so a batch of 50 takes much less time than 50 single ones.</p>` },
    { kind: "deep", h: "Steps with a memory", html: `
<p>Plain gradient descent feels the slope under its feet and forgets the last step. That goes badly in a long, narrow valley. The sides are steep and the floor is nearly flat. Steps that are small enough for the sides crawl along the floor. Bigger ones bounce from side to side.</p>
<p>The rule that turns gradients into steps is called an optimizer. Two ideas made it better:</p>
<ul><li><b>Momentum</b> works like a heavy ball. Each step keeps part of the last one. From side to side the pushes cancel out, and along the floor they add up.</li>
<li><b>Adam</b> has momentum, and it also gives every weight its own step size. It keeps track of how large the gradients of a weight usually are and divides by that. So a weight with tiny gradients still gets a useful step. The attention network in the Lab of lesson 10 trains with it.</li></ul>
<p>AdamW is Adam with a cleaner form of weight decay, which you will meet in lesson 5. Many large language models were trained with it. Adam is a common first choice, but it doesn't always win. On some problems, well-tuned momentum does just as well.</p>` },
    { kind: "exercise", use: "race" },
    { kind: "deep", h: "Start gently, finish small", html: `
<p>The learning rate doesn't have to stay the same. A plan for changing it during training is a learning rate schedule. A common one has two parts:</p>
<ul><li><b>Warmup.</b> Start close to zero and raise the rate over the first steps. The weights are still random then, and big steps could throw training off course.</li>
<li><b>Decay.</b> Then lower it slowly, so that the network can settle. Often the rate follows the smooth downward curve of a cosine, which gives the name cosine decay.</li></ul>
<p>The largest Llama 3 model warmed up for 8,000 steps. Then its rate fell along a cosine to a hundredth of the peak, over 1.2 million steps.</p>` }
  ],
  talk: null,
  discuss: [
    ["Why not simply use a tiny learning rate and wait longer?", "Waiting costs time and money, and for a big network that can mean weeks. Very small steps can also settle in the first small dip they find. A common habit is to start with larger steps and make them smaller later."],
    ["The loss is an average. What can an average hide?", "Rare but serious mistakes. If one example in ten thousand is a child on the road, getting it wrong hardly moves the average. That is why teams also look at hard cases separately, and why lesson 15 is about finding rare examples."]
  ],
  sources: [SRC.zero, SRC.google, SRC.crossentropy, SRC.adam, SRC.adamw, SRC.cosine]
},
{
  n: 3, stage: 0, title: "Why networks have layers", minutes: 24, exercise: "bend",
  summary: "One neuron can only draw a straight border. Put neurons in layers, bend their outputs, and the border can take almost any shape.",
  goals: ["Show a puzzle that one neuron can't solve", "Explain what a hidden layer adds", "Say why the bend matters"],
  sections: [
    { kind: "start", h: "One neuron, one straight line", html: `
<p>A neuron adds up its inputs and checks whether the total is high enough. Draw that on a map with two inputs and you always get one straight border. On one side it says yes, on the other no.</p>` },
    { kind: "wall", h: "Some puzzles have no straight answer", html: `
<p>Picture four corners. The answer is yes in two opposite corners and no in the other two. (This is the famous XOR puzzle: one or the other, but not both.) No single straight line splits them. The same goes for a ring of dots around a cluster.</p>
<p>More training can't help here. The model is not badly trained. It is too simple.</p>` },
    { kind: "fix", h: "Add a hidden layer, and bend", html: `
<p>Put a few neurons between the inputs and the answer. Each one draws its own line. The last neuron then combines them: <em>above this line, and below that one</em>. That middle group is a hidden layer.</p>
<p>One thing makes it work: each neuron must bend its total with an activation function. If neurons only multiplied and added, then two layers could always be merged into one, and you would be back to a single straight line. The exercise below lets you check that: there the curve can be None.</p>
<table><thead><tr><th>Curve</th><th>What it does</th><th>Good to know</th></tr></thead><tbody>
<tr><td>Sigmoid</td><td>Squeezes into 0 to 1</td><td>Goes flat at both ends, so deep networks learn slowly with it</td></tr>
<tr><td>tanh</td><td>Squeezes into −1 to 1</td><td>Centered on zero, which often helps small networks</td></tr>
<tr><td>ReLU</td><td>Cuts off below zero, leaves the rest alone</td><td>Very cheap, and the usual starting point for vision. A neuron can get stuck at zero</td></tr>
<tr><td>Leaky ReLU</td><td>Like ReLU, but lets 1% through below zero</td><td>There is always a small slope, so a stuck neuron can recover</td></tr>
<tr><td>GELU</td><td>Like ReLU with a soft corner and a small dip below zero</td><td>Used in language models such as BERT and GPT-2</td></tr></tbody></table>` },
    { kind: "lab", h: "Solve the four corners", text: "See one neuron fail at the four corners, add a hidden layer, and watch it work. Then compare settings side by side." },
    { kind: "exercise" },
    { kind: "more", h: "Wide or deep?", html: `
<p>In theory, one wide hidden layer can come as close as you like to any smooth shape. In practice, several layers often do the same with fewer neurons, because each layer can build on what the one before it found: edges, then corners, then wheels, then cars. Lesson 6 shows the first of those steps.</p>` },
    { kind: "exercise", use: "curves" },
    { kind: "deep", h: "More curves you may meet", html: `
<p>From here on, the lesson goes further. On a first read you can skip to the questions at the end and come back later.</p>
<ul><li><b>PReLU</b> is Leaky ReLU, but the slope below zero is learned and not fixed.</li>
<li><b>ELU</b> bends smoothly below zero and levels off at −1.</li>
<li><b>SiLU</b>, also called Swish, multiplies the total by its own sigmoid. It looks almost like GELU.</li>
<li><b>SwiGLU</b> is more than a curve. It is a small layer with two sets of weights. One result goes through SiLU, and then the two are multiplied. So one half works like a gate that decides how much of the other half gets through. Llama and many other language models use it.</li></ul>
<p>The gains from one curve to the next are usually small, and people found them mostly by trying. For a small network, tanh or ReLU is still a fine start.</p>` }
  ],
  talk: null,
  discuss: [
    ["In the Lab, the same settings sometimes solve the puzzle and sometimes get stuck. Why?", "Training starts from random weights. Some starts put the hidden neurons in useful places and others don't. Small networks feel this most. That is why you should try several starts before you call a setting good or bad."],
    ["If more neurons can draw more shapes, why not always use a huge network?", "It costs more time and memory, and with few examples it can memorize them instead of finding the pattern. In a car it must also answer many times a second. Lesson 5 and lesson 8 look at both limits."]
  ],
  sources: [SRC.zero, SRC.backprop, SRC.gelu, SRC.he, SRC.elu, SRC.glu]
},
{
  n: 4, stage: 0, title: "Passing the blame back", minutes: 24, exercise: "backprop",
  summary: "Backpropagation works out how much every weight added to a mistake, in one sweep from the answer back to the start.",
  goals: ["Follow numbers forward and backward through a tiny network", "Explain why the backward sweep is so cheap", "Check a gradient yourself"],
  sections: [
    { kind: "start", h: "Nudge each weight and see", html: `
<p>Gradient descent needs the slope for every weight. The direct way is to test: raise one weight a tiny bit, run the network again, and see how the loss changed.</p>` },
    { kind: "wall", h: "One run per weight", html: `
<p>A network with a million weights would need a million extra runs for a single small step. And training takes many thousands of steps.</p>` },
    { kind: "fix", h: "Go backward once", html: `
<p>Look at a chain: weight 1 changes the first neuron, that changes the second, and that changes the loss. If you know how strongly each link reacts to the one before it, you can multiply along the chain. Schoolbooks call that the chain rule.</p>
<p>Backpropagation starts at the loss and walks backward. At each link it multiplies by that link's slope, and hands the result on. Every weight gets its share of the blame, and nothing is worked out twice. One forward pass and one backward sweep give the gradient for <em>all</em> the weights, for only a few times the cost of a single run.</p>` },
    { kind: "exercise" },
    { kind: "lab", h: "Watch it in a real network", text: "The exercise had two neurons in a row. Here the blame goes back through a whole network." },
    { kind: "more", h: "Why this matters for the talk", html: `
<p>The backward sweep only works if every part on the way has a slope. Mathematicians say it must be differentiable. A hand-written program full of <code>if</code> statements has none, so blame can't pass through it. When Karpathy says he wants a step <em>inside the network</em> and trained end to end, this is the reason: only then can the final mistake teach that step too.</p>
<p>It also explains why deep networks were once hard to train. Multiply many slopes smaller than 1 and almost nothing is left for the first layers. Lesson 7 shows the trick that got around it.</p>
<p>Backpropagation became widely known through a 1986 paper by Rumelhart, Hinton and Williams, but the idea is older. A method of this kind was published in 1970, and people suggested it for neural networks before 1986.</p>` },
    { kind: "deep", h: "When the blame fades or explodes", html: `
<p>From here on, the lesson goes further. On a first read you can skip to the questions at the end and come back later.</p>
<p>Slopes along a chain are multiplied, and that goes wrong in two ways.</p>
<ul><li><b>Vanishing gradients.</b> Sigmoid passes on a quarter at most. After ten such layers, less than one millionth is left, and the first layers hardly learn.</li>
<li><b>Exploding gradients.</b> If each layer makes the blame 1.5 times as big, 30 layers make it more than 190,000 times as big. One giant step can then ruin everything the network has learned.</li></ul>
<p>Against exploding there is a simple guard, gradient clipping. If all the gradients together are larger than a set limit, shrink them to that limit. The direction stays the same, and only the step gets shorter.</p>` },
    { kind: "deep", h: "Begin with weights of the right size", html: `
<p>Training starts from random weights. They can't all be equal, or all the neurons in a layer would learn the same thing. But how large should they be? If they are too small, the numbers shrink from layer to layer. If they are too big, they grow without limit. Choosing the start is called weight initialization.</p>
<ul><li><b>Xavier</b> initialization (2010) looks at how many connections go into a layer and out of it. The more there are, the smaller the weights.</li>
<li><b>He</b> initialization (2015) is made for ReLU. ReLU cuts off about half of the values, so the weights start a bit larger to make up for it. In the authors' test, a network with 30 layers learned with this start and got nowhere with Xavier.</li></ul>
<p>Most of the networks in the Lab start by Xavier's rule.</p>` },
    { kind: "exercise", use: "signal" },
    { kind: "deep", h: "Keep the numbers in range", html: `
<p>A good start doesn't last, because training moves the weights. Normalization puts things right again at every layer. It takes a group of numbers, shifts them so that their average is 0, and rescales them so that their usual size is 1. Two learned numbers can then stretch and shift the result again, if that helps.</p>
<table><thead><tr><th>Kind</th><th>Which numbers it groups</th><th>Where you meet it</th></tr></thead><tbody>
<tr><td>BatchNorm</td><td>One neuron, over all the examples in a batch</td><td>Vision networks. It needs batches that are not too small</td></tr>
<tr><td>LayerNorm</td><td>All the neurons of a layer, for one example</td><td>Transformers. It works the same way in training and in use</td></tr>
<tr><td>RMSNorm</td><td>Like LayerNorm, but it only rescales and doesn't shift</td><td>Newer language models such as Llama. It takes less computing</td></tr></tbody></table>
<p>Together with the shortcuts from lesson 7, this is what makes it possible to train networks with a hundred layers or more.</p>` }
  ],
  talk: { at: "9:24", text: "He names two problems with the hand-written step that joined the cameras. The first is that it had to be tuned by hand and sat outside the network, where training can't reach it." },
  discuss: [
    ["Does a big gradient mean that a weight is important?", "Not quite. It means that changing this weight a little would change the loss a lot right now, for these examples. A weight can matter very much and have a gradient near zero, because it is already well set."],
    ["What would happen if every neuron's slope were exactly zero?", "No blame would get through and nothing would change. This really happens: a ReLU neuron whose total is below zero for every example has slope zero and stops learning. People call it a dead neuron."]
  ],
  sources: [SRC.backprop, SRC.history, SRC.zero, SRC.transcript, SRC.clipping, SRC.xavier, SRC.he, SRC.batchnorm, SRC.layernorm, SRC.rmsnorm]
},
{
  n: 5, stage: 0, title: "Learning or memorizing", minutes: 29, exercise: "overfit",
  summary: "A model can be perfect on the examples it was given and useless on new ones. The only honest check is examples it has never seen.",
  goals: ["Recognize overfitting from two numbers", "Explain what a test set is for", "Name three things that help"],
  sections: [
    { kind: "start", h: "Get every training example right", html: `
<p>It sounds like the obvious goal: train until there are no mistakes left. With enough neurons, that is often possible.</p>` },
    { kind: "wall", h: "Perfect on paper, wrong in the world", html: `
<p>Real examples contain noise: a wrong label, a dirty lens, plain luck. A model with room to spare will bend itself around every bit of that. It is like a student who learns last year's answers by heart, and then gets this year's exam. This is overfitting.</p>` },
    { kind: "fix", h: "Hold some examples back", html: `
<p>Before training, set some examples aside and don't touch them. That is the test set. If the error is low on the training examples and high on the test set, the model has memorized. If both are high, it is too simple, or needs more training. That is called underfitting.</p>
<table><thead><tr><th>Training error</th><th>Test error</th><th>What it means</th></tr></thead><tbody>
<tr><td>High</td><td>High</td><td>Underfitting: too simple, or not trained enough</td></tr>
<tr><td>Low</td><td>High</td><td>Overfitting</td></tr>
<tr><td>Low</td><td>Low</td><td>It found the pattern</td></tr></tbody></table>
<p>The same goes for regression, where the answer is a number and not a group. The exercise below uses that kind.</p>
<p>What helps most is more and more varied examples. A smaller model helps too, and so does stopping early. The goal has a name: generalization.</p>` },
    { kind: "exercise" },
    { kind: "lab", h: "Catch a network memorizing", text: "These are real pictures of handwritten digits. Train on 60 of them and then on 1,500, and compare both on digits the network has never seen. After that, the same recipe reads support reports." },
    { kind: "more", h: "Three sets, not two", html: `
<p>If you try fifty settings and keep the one with the best test score, you have quietly fitted your choices to the test set. So people use a third group, the validation set, to compare settings, and open the test set only at the end.</p>
<p>Test examples must also be truly separate. Two frames from the same second of video are nearly the same picture. Put one in training and one in the test, and the test tells you very little.</p>` },
    { kind: "deep", h: "Four ways to hold a model back", html: `
<p>From here on, the lesson goes further. On a first read you can skip to the questions at the end and come back later.</p>
<p>Anything that makes memorizing harder, so that the pattern becomes the easier thing to learn, is called regularization. Four kinds are common:</p>
<ul><li><b>Weight decay.</b> Every step also pulls each weight a little toward zero. Only weights that really help stay large, and that gives a smoother model.</li>
<li><b>Dropout.</b> In every training step, some neurons are switched off at random. No neuron can rely on a certain other one, so what they learn has to be useful by itself. When the network is used, all of them are on.</li>
<li><b>Data augmentation.</b> Make new examples out of old ones: shift a picture, turn it a little, or change its brightness. The label has to stay true. A car seen in a mirror is still a car, but a mirrored "b" is a "d".</li>
<li><b>Early stopping.</b> Watch the loss on the validation set and stop when it begins to rise.</li></ul>
<p>Don't use them blindly. With underfitting they make things worse, because the model is already too weak.</p>` },
    { kind: "deep", h: "99% right, and still useless", html: `
<p>Out of 1,000 servers, 10 are about to fail. A model that always says "fine" is right 99% of the time, and it never finds a single failure. When one group is rare, the share of right answers tells you very little. So count the four cases one by one. This table is called a confusion matrix:</p>
<table><thead><tr><th></th><th>It warned</th><th>It said "fine"</th></tr></thead><tbody>
<tr><td><b>Really failing</b></td><td>Caught</td><td>Missed</td></tr>
<tr><td><b>Really fine</b></td><td>False alarm</td><td>Rightly left alone</td></tr></tbody></table>
<p>Two questions follow from it:</p>
<ul><li><b>Precision:</b> of all the warnings, how many were right?</li>
<li><b>Recall:</b> of all the failing servers, how many were caught?</li></ul>
<p>They pull against each other. Warn more often, and you catch more but also raise more false alarms. Which one matters more depends on the cost. Missing a sick patient is usually worse than a second test. A good mail in the spam folder can be worse than a bit of spam. The F1 score sums up both in one number, and it is low if either of them is low.</p>
<div class="formula">F1 = 2 × precision × recall ÷ (precision + recall)</div>` },
    { kind: "exercise", use: "alarm" }
  ],
  talk: null,
  discuss: [
    ["A car company trains only on sunny days in California and tests on other sunny days in California. The test score is excellent. What do you still not know?", "Anything about snow, night, rain or other countries. A test set only speaks for the kind of examples in it. This is why the variety of the examples matters as much as their number."],
    ["Can a model overfit with a million examples?", "Yes, if they are a million copies of nearly the same thing, or if the model is enormous. What counts is how much different information the examples hold."]
  ],
  sources: [SRC.google, SRC.transcript2, SRC.dropout, SRC.adamw, SRC.metrics]
}
];
