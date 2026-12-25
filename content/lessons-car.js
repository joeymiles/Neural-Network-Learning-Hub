// Lessons 6 to 16: how a car learns to see. They follow the order of the talk.
LESSONS.push(
{
  n: 6, stage: 1, title: "From pixels to features", minutes: 14, exercise: "convolution",
  summary: "A picture is a grid of numbers. A small filter that slides over it can find the same pattern anywhere, with only a handful of weights.",
  goals: ["Say what a network really receives when it gets a picture", "Work out one step of a convolution by hand", "Explain why filters need so few weights"],
  sections: [
    { kind: "start", h: "Connect every pixel to every neuron", html: `
<p>To a computer a picture is only brightness numbers, one or more per pixel. So give each pixel its own input and connect them all to a layer of neurons, just like before.</p>` },
    { kind: "wall", h: "Too many weights, and it learns the same thing twice", html: `
<p>In the talk, each camera gives pictures of 1280 by 960 pixels. That is 1,228,800 inputs. A layer of only 100 neurons would need over 122 million weights.</p>
<p>Worse, each weight belongs to one spot. A network that learned to see a car on the left would know nothing about the same car on the right.</p>` },
    { kind: "fix", h: "Slide one small filter over everything", html: `
<p>Take a tiny grid of weights, say 3 by 3. Lay it on the picture, multiply each pixel by the weight on top of it, and add up the nine results. Write that number down, move one pixel, and repeat. This is a convolution, and the little grid is a filter.</p>
<p>The result is a new grid, a feature map. It says where the filter's pattern is, and how clearly. The filter has nine weights however big the picture is, and it finds its pattern anywhere.</p>
<p>In the exercise below you set the filter yourself. In a real network the filters start random, and training finds them.</p>` },
    { kind: "exercise" },
    { kind: "lab", h: "Train a network that sees", text: "The first version of a car that sees: one camera, one small network, one question. It has to stay in its lane.", toy: "A toy world: the pictures are drawn, a camera sees only a few pixels, and the networks are tiny. They really are trained, right here in your browser." },
    { kind: "more", h: "Stacks of filters", html: `
<p>One layer uses many filters side by side, and each makes its own feature map. Those maps are called channels. The next layer runs filters over all of these channels together, so it can combine "edge here" and "edge there" into "corner". Layer by layer the features grow from edges to wheels to cars.</p>
<p>A block of numbers with height, width and channels is a tensor. When engineers talk about the "shape" of something, they mean those sizes.</p>` }
  ],
  talk: { at: "4:03", text: "The starting point: one camera, one picture at a time. He gives the input as 1280 by 960, 12-bit, at roughly 36 pictures a second. 12-bit means each number can have 4,096 levels, against 256 in an ordinary photo, so there is more detail in deep shadow and bright sun." },
  discuss: [
    ["A filter treats every part of the picture the same. When is that wrong?", "When position itself matters. A round red shape high up may be a traffic light, and low down a tail light. Networks can still work this out from the surroundings in later layers, or they can be told the position directly. The network in lesson 10 does the second."],
    ["Nobody tells the network to look for edges, yet trained networks nearly always end up with edge filters. Why?", "Edges are where one thing stops and another begins, so they help with almost any question about a picture. Training keeps whatever lowers the loss, and edge finders do."]
  ],
  sources: [SRC.mit, SRC.transcript, SRC.talk]
},
{
  n: 7, stage: 1, title: "Backbones and the big picture", minutes: 12, exercise: "scales",
  summary: "The backbone turns a picture into features at several sizes. Fine detail shows where things are. The coarse view tells what they probably are.",
  goals: ["Explain what a backbone does", "Say why deep networks needed a shortcut", "Show how the coarse view helps with a tiny, blurry object"],
  sections: [
    { kind: "start", h: "Stack more layers", html: `
<p>If a few layers find edges and corners, then many layers should find cars. So stack them. This stack of filters at the start of a vision network is called the backbone.</p>` },
    { kind: "wall", h: "First wall: deeper got worse", html: `
<p>Around 2015, researchers saw something odd. Past a certain depth, plain networks got <em>worse</em>, even on the examples they were trained on. So it was not memorizing. The deep networks were just hard to train.</p>` },
    { kind: "fix", h: "Add a correction instead of starting over", html: `
<p>A ResNet gives every block a shortcut. The block's input skips ahead and is added to its output, so the block only has to learn a small correction. If there is nothing to add, it can learn to do nothing, which is easy. The shortcut also gives the blame from lesson 4 a clear road back. With this, networks with 152 layers trained well.</p>
<div class="formula">output = input + correction</div>
<p>The talk uses RegNets, a family of residual networks. The authors worked out simple rules for how wide and deep the stages should be, so you can pick a size that fits your computer. Karpathy likes them for that: a clean trade between latency and accuracy.</p>` },
    { kind: "wall", h: "Second wall: detail and overview live in different places", html: `
<p>As the picture moves through the backbone, it is shrunk step by step. Early layers have many pixels but each sees only a tiny patch. Late layers see nearly the whole scene, because their receptive field has grown, but they no longer know exactly where things are.</p>
<p>A car far down the highway is just a few gray pixels. From those pixels alone, nobody could tell it from a rock.</p>` },
    { kind: "fix", h: "Let the sizes talk to each other", html: `
<p>Keep the features from several depths, as a feature pyramid, and let them trade information. The coarse level says: <em>that spot is where the highway meets the horizon</em>. The fine level answers: <em>then these gray pixels are probably a car</em>.</p>
<p>The part in the talk that does this is a BiFPN. It passes information both down and up, several times, and it learns how much to trust each size.</p>` },
    { kind: "exercise" }
  ],
  talk: { at: "4:57", text: "The backbone and its RegNets come here, and the BiFPN follows at about 5:42. His example is the same as in the exercise: a few unclear pixels at the point where the highway disappears are probably a car." },
  discuss: [
    ["Context tells the network that gray pixels on the highway are probably a car. When is that dangerous?", "When something unusual is there: a fallen ladder, or a cow. Relying on what is likely can hide what is rare. Good systems need to notice when the detail does not fit the expectation, and need rare examples in training."],
    ["Why shrink the picture at all? Why not keep every pixel in every layer?", "Cost. Halving the width and height leaves a quarter of the positions to work on, which pays for more channels. Shrinking also lets each neuron see more of the scene sooner."]
  ],
  sources: [SRC.resnet, SRC.regnet, SRC.bifpn, SRC.transcript]
},
{
  n: 8, stage: 1, title: "One body, many heads", minutes: 14, exercise: "hydra",
  summary: "A car asks many questions about each picture. A HydraNet does the expensive looking once and lets every question share it.",
  goals: ["Compare the cost of separate and shared networks", "Name the three benefits from the talk", "Explain how a detector answers on a grid"],
  sections: [
    { kind: "start", h: "One network for each question", html: `
<p>Where are the cars? Where are the lanes? Is the light red? The simple way is to train one network per question. Each does its job well, and nobody gets in anyone's way.</p>` },
    { kind: "wall", h: "The car runs out of time", html: `
<p>At 36 pictures a second there are about 28 milliseconds for each. Every separate network starts from raw pixels and finds the same edges and shapes again. Ten questions cost ten times as much, on a computer that has to fit in a car. The time from picture to answer is the latency, and it has to stay short.</p>` },
    { kind: "fix", h: "Look once, answer many times", html: `
<p>Share the backbone, and give each question its own small head on top. Tesla calls this a HydraNet, after the monster with one body and many heads. The talk gives three reasons for it:</p>
<ol><li><b>Speed.</b> At inference, the expensive part runs once for all tasks.</li>
<li><b>Independence.</b> A team can change its own head without having to test everyone else's again.</li>
<li><b>Faster work.</b> The backbone's features can be saved to disk. Then a head can be fine-tuned from the saved features, without running the backbone. Now and then everything is trained together again.</li></ol>` },
    { kind: "exercise" },
    { kind: "lab", h: "Count the work of three heads", text: "Train three separate networks and then one with a shared backbone, and compare the work.", toy: "A toy world: the pictures are drawn, a camera sees only a few pixels, and the networks are tiny. They really are trained, right here in your browser." },
    { kind: "more", h: "What a head looks like", html: `
<p>For finding cars, the head in the talk is like YOLO, short for "you only look once". Lay a grid over the picture, a raster. Each square answers one yes or no question: is there a car here? If yes, it also gives numbers: where exactly, how wide, how high, what kind.</p>
<p>Everything comes out in one pass. Older detectors first proposed regions that might hold something and then looked at each one, which was slower.</p>` }
  ],
  talk: { at: "6:37", text: "The HydraNet and its three benefits, in the same order as above. The grid detector comes just before, at about 6:06." },
  discuss: [
    ["What could go wrong when many tasks share one backbone?", "Tasks can pull it in different directions. If one has far more examples or a larger loss, the backbone may serve that one and neglect the others. Teams balance the losses, and check every task after the backbone changes."],
    ["The talk says heads can be worked on in isolation. When does that stop being true?", "Whenever the shared part is retrained. Then every head sees slightly different features and all of them must be tested again. That is why they train everything together only once in a while."]
  ],
  sources: [SRC.transcript, SRC.yolo, SRC.chen]
},
{
  n: 9, stage: 2, title: "Good pictures, bad maps", minutes: 19, exercise: "projection",
  summary: "A curb can look perfect in the picture and land meters away on the map. This is the turning point of the talk: the network was answering in the wrong space.",
  goals: ["Tell image space and vector space apart", "Show how one pixel can become many meters", "Explain why merging cameras by hand failed"],
  sections: [
    { kind: "start", h: "Find things in each picture, then place them on a map", html: `
<p>So far every answer was given in image space: <em>there is a curb at this pixel</em>. But a car steers in meters, not in pixels. It needs a map of the world around it. The talk calls that vector space. Seen from straight above, it is a bird's-eye view.</p>
<p>The natural plan has three steps. Let each camera find its curbs. Work out where each pixel lies on the ground. Then write a program that joins the pieces. Tesla had one in C++, called the occupancy tracker.</p>` },
    { kind: "wall", h: "Three things go wrong at once", html: `
<p><b>Small errors grow.</b> Far away, a whole stretch of road is squeezed into very few pixels. Miss by one pixel up close and you are off by centimeters. Miss by one near the horizon and you are off by many meters. You would need an extremely exact depth for every pixel. A slight slope in the road makes it even worse.</p>
<p><b>Nobody sees the whole thing.</b> A single vehicle beside the car can stretch over five of the eight cameras. Each sees a slice, guesses, and reports something different. And then there is occlusion: areas behind something are not in any picture, so nothing can be said about them.</p>
<p><b>The joining code never ends.</b> When do two reports mean the same vehicle? How long do you wait before you drop one? Every rule has settings, and tuning them by hand was, in Karpathy's words, extremely complicated.</p>` },
    { kind: "exercise" },
    { kind: "lab", h: "Eight cameras, one map", text: "Now with a real network that reports what it sees in each camera. Try to join the reports with a rule, and see that no setting is right.", toy: "A toy world: the pictures are drawn, a camera sees only a few pixels, and the networks are tiny. They really are trained, right here in your browser." },
    { kind: "fix", h: "Answer directly on the map", html: `
<p>Feed all eight pictures into <em>one</em> network, and train it to draw the map itself. No joining rules, and no separate depth step. The final mistake on the map teaches every part, end to end.</p>
<p>It is easy to say. But the features are laid out like pictures and the answer is laid out like a map. Something has to carry them from one to the other, and that something has to be trainable. That is lesson 10.</p>` },
    { kind: "more", h: "The arithmetic behind the exercise", html: `
<p>Take a camera at height <i>h</i> that looks straight ahead, over flat ground. A point on the road at distance <i>d</i> shows up this many pixels below the horizon:</p>
<div class="formula">pixels below horizon = zoom × h ÷ d</div>
<p>With a height of 1.4 meters and a zoom of 1,000 pixels, a point 10 meters away is 140 pixels below the horizon. At 50 meters it is 28, and at 100 meters it is 14. The whole stretch from 50 to 100 meters fits into 14 pixels. These numbers are ours, chosen to be typical. The talk does not give any.</p>` }
  ],
  talk: { at: "8:42", text: "It broke when the car had to find its owner in a parking lot, a function called Smart Summon. The hand-written tracker is at 9:09, the failed projection at 9:49, and the vehicle that spans five cameras at 10:35. Watch this part twice. The rest of the talk answers it." },
  discuss: [
    ["The first network was good at its job. So why was it the wrong network?", "Its job was wrong. It was judged on how curbs look in a picture, and the car needs to know where they are on the ground. A better score on the wrong question does not get you closer. It is worth asking about any project: is the thing we measure the thing we need?"],
    ["Would a sensor that measures distance, such as lidar, make this problem go away?", "It would help with the distances, and many companies use it. You would still have to join several sensors and moments, deal with hidden areas and work out what things are. Tesla chose cameras only, and that choice is still debated. The lesson about the output space holds either way."]
  ],
  sources: [SRC.transcript, SRC.lift, SRC.chen, SRC.talk]
},
{
  n: 10, stage: 2, title: "Attention: where should I look?", minutes: 20, exercise: "attention",
  summary: "Each square of the map asks its own question, and every piece of every picture offers an answer. Attention matches them up.",
  goals: ["Explain query, key and value with an everyday example", "Work out attention shares from scores", "Say why a fixed lookup table is not enough"],
  sections: [
    { kind: "start", h: "Work out the spot with geometry", html: `
<p>We want to fill in one square of the map: is there a curb here? We know roughly where the cameras sit. So work out which pixel shows that square, and copy the features from there.</p>` },
    { kind: "wall", h: "The right spot depends on what is there", html: `
<p>The road may slope, so the square shows up higher or lower than expected. Or a van is in the way, and the pixel shows the van and not the road. Then it would be better to look somewhere else, perhaps in the next camera. No fixed table can know that. Where to look depends on what the picture shows.</p>` },
    { kind: "fix", h: "Ask, compare, and mix", html: `
<p>Think of a library. You come with a question. Each book has a title on its spine. You compare your question with the titles and then read mostly from the books that fit. In attention these are the query, the key and the value.</p>
<ul><li><b>Query:</b> each map square asks, "I am this spot. Who knows about me?"</li>
<li><b>Key:</b> each piece of a picture offers, "I look that way, and I see something like a pillar."</li>
<li><b>Value:</b> what that piece hands over if it is chosen.</li></ul>
<p>Every query is compared with every key by multiplying their numbers and adding up. A high total is a good match. Softmax turns the totals into shares that add up to 100%. The answer is the mix of the values with those shares.</p>
<div class="formula">shares = softmax( query · key ÷ √size )&nbsp;&nbsp;&nbsp; answer = sum of shares × values</div>
<p>All of it is smooth arithmetic, so it is differentiable, and training can teach the network which questions to ask and which labels to offer.</p>` },
    { kind: "exercise" },
    { kind: "lab", h: "Let the map ask", text: "Train a real attention network that draws the map from all eight cameras. Then click a square and see where it looks.", toy: "A toy world: the pictures are drawn, a camera sees only a few pixels, and the networks are tiny. They really are trained, right here in your browser." },
    { kind: "more", h: "How the map squares get their questions", html: `
<p>At the start the map is empty. Each square knows only its position, written as a pattern of sine and cosine waves. That is a positional encoding. A small network turns the pattern into a query. The pictures provide the keys and the values.</p>
<p>Several of these attentions run side by side, so that one can follow curbs while another follows cars. This is called multi-head attention. Karpathy says that a single block of it already did much of the work.</p>` },
    { kind: "more", h: "A small point about names", html: `
<p>In the talk it is called self-attention. Most textbooks would call this cross-attention, because the questions come from the map and the answers from the pictures. In self-attention, both come from the same place. The arithmetic is the same.</p>
<p>A network built around attention is a transformer. It was introduced in 2017 for translating text, and chatbots are built on it too. There, each word asks which other words matter to it.</p>
<p>Researchers outside Tesla have published designs of the same kind. BEVFormer, from 2022, is a good one to read, because its paper and code are open.</p>` }
  ],
  talk: { at: "12:02", text: "He first explains why a fixed projection fails, with one yellow square that may or may not be a curb. The transformer comes at 13:03 and the results at 15:24. He calls the difference \"night and day\". He gives no numbers for it." },
  discuss: [
    ["Attention shows where the network looked. Does that explain its answer?", "Only partly. It shows which places were mixed in, but not what was done with them afterward. Researchers disagree on how far you can trust attention as an explanation. It is a clue, not a reason."],
    ["Every map square is compared with every piece of every picture. What does that cost?", "Squares times pieces. With 10,000 squares and 8 cameras of 1,000 pieces, that is 80 million comparisons. This is why teams shrink the features first, and why BEVFormer lets each square look only at a few likely spots."]
  ],
  sources: [SRC.attention, SRC.bev, SRC.transcript, SRC.talk]
},
{
  n: 11, stage: 2, title: "Straighten the cameras", minutes: 10, exercise: "rectify",
  summary: "No two cars have their cameras in exactly the same place. Reshape every picture as if it came from one ideal camera, and the network can stop worrying about it.",
  goals: ["Say what calibration measures", "Explain the blurry-average test from the talk", "Decide what to teach a network and what to compute"],
  sections: [
    { kind: "start", h: "Treat all cars the same", html: `
<p>Train on pictures from thousands of cars and run the same network in each of them. It learns that a certain pixel means a certain place on the ground.</p>` },
    { kind: "wall", h: "Every car is a little crooked", html: `
<p>No camera ends up pointing exactly as planned. Karpathy says that all the cars are slightly cockeyed, each in its own way. You saw in lesson 9 what a small error does far away. The network sees thousands of slightly different cars and can only learn a blurred average.</p>` },
    { kind: "fix", h: "Use a virtual camera", html: `
<p>Each car's calibration tells where its cameras really point. There are two parts to it: the extrinsics (where the camera sits and which way it faces) and the intrinsics (how its lens forms a picture). With both, you can bend each picture into what an ideal, perfectly placed camera would have seen. That is a virtual camera, and the step is called rectification.</p>
<p>The calibration numbers could also go into the network as extra inputs. The team found that straightening the pictures works much better.</p>` },
    { kind: "exercise" },
    { kind: "lab", h: "Turn the cameras back", text: "All the cameras in this small world are turned by 10 degrees. Straighten the pictures and watch the score come back.", toy: "A toy world: the pictures are drawn, a camera sees only a few pixels, and the networks are tiny. They really are trained, right here in your browser." },
    { kind: "more", h: "The lesson behind the lesson", html: `
<p>It is tempting to let the network learn everything. But the geometry of a camera is known exactly. If you can compute something, compute it, and leave the network the part nobody can write down. It then has an easier job and needs fewer examples.</p>
<p>That seems to go against lesson 9, where hand-written code was the problem. The difference is that merging reports needed <em>judgment</em>, and straightening a picture needs only <em>measurement</em>.</p>` }
  ],
  talk: { at: "14:22", text: "To show that it works, he averages the rear-facing pictures of many cars. Without straightening, the average is a smear. With it, he points out that the mirror comes out really crisp. The exercise repeats this test with a drawn picture." },
  discuss: [
    ["What happens if the calibration itself is wrong, for example after a small bump?", "Then straightening moves every picture to the wrong place, with full confidence. So a car has to keep measuring its calibration while it drives. In the exercise, the last slider shows how little error it takes to see blur."],
    ["Can you think of a case in your own work where a step should be computed and not learned?", "Good candidates have an exact answer: converting units and time zones, adding up an invoice, checking a signature. Use learning for the fuzzy part, such as reading the invoice in the first place."]
  ],
  sources: [SRC.transcript, SRC.chen, SRC.talk]
},
{
  n: 12, stage: 3, title: "Two kinds of memory", minutes: 14, exercise: "queue",
  summary: "One moment is not enough. A queue of recent features remembers, and there is a good reason to fill one by time and another by distance.",
  goals: ["List questions that a single picture can't answer", "Explain when a time queue forgets", "Explain why a distance queue fixes that"],
  sections: [
    { kind: "start", h: "Treat every moment as new", html: `
<p>The network from lessons 9 to 11 draws a good map from eight pictures. A moment later it gets eight new ones and starts from nothing.</p>` },
    { kind: "wall", h: "Some answers are not in the picture", html: `
<p>Is that car parked, or just waiting? How fast is it going? Is there still a cyclist behind the bus? Was there a left-turn arrow on the road 50 meters ago? One moment can't tell you, however good the network is. The information is not there.</p>` },
    { kind: "fix", h: "Keep a queue", html: `
<p>Store the features of recent moments in a feature queue, together with how the car itself has moved, its kinematics. Then let the next part of the network look at all of them. When a new one is added, the oldest drops off.</p>
<p>So when do you add one? The first answer is by the clock. The talk's example is every 27 milliseconds, which is about once per picture at 36 pictures a second.</p>` },
    { kind: "wall", h: "The red light problem", html: `
<p>You pass a turn arrow painted on the road and stop at a red light. The clock keeps ticking, and the queue fills up with pictures of the same bumper. By the time the light turns green, the arrow has been pushed out.</p>` },
    { kind: "fix", h: "Add a second queue that counts meters", html: `
<p>This one gets a new entry only when the car has moved a certain distance. While you wait, nothing is added, so nothing is lost. The time queue is for things that move, such as a car hidden for two seconds. The distance queue is for things on the road that you have driven past. They need both.</p>` },
    { kind: "exercise" },
    { kind: "lab", h: "Follow a hidden car", text: "Compare a network that sees only the present with one that gets the last eight moments. It uses a simple time queue.", toy: "A toy world: the pictures are drawn, a camera sees only a few pixels, and the networks are tiny. They really are trained, right here in your browser." }
  ],
  talk: { at: "16:30", text: "He starts with the questions that need video. The time queue comes at 18:31 and the distance queue at 19:00. He says only that the distance is fixed. One written summary of the talk gives it as 1 meter." },
  discuss: [
    ["What else could decide when to store a moment, besides time and distance?", "Change. You could store a moment when something new appears, or let the network decide what is worth keeping. That is flexible but harder to train and to check. Fixed rules are easy to reason about, and here two simple ones cover each other's gap."],
    ["Why store features and not the pictures?", "They are smaller, and the expensive work is already done. A picture would have to go through the backbone again each time it is used."]
  ],
  sources: [SRC.transcript, SRC.chen, SRC.talk]
},
{
  n: 13, stage: 3, title: "A map that remembers", minutes: 12, exercise: "spatial",
  summary: "Instead of storing whole moments, keep one map in memory and update only the squares you can see right now.",
  goals: ["Explain what a recurrent network carries along", "Say when the spatial RNN should not write", "Describe why video helps with speed and hidden cars"],
  sections: [
    { kind: "start", h: "Look through the whole queue every time", html: `
<p>The queue holds a row of moments. Something has to combine them. The team looked at several ways: convolutions that also slide over time, transformers, and recurrent networks.</p>` },
    { kind: "wall", h: "A queue only reaches so far back", html: `
<p>Whatever falls out of the queue is gone. Make the queue longer, and each step has more to work through. But most of what you saw, such as the road itself, has not changed at all.</p>` },
    { kind: "fix", h: "Update a memory instead", html: `
<p>A recurrent network, or RNN, keeps a memory called the hidden state. At each moment it takes the old memory and the new input, and makes a new memory. The past does not have to be read again.</p>
<p>Now use what we know about driving: cars move over a flat surface. So lay out the memory like a map, with a small set of numbers in each square. As the car drives, only the squares nearby are updated. That is the spatial RNN from the talk.</p>
<p>The network also learns when <em>not</em> to write. If a truck blocks the view of a square, what the camera sees there is the truck. Writing it down would wipe out a good memory. So it leaves the square alone until the view is clear.</p>` },
    { kind: "exercise" },
    { kind: "more", h: "What memory gave them", html: `
<ul><li><b>Hidden cars stay.</b> When a car passes in front of two others, the network without memory loses them. The one with memory keeps them.</li>
<li><b>Bad views are ignored.</b> With a half-hidden car, the single-moment network must guess and guesses badly. The video network knows that the view is partial.</li>
<li><b>Speed.</b> You can't read speed from one picture. With video, the talk shows speeds that lie nearly on top of what radar measured.</li></ul>
<p>These are results the speaker showed on slides. He gave no error figures for them, so treat them as his judgment.</p>
<p>He adds an idea: combine many drives of the same road, and the memory could grow into something like a detailed map, made of learned features and not of drawn lines.</p>` }
  ],
  talk: { at: "19:44", text: "First the options they looked at, then the spatial RNN at 20:00. At 20:37 you see its memory being painted as the car drives. The hidden cars are at 22:25 and the comparison with radar at 23:27." },
  discuss: [
    ["When could remembering be worse than forgetting?", "When the world has changed: a parked car drove off, or a lane was closed overnight. A memory that is trusted too long shows things that are gone. The network has to learn how quickly to doubt what it remembers, and moving things should fade faster than curbs."],
    ["Why is it useful that the memory is laid out like a map?", "Each square always means the same place. So the network knows where to write, can leave the rest alone, and can use the car's own movement to line things up. With one long list of numbers it would have to learn all that from scratch."]
  ],
  sources: [SRC.transcript, SRC.chen, SRC.bev]
},
{
  n: 14, stage: 4, title: "The whole pipeline", minutes: 13, exercise: "pipeline",
  summary: "Eight pictures go in at the bottom and a map of the world comes out at the top. Every part in between is there because something broke without it.",
  goals: ["Put the parts in order from memory", "Name what breaks when you take one out", "Name the two open problems from the end of the talk"],
  sections: [
    { kind: "start", h: "Where it began", html: `
<p>One camera, one picture, one network, one lane. Good enough to follow a highway.</p>` },
    { kind: "fix", h: "Where it ended up", html: `
<table><thead><tr><th>Part</th><th>What it does</th><th>What broke without it</th><th>Lesson</th></tr></thead><tbody>
<tr><td>Rectification</td><td>Straightens every picture to one virtual camera</td><td>Every car is a little crooked</td><td><a href="#/lesson/11">11</a></td></tr>
<tr><td>RegNet backbone</td><td>Turns pixels into features at several sizes</td><td>Raw pixels are too many and mean too little</td><td><a href="#/lesson/7">7</a></td></tr>
<tr><td>BiFPN</td><td>Lets fine and coarse features help each other</td><td>Tiny, distant objects can't be told apart</td><td><a href="#/lesson/7">7</a></td></tr>
<tr><td>Transformer</td><td>Carries features from eight pictures to one map</td><td>Good pictures made bad maps</td><td><a href="#/lesson/10">10</a></td></tr>
<tr><td>Feature queue</td><td>Keeps recent moments, by time and by distance</td><td>Hidden cars and old road markings are lost</td><td><a href="#/lesson/12">12</a></td></tr>
<tr><td>Video module</td><td>Joins the moments, for example with a spatial RNN</td><td>No speed, no lasting map</td><td><a href="#/lesson/13">13</a></td></tr>
<tr><td>HydraNet heads</td><td>Read off cars, lanes, lights and more</td><td>One network per question is too slow</td><td><a href="#/lesson/8">8</a></td></tr></tbody></table>` },
    { kind: "exercise" },
    { kind: "lab", h: "The first version and the last", text: "Run the beginning and the end of the course side by side, on the same scene.", toy: "How far is this from the real thing? The world here is flat, each camera sees one row of eight pixels, and the networks have a few thousand weights. It copies the ideas of the talk from August 2021, not the system in a car, and it is not made or approved by Tesla or Andrej Karpathy." },
    { kind: "wall", h: "What was still open", html: `
<p>The talk ends with two problems the team had not solved.</p>
<ul><li><b>Time and space come together late.</b> The network first understands each moment and only then compares them. They wanted to try joining them earlier.</li>
<li><b>The answer is a dense grid.</b> The heads fill a raster with an answer in every square, and turning that into neat lanes takes extra computing in a car with strict latency limits. It would be better to predict the lanes directly, point by point.</li></ul>
<p>Lesson 16 shows what they did about it later.</p>` }
  ],
  talk: { at: "24:09", text: "The whole diagram, from bottom to top, in under a minute. The two open problems follow at 24:56. If you can explain each box before he does, you have understood the talk." },
  discuss: [
    ["If you could keep only three of the seven parts, which would they be?", "There is no single right answer. One good case: a backbone, because nothing works without features. The transformer, because it produces the map you need. And memory, because so much is hidden at any moment. You could then try to live with separate heads, crooked cameras and weak distant vision, and find out which hurts first."],
    ["How would you test whether a part is really needed?", "Take it out, train again, and compare on the same test set. Researchers call that an ablation. Take out one part at a time, and use several random starts so that luck does not decide."]
  ],
  sources: [SRC.transcript, SRC.chen, SRC.talk]
},
{
  n: 15, stage: 4, title: "Where the examples come from", minutes: 12, exercise: "labels",
  summary: "A network is only as good as its examples. Getting millions of good ones took a change as big as the change in the network.",
  goals: ["Explain why labeling moved from pictures to 3D", "Describe auto-labeling and why it may look into the future", "Explain how to collect rare cases on purpose"],
  sections: [
    { kind: "start", h: "People draw on pictures", html: `
<p>The network now answers on a map, so its examples need right answers on a map as well. At first, people outlined cars and lanes by hand in single pictures. Tesla used an outside company, found it slow and not good enough, and built its own team. In the talk they put it at more than 1,000 people.</p>` },
    { kind: "wall", h: "The same curb, thousands of times", html: `
<p>Take a curb that three cameras see for 30 seconds. At 36 pictures a second, that makes more than 3,000 pictures. It is one curb. Drawing it again in each is slow, and the drawings won't quite agree.</p>` },
    { kind: "fix", h: "Label once in 3D", html: `
<p>First rebuild the scene in 3D from the whole clip. Then a person marks the curb once, in that 3D scene. The computer works out where it shows up in every picture. Karpathy sums it up like this: people are good at saying <em>what</em> something is, and computers are good at geometry.</p>` },
    { kind: "wall", h: "Still not enough", html: `
<p>Even this was too slow for the millions of examples they wanted.</p>` },
    { kind: "fix", h: "Let big networks write the labels", html: `
<p>On servers there is no hurry. So large networks can go through a recorded clip of 45 seconds to a minute, and people check the result. This is auto-labeling. It has an advantage the car never has: it can look at what happens <em>next</em>. If a person walks behind a parked car and comes out again, the recording shows where they were all along.</p>
<p>Several cars that drove the same road can be combined, so one good drive helps to label the others.</p>` },
    { kind: "exercise" },
    { kind: "more", h: "Collecting the rare cases", html: `
<p>Most driving is boring, and a million boring clips teach little. A data engine is a loop: find where the network fails, collect more of exactly that, label it, train, and repeat.</p>
<p>In a talk two months earlier, Karpathy described how they did this to drive without radar. They set up more than 200 triggers, small tests that run in cars and save a clip when something looks off, for example when two cameras disagree. New networks ran in shadow mode, where they control nothing and are only compared. That gave about a million clips of ten seconds and six billion labels, in seven rounds. At AI Day itself another speaker gave larger totals for the same project: two and a half million clips and more than ten billion labels.</p>
<p>What can't be collected can be simulated. That helps with things that are too rare or too hard to label.</p>` }
  ],
  talk: { at: null, text: "This part is not in the 25-minute clip. It comes later in the full event. Karpathy covers labeling by hand, and Ashok Elluswamy covers auto-labeling.", link: ["Read the transcript of that part", "https://elonmuskinterviews.wordpress.com/2021/09/29/tesla-ai-day-the-presentation-ii/"] },
  discuss: [
    ["If a network writes the labels for another network, won't mistakes be copied?", "Yes, that is a real risk. It works because the labeling network has more to go on: more time, more computing and the whole clip. People check samples, and other measurements are compared. If the teacher knew no more than the student, there would be little point."],
    ["Cameras in customers' cars feed this loop. What should the owners be told, and be able to choose?", "At the least: what is recorded, when, who can see it, how long it is kept, and how to say no. People outside the car are filmed as well and were never asked. Being useful for safety does not settle these questions. It makes clear answers more important."]
  ],
  sources: [SRC.transcript2, SRC.cvpr]
},
{
  n: 16, stage: 4, title: "What came next", minutes: 18, exercise: "occupancy",
  summary: "The talk is from August 2021. Since then the same ideas went further: from boxes to filled space, from grids to sentences, and from parts to one network.",
  goals: ["Explain why boxes are not enough", "Connect the later steps to the open problems in the talk", "Keep apart what is published and what is claimed"],
  sections: [
    { kind: "start", h: "Put a box around every object", html: `
<p>In the 2021 design, a head finds cars, trucks and people and puts a box around each. For most traffic that works.</p>` },
    { kind: "wall", h: "The world has things without a name", html: `
<p>An overturned truck, a fallen tree, a ladder sticking out of a van. A detector that knows ten kinds of object can miss the eleventh. And a box is a poor shape for a crane.</p>` },
    { kind: "fix", h: "Ask what space is filled", html: `
<p>In 2022, Tesla showed an occupancy network. It splits the space around the car into small cubes called voxels, and says for each one whether something is in it, and whether it moves. It does not need to know what the thing is. You don't need the name of an object to avoid it.</p>
<p>It has the same start as in this course: eight cameras, a RegNet, a BiFPN, attention and earlier moments. Only the output changed. Notes from AI Day 2022 say that it ran every 10 milliseconds in the car.</p>` },
    { kind: "exercise" },
    { kind: "more", h: "Lanes as sentences", html: `
<p>Remember the open problem about dense grids. At AI Day 2022, the team showed a network that writes lanes down step by step, the way a chatbot writes words: start here, go on to there, split here. That gives the lanes and how they connect, directly, with no grid to clean up. It is the same attention idea, now on the output side.</p>` },
    { kind: "lab", h: "Write one piece at a time", text: "This is how that lanes network writes, with words in place of lane points. The network is tiny, and it learned from about 100 short sentences. The last steps show another job for networks, and when not to use one." },
    { kind: "more", h: "One network from camera to steering", html: `
<p>In 2021 the network drew the map, and a separate planner decided how to drive. As described at AI Day, that planner relied largely on search and optimization, with learned parts still being worked on. According to reports on version 12 of Tesla's software, which reached customers in early 2024, a single network trained on video clips replaced more than 300,000 lines of that code for city streets. It is the step from lesson 9 again: move the hand-written part into the network and train end to end.</p>
<p>It also has a price. If something goes wrong, there is no line of code to point to, and no simple map in the middle to inspect. How to test and trust such systems is an open question.</p>` },
    { kind: "more", h: "How sure is all this?", html: `
<p>Tesla shows its work in talks, not in papers with full results. So the general ideas are well supported, because others have published and tested similar designs. How well Tesla's own version works is mostly the company's own account. This course explains ideas. It does not say how safe any product is.</p>` }
  ],
  talk: { at: "24:56", text: "Listen again to the two open problems, and compare them with the steps above." },
  discuss: [
    ["You now know the path from one camera to one network. What would you expect to break next?", "There is no answer key. Some candidates: rare situations with no examples, explaining a decision after an accident, places that look very different from the training data, and noticing when the network should not be trusted. Pick one and ask the usual questions. What is the simplest fix, and where would that break?"],
    ["Where else have you seen the pattern of \"simplest version, wall, one fix\"?", "Almost everywhere things get built: web pages, companies, recipes. It is also a good way to read any technical talk. For each new box on a slide, ask what went wrong before it was there."]
  ],
  sources: [SRC.occ, SRC.ai22, SRC.e2e, SRC.bev]
}
);
