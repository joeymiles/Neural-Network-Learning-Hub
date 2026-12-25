// What the page can ask the engine. Networks, datasets and races stay here, and the page holds
// references to them. Numbers cross over as double[], with tables written row after row.
using System;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Versioning;

[assembly: SupportedOSPlatform("browser")]

namespace PSNeuron.Web
{
    public static partial class Engine
    {
        static readonly Random random = new Random();

        public static void Main() { }

        internal static double[] Wide(float[] v) { return Array.ConvertAll(v, x => (double)x); }
        internal static float[] Narrow(double[] v) { return Array.ConvertAll(v, x => (float)x); }
        internal static double[] Flat(float[][] rows) { return rows.SelectMany(r => r).Select(x => (double)x).ToArray(); }

        // ---- networks ------------------------------------------------------

        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object NewNetwork(int[] sizes, string activation, string output, double rate, int seed) { return new FastNetwork(sizes, activation, output, (float)rate, seed); }

        static FastNetwork Net(object net) { return (FastNetwork)net; }

        [JSExport] internal static int[] Sizes([JSMarshalAs<JSType.Any>] object net) { return Net(net).GetSizes(); }
        [JSExport] internal static void SetActivation([JSMarshalAs<JSType.Any>] object net, string name) { Net(net).Activation = name; }
        [JSExport] internal static void SetRate([JSMarshalAs<JSType.Any>] object net, double rate) { Net(net).LearningRate = (float)rate; }
        [JSExport] internal static int Epoch([JSMarshalAs<JSType.Any>] object net) { return Net(net).Epoch; }
        [JSExport] internal static double[] Predict([JSMarshalAs<JSType.Any>] object net, double[] input) { return Wide(Net(net).Predict(Narrow(input))); }
        /// <summary>What every neuron said during the last Predict, layer after layer.</summary>
        [JSExport] internal static double[] Values([JSMarshalAs<JSType.Any>] object net) { return Flat(Net(net).GetValues()); }
        [JSExport] internal static double[] Weights([JSMarshalAs<JSType.Any>] object net) { return Flat(Net(net).CloneWeights()); }
        [JSExport] internal static double[] NeuronWeights([JSMarshalAs<JSType.Any>] object net, int layer, int neuron) { return Wide(Net(net).GetNeuronWeights(layer, neuron)); }
        [JSExport] internal static void SetNeuronWeights([JSMarshalAs<JSType.Any>] object net, int layer, int neuron, double[] w) { Net(net).SetNeuronWeights(layer, neuron, Narrow(w)); }
        [JSExport] internal static void SetWeight([JSMarshalAs<JSType.Any>] object net, int layer, int neuron, int index, double value) { Net(net).SetWeight(layer, neuron, index, (float)value); }
        [JSExport] internal static void RandomizeNeuron([JSMarshalAs<JSType.Any>] object net, int layer, int neuron) { Net(net).RandomizeNeuron(layer, neuron); }
        [JSExport] internal static void CopyOverlap([JSMarshalAs<JSType.Any>] object to, [JSMarshalAs<JSType.Any>] object from) { Net(to).CopyOverlap(Net(from)); }

        [JSExport] internal static int TrainFor([JSMarshalAs<JSType.Any>] object net, [JSMarshalAs<JSType.Any>] object data, int epochs, double milliseconds) { return Net(net).TrainFor((Dataset)data, epochs, milliseconds); }
        [JSExport] internal static double Loss([JSMarshalAs<JSType.Any>] object net, [JSMarshalAs<JSType.Any>] object data) { return Net(net).Loss((Dataset)data); }
        [JSExport] internal static double Accuracy([JSMarshalAs<JSType.Any>] object net, [JSMarshalAs<JSType.Any>] object data) { return Net(net).Accuracy((Dataset)data); }

        /// <summary>Loss, guess loss, accuracy, silent, stuck, hidden neurons, first, before, now, jumpiness, worse.</summary>
        [JSExport]
        internal static double[] Checkup([JSMarshalAs<JSType.Any>] object net, [JSMarshalAs<JSType.Any>] object data, int rows)
        {
            var c = new Checkup(Net(net), (Dataset)data, rows);
            return new[] { c.Loss, c.GuessLoss, c.Accuracy, c.Silent, c.Stuck, c.HiddenNeurons, c.First, c.Before, c.Now, c.Jumpiness, c.Worse };
        }

        /// <summary>The first answer at every point of a grid over the map, row by row from the top.</summary>
        [JSExport]
        internal static double[] Grid([JSMarshalAs<JSType.Any>] object net, int size)
        {
            var result = new double[size * size];
            var input = new float[2];
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                {
                    input[0] = ((x + 0.5f) / size - 0.08f) / 0.84f;
                    input[1] = ((size - y - 0.5f) / size - 0.08f) / 0.84f;
                    result[y * size + x] = Net(net).Predict(input)[0];
                }
            return result;
        }

