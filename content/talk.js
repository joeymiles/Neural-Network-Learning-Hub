// A guide for watching the talk. Times are in the 25:55 clip and come from its automatic captions.
var TALK = [
  ["0:00", "Opening", "Elon Musk introduces the event. You can skip this.", null],
  ["1:33", "The goal", "Eight cameras in, a 3D picture of the surroundings out, in real time. He compares it to building the part of an animal's brain that sees.", 1],
  ["4:03", "One camera, one picture", "Where they were about four years earlier: following one highway lane.", 6],
  ["4:57", "The backbone", "RegNets, and why features at several sizes are useful.", 7],
  ["5:42", "BiFPN", "The sizes trade information. The example is a blurry car at the end of the highway.", 7],
  ["6:06", "A detection head", "A grid in which every square says whether there is a car.", 8],
  ["6:37", "HydraNets", "One backbone, many heads, three reasons.", 8],
  ["8:42", "The first wall", "Finding the owner in a parking lot needs a map, not pictures.", 9],
  ["9:49", "Good pictures, bad maps", "The same curbs, first in the image and then on the ground.", 9],
  ["10:35", "One vehicle, five cameras", "Why joining the cameras afterward fails.", 9],
  ["12:02", "Which pixel belongs to this square?", "Why a fixed lookup is not enough.", 10],
  ["13:03", "The transformer", "Queries from the map, keys and values from the pictures.", 10],
  ["14:22", "The virtual camera", "All cars are a little crooked. Look for the blurry and the sharp average.", 11],
  ["15:24", "Before and after", "The new map next to the old one.", 10],
  ["16:30", "Why one moment is not enough", "Parked or moving? Hidden or gone?", 12],
  ["18:31", "Two queues", "One filled by time, and from 19:00 one filled by distance.", 12],
  ["20:00", "The spatial RNN", "A memory shaped like a map, and when not to write to it.", 13],
  ["22:25", "Hidden cars", "With and without memory.", 13],
  ["23:27", "Compared with radar", "Distance and speed from video alone.", 13],
  ["24:09", "The whole diagram", "Everything in order, from bottom to top.", 14],
  ["24:56", "What is still open", "Fusing time and space earlier, and getting away from dense grids.", 14]
];
