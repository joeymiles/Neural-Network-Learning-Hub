// The mind map: the ideas of every lesson, in the order of the lessons.
// short: the name on the map. ideas: keyword, meaning, and the part of the lesson that explains it (0 is the first part).
var MAP = [
  { short: "One neuron", ideas: [
    ["Neuron", "Multiply each input by a weight, add everything up, bend the total.", 0],
    ["Weight and bias", "How much an input counts, and a fixed amount on top.", 0],
    ["Learn from examples", "Labels show the right answers, and the computer finds the rule.", 2],
    ["Set it by hand", "Lab: choose the weights yourself, then let training do it.", 3],
    ["Parameters", "All the numbers that training can change.", 4]] },
  { short: "Small steps", ideas: [
    ["Loss", "One number for how wrong the network is.", 0],
    ["Gradient", "Which way is downhill, for every weight.", 2],
    ["Learning rate", "How big each step is. Too big blows up, too small takes forever.", 2],
    ["Walk down the hill", "Exercise: find a step size that reaches the bottom.", 3],
    ["Epoch", "One round through all the examples.", 5]] },
  { short: "Layers", ideas: [
    ["One straight line", "All that a single neuron can draw.", 0],
    ["XOR puzzle", "Four corners that no single line can split.", 1],
    ["Hidden layer", "Several lines, combined into a shape.", 2],
    ["The bend", "Without it, many layers can do no more than one.", 2],
    ["Train a network", "Lab: solve the four corners with a hidden layer.", 3]] },
  { short: "Passing blame back", ideas: [
    ["Nudge and see", "Works, but needs one extra run for each weight.", 0],
    ["Chain rule", "Multiply the slopes along the chain.", 2],
    ["Backward sweep", "All the gradients from one pass back.", 2],
    ["Step through it", "Exercise: follow the numbers forward and backward.", 3],
    ["Differentiable", "Every part needs a slope, or blame can't pass.", 5]] },
  { short: "Learning or memorizing", ideas: [
    ["Overfitting", "Great on known examples, poor on new ones.", 1],
    ["Test set", "Examples kept hidden for an honest check.", 2],
    ["More variety", "More and more varied examples help the most.", 2],
    ["Bend too far", "Exercise: watch the test error climb.", 3],
    ["Validation set", "For comparing settings, so the test set stays fresh.", 5]] },
  { short: "Pixels to features", ideas: [
    ["Grid of numbers", "All that a network receives when it gets a picture.", 0],
    ["Too many weights", "One weight per pixel is wasteful, and it learns things twice.", 1],
    ["Convolution", "Slide one small filter over the whole picture.", 2],
    ["Feature map", "Where the pattern was found, and how clearly.", 2],
    ["Make a filter", "Exercise: draw, and find the edges.", 3],
    ["Channels", "One feature map for each filter.", 5]] },
  { short: "Backbones", ideas: [
    ["ResNet shortcut", "Add a small correction instead of starting over.", 2],
    ["RegNet", "Residual networks in many sizes: speed against accuracy.", 2],
    ["Detail or overview", "Early layers know where, late layers know what.", 3],
    ["BiFPN", "Lets the sizes trade information both ways.", 4],
    ["Name the blur", "Exercise: guess with and without the big picture.", 5]] },
  { short: "One body, many heads", ideas: [
    ["Latency", "About 28 ms for each picture at 36 a second.", 1],
    ["HydraNet", "One shared backbone with many small heads.", 2],
    ["Three benefits", "Speed, independent tasks, saved features.", 2],
    ["Count the time", "Exercise: separate networks against a shared one.", 3],
    ["YOLO-like head", "Every square of a grid says yes or no.", 5]] },
  { short: "Good pictures, bad maps", ideas: [
    ["Image space", "Positions in the picture, in pixels.", 0],
    ["Vector space", "Positions around the car, in meters.", 0],
    ["Errors grow", "One pixel far away covers many meters.", 1],
    ["Occlusion", "What is hidden is in no picture at all.", 1],
    ["Project a curb", "Exercise: move one pixel and watch the map.", 2],
    ["Answer on the map", "One network for all cameras, trained end to end.", 4]] },
  { short: "Attention", ideas: [
    ["No fixed table", "Where to look depends on what is there.", 1],
    ["Query, key, value", "The question, the label and the content.", 2],
    ["Softmax", "Turns scores into shares of 100%.", 2],
    ["Ask eight cameras", "Exercise: click a square and see where it looks.", 3],
    ["Positional encoding", "Tells an empty square where it is.", 5],
    ["Cross-attention", "The map asks and the pictures answer.", 6]] },
  { short: "Straight cameras", ideas: [
    ["Slightly crooked", "No two cars have the same camera angles.", 1],
    ["Calibration", "Where a camera sits, and how its lens works.", 2],
    ["Virtual camera", "Reshape every picture as if from one ideal camera.", 2],
    ["Average 30 cars", "Exercise: from a blur to a sharp edge.", 3],
    ["Compute or learn", "If it can be calculated exactly, calculate it.", 5]] },
  { short: "Two memories", ideas: [
    ["One moment", "Can't show speed, or what is hidden.", 1],
    ["Time queue", "Stores by the clock, for things that move.", 2],
    ["Red light problem", "Waiting pushes out what you need.", 3],
    ["Distance queue", "Stores by meters, for things on the road.", 4],
    ["Drive and wait", "Exercise: see what each queue forgets.", 5]] },
  { short: "A map that remembers", ideas: [
    ["Hidden state", "The memory carried from moment to moment.", 2],
    ["Spatial RNN", "A memory that is laid out like a map.", 2],
    ["When not to write", "Leave a blocked square as it was.", 2],
    ["Drive the tour", "Exercise: fill in the memory as you go.", 3],
    ["Speed from video", "Close to the radar line in the talk.", 4]] },
  { short: "The whole pipeline", ideas: [
    ["Seven parts", "Each is there because something broke.", 1],
    ["Put it together", "Exercise: sort the parts, then find the missing one.", 2],
    ["Late fusion", "Open problem: time and space meet late.", 4],
    ["Dense grids", "Open problem: costly to clean up.", 4]] },
  { short: "The examples", ideas: [
    ["Label in 3D", "Mark a thing once and project it everywhere.", 2],
    ["Auto-labeling", "Large networks write labels and people check them.", 4],
    ["Looking ahead", "A recording shows what happens next.", 4],
    ["Plan the labeling", "Exercise: work out the hours.", 5],
    ["Data engine", "Find mistakes, collect more like them, train, repeat.", 6],
    ["Shadow mode", "Runs silently and is only compared.", 6]] },
  { short: "What came next", ideas: [
    ["No name needed", "A detector misses what it was never taught.", 1],
    ["Occupancy network", "Which small cubes of space are filled.", 2],
    ["Box or cubes", "Exercise: fit a crane into a box.", 3],
    ["Lanes as sentences", "Written step by step, like words.", 4],
    ["One network", "From the cameras straight to the steering.", 6],
    ["Claims and proof", "What is published, and what is only said.", 7]] }
];