        // ---- loss over time --------------------------------------------------

        sealed class Kept { public double[] Loss; }

        /// <summary>A copy of the losses so far, or null when there is nothing worth comparing with.</summary>
        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object KeepHistory([JSMarshalAs<JSType.Any>] object net)
        {
            var h = Net(net).LossHistory;
            return h.Count < 10 || h.Exists(v => !double.IsFinite(v)) ? null : new Kept { Loss = h.ToArray() };
        }

        static System.Collections.Generic.IList<double> History(object from) { return from is Kept k ? k.Loss : Net(from).LossHistory; }

        /// <summary>How many epochs there are, the highest loss, then up to "points" values spread over the first "shown" epochs.</summary>
        [JSExport]
        internal static double[] LossLine([JSMarshalAs<JSType.Any>] object from, int shown, int points)
        {
            var h = History(from);
            shown = shown <= 0 ? h.Count : Math.Min(shown, h.Count);
            points = Math.Min(points, shown);
            var line = new double[2 + points];
            line[0] = h.Count;
            for (int i = 0; i < h.Count; i++) if (h[i] > line[1]) line[1] = h[i];
            for (int k = 0; k < points; k++) line[2 + k] = h[points < 2 ? 0 : (int)((long)k * (shown - 1) / (points - 1))];
            return line;
        }

        [JSExport] internal static double LossAt([JSMarshalAs<JSType.Any>] object from, int epoch) { return History(from)[epoch]; }

        // ---- data ------------------------------------------------------------

        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object NewData(double[] rows, int inputs, int outputs)
        {
            int width = inputs + outputs, count = rows.Length / width;
            var x = new float[count][];
            var y = new float[count][];
            for (int r = 0; r < count; r++)
            {
                x[r] = Narrow(rows[(r * width)..(r * width + inputs)]);
                y[r] = Narrow(rows[(r * width + inputs)..((r + 1) * width)]);
            }
            return new Dataset(x, y);
        }

        [JSExport] internal static int RowCount([JSMarshalAs<JSType.Any>] object data) { return ((Dataset)data).Count; }
        [JSExport] internal static double[] InputRow([JSMarshalAs<JSType.Any>] object data, int row) { return Wide(((Dataset)data).Inputs[row]); }
        [JSExport] internal static double[] TargetRow([JSMarshalAs<JSType.Any>] object data, int row) { return Wide(((Dataset)data).Targets[row]); }
        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object Slice([JSMarshalAs<JSType.Any>] object data, int start, int count) { return ((Dataset)data).Slice(start, count); }

        [JSExport] internal static double[] AlertRows() { return Flat(Samples.Alerts(60, 3)); }
        [JSExport] internal static double[] DotRows(string pattern) { return Flat(Samples.Dots(pattern, 120, 1)); }

        /// <summary>A file of the data folder, which is packed into the engine.</summary>
        static StreamReader File(string name) { return new StreamReader(typeof(Engine).Assembly.GetManifestResourceStream(name)); }
        static string Text(string name) { using (var file = File(name)) return file.ReadToEnd(); }

        /// <summary>All 1,797 digits. The page keeps the last 297 as a test.</summary>
        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object Digits()
        {
            using (var file = File("digits.csv")) return Samples.Digits(file);
        }

        [JSExport] internal static double[] DigitGridOf(double[] points, int[] lengths)
        {
            var strokes = new float[lengths.Length][];
            for (int s = 0, at = 0; s < strokes.Length; at += lengths[s++]) strokes[s] = Narrow(points[at..(at + lengths[s])]);
            return Wide(DigitGrid.FromStrokes(strokes));
        }

        /// <summary>1,000 healthy readings. The network has to repeat what it sees, so the answers are the readings.</summary>
        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object HealthyReadings()
        {
            var r = new Random(1);
            var rows = new float[1000][];
            for (int i = 0; i < rows.Length; i++) rows[i] = Samples.Reading("None", r);
            return new Dataset(rows, rows);
        }

        [JSExport] internal static double[] Reading(string fault) { return Wide(Samples.Reading(fault, random)); }

        /// <summary>How badly a network that learned to repeat normal readings fails to repeat this one.</summary>
        [JSExport] internal static double Surprise([JSMarshalAs<JSType.Any>] object net, double[] reading) { return Miss(Net(net), Narrow(reading)); }

        static double Miss(FastNetwork net, float[] reading)
        {
            float[] repeat = net.Predict(reading);
            double sum = 0;
            for (int i = 0; i < reading.Length; i++) sum += Math.Pow(repeat[i] - reading[i], 2);
            return Math.Sqrt(sum / reading.Length);
        }

        /// <summary>The surprise that only 3 of the first 300 practice rows go over.</summary>
        [JSExport]
        internal static double UsualSurprise([JSMarshalAs<JSType.Any>] object net, [JSMarshalAs<JSType.Any>] object data)
        {
            var scores = ((Dataset)data).Inputs.Take(300).Select(r => Miss(Net(net), r)).ToArray();
            Array.Sort(scores);
            return scores[296];
        }

        // ---- text --------------------------------------------------------------

        /// <summary>Practice for guessing the next word, from a text or, without one, from the sample.</summary>
        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object NewWordLesson(string text, int lookBack) { return new WordLesson(text ?? Text("next-word.txt"), lookBack); }

        /// <summary>Reports with known causes, from a CSV file or, without one, from the sample.</summary>
        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object NewReportLesson(string csv) { return csv != null ? new ReportLesson(csv, null) : new ReportLesson(Text("support-reports.csv"), Text("support-causes.csv")); }

        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object LessonData([JSMarshalAs<JSType.Any>] object lesson, bool test) { return test ? ((TextLesson)lesson).Test : ((TextLesson)lesson).Data; }

        [JSExport]
        internal static string[] LessonTexts([JSMarshalAs<JSType.Any>] object lesson, string which)
        {
            if (which == "names") return ((TextLesson)lesson).Names;
            if (which == "starts") return ((WordLesson)lesson).Starts;
            var r = (ReportLesson)lesson;
            switch (which)
            {
                case "causes": return r.Causes;
                case "checks": return r.Checks;
                case "fixes": return r.Fixes;
                case "others": return r.Others;
                case "tests": return r.Tests.Select(t => t.Text).ToArray();
                default: throw new ArgumentException("Unknown list: " + which);
            }
        }

        /// <summary>The number of the known cause of each report.</summary>
        [JSExport]
        internal static int[] ReportCauses([JSMarshalAs<JSType.Any>] object lesson, bool test) { return (test ? ((ReportLesson)lesson).Tests : ((ReportLesson)lesson).Learn).Select(t => t.Cause).ToArray(); }

        [JSExport] internal static double[] MarkText([JSMarshalAs<JSType.Any>] object lesson, string text) { return Wide(((TextLesson)lesson).Mark(text)); }
        [JSExport] internal static string[] SentenceWords(string text) { return WordLesson.Sentence(text); }
        [JSExport] internal static int CountWords(string report) { return Words.OfReport(report).Distinct().Count(); }

        /// <summary>How much each input speaks for an answer, or against it.</summary>
        [JSExport] internal static double[] Clues([JSMarshalAs<JSType.Any>] object net, double[] input, int answer) { return Wide(Words.Clues(Net(net), Narrow(input), answer)); }
        [JSExport] internal static int Pick(double[] shares, double daring) { return Words.Pick(Narrow(shares), daring, random); }

        /// <summary>Across and up on a flat map for every practice report, and then for this one.</summary>
        [JSExport]
        internal static double[] ReportMap([JSMarshalAs<JSType.Any>] object net, [JSMarshalAs<JSType.Any>] object lesson, double[] input, bool fresh)
        {
            var r = (ReportLesson)lesson;
            var rows = Words.Inside(Net(net), r.Data.Inputs);
            r.Map = Words.Flatten(rows, fresh ? null : r.Map);
            // The report comes last, so the network's values are the ones on show again.
            return Flat(Words.Place(rows.Concat(Words.Inside(Net(net), new[] { Narrow(input) })).ToArray(), r.Map));
        }

        // ---- comparing settings ------------------------------------------------

        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object NewRace([JSMarshalAs<JSType.Any>] object data, int epochs) { return new Race((Dataset)data, epochs); }

        /// <summary>Adds a setting that trains from five random starts.</summary>
        [JSExport]
        internal static void AddLane([JSMarshalAs<JSType.Any>] object race, int[] sizes, string activation, string output, double rate)
        {
            ((Race)race).Lanes.Add(new Lane { Networks = Enumerable.Range(1, 5).Select(seed => new FastNetwork(sizes, activation, output, (float)rate, seed)).ToArray() });
        }

        [JSExport] internal static bool RunRace([JSMarshalAs<JSType.Any>] object race, double milliseconds) { return ((Race)race).Run(milliseconds); }
        [JSExport] internal static double RaceProgress([JSMarshalAs<JSType.Any>] object race) { return ((Race)race).Progress; }
        [JSExport] internal static double[] LaneCurve([JSMarshalAs<JSType.Any>] object race, int lane) { return ((Race)race).Lanes[lane].Curve(); }
        [JSExport] internal static double[] LaneEnds([JSMarshalAs<JSType.Any>] object race, int lane) { return ((Race)race).Lanes[lane].Networks.Select(n => n.LossHistory[n.LossHistory.Count - 1]).ToArray(); }
        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object LaneNetwork([JSMarshalAs<JSType.Any>] object race, int lane) { return ((Race)race).Lanes[lane].Typical(); }
    }
}
