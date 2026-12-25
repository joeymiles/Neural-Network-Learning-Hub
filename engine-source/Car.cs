// What the page can ask about the car vision course. Vehicles cross over as five numbers each:
// x, y, half width, half height, and 1 for a truck.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.InteropServices.JavaScript;

namespace PSNeuron.Web
{
    public static partial class Car
    {
        static readonly Random random = new Random(4);
        static Highway.View view;
        static float[] picture;
        static List<Vehicle> scene;
        static Crossing crossing;

        static double[] Boxes(List<Vehicle> list) { return list.SelectMany(v => new[] { v.X, v.Y, v.HalfX, v.HalfY, v.Truck ? 1.0 : 0 }).ToArray(); }

        // ---- stages 1 and 2 --------------------------------------------------

        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object HighwayData(int[] questions) { return Highway.Make(3000, 1, questions); }

        /// <summary>How often each answer is right on 1,000 pictures the network has never seen.</summary>
        [JSExport]
        internal static double[] HighwayScore([JSMarshalAs<JSType.Any>] object net, int[] questions)
        {
            Dataset test = Highway.Make(1000, 99, questions);
            var right = new double[questions.Length];
            for (int i = 0; i < test.Count; i++)
            {
                float[] said = ((FastNetwork)net).Predict(test.Inputs[i]);
                for (int q = 0; q < right.Length; q++) if (Highway.Right(questions[q], said[q], test.Targets[i][q])) right[q]++;
            }
            return right.Select(n => n / test.Count).ToArray();
        }

        [JSExport] internal static void NewPicture() { view = Highway.Random(random); picture = Highway.Picture(view, random); }
        [JSExport] internal static double[] Picture() { return Engine.Wide(picture); }
        [JSExport] internal static double[] PictureTruth() { return Engine.Wide(Highway.Answers(view)); }
        [JSExport] internal static bool AnswerRight(int question, double said, double truth) { return Highway.Right(question, (float)said, (float)truth); }

        // ---- stages 3 and 4 --------------------------------------------------

        /// <summary>A new scene. "hard" looks for a single vehicle that the separate cameras report three times or more.</summary>
        [JSExport]
        internal static void NewScene([JSMarshalAs<JSType.Any>] object hard)
        {
            for (int tries = 0; tries < 300; tries++)
            {
                scene = Road.Scene(random, 3, 0);
                if (hard == null || scene.Count == 1 && ((SeparateCameras)hard).Detect(Road.See(scene, 0), 0).Count >= 3) return;
            }
        }

        [JSExport] internal static double[] SceneBoxes() { return Boxes(scene); }
        [JSExport] internal static double[] SceneMap() { return Engine.Wide(Road.Map(scene)); }
        [JSExport] internal static double[] SeeScene(double turned) { return Engine.Wide(Road.See(scene, turned)); }
        [JSExport] internal static double[] Straighten(double[] row, double turned) { return Engine.Wide(Road.Straighten(Engine.Narrow(row), turned)); }

        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object NewCameras() { var c = new SeparateCameras(1); c.MakeData(12000, 1); return c; }
        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object CamerasNetwork([JSMarshalAs<JSType.Any>] object cameras) { return ((SeparateCameras)cameras).Network; }
        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object CamerasData([JSMarshalAs<JSType.Any>] object cameras) { return ((SeparateCameras)cameras).Data; }
        /// <summary>The map score, the vehicles reported per scene, and those really there.</summary>
        [JSExport] internal static double[] CamerasScore([JSMarshalAs<JSType.Any>] object cameras, double join) { return ((SeparateCameras)cameras).Score(join, 500, 5); }
        [JSExport] internal static double[] Detect([JSMarshalAs<JSType.Any>] object cameras, double[] row, double join) { return Boxes(((SeparateCameras)cameras).Detect(Engine.Narrow(row), join)); }

        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object NewMapNetwork() { return new AttentionMap(1); }
        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object MapData(int count, int seed, double turned, bool straighten) { return MapLesson.Make(count, seed, turned, straighten); }
        /// <summary>Trains for a moment. Returns how far the planned training is, from 0 to 1.</summary>
        [JSExport]
        internal static double TrainMap([JSMarshalAs<JSType.Any>] object net, [JSMarshalAs<JSType.Any>] object data, int epochs, double milliseconds)
        {
            var map = (AttentionMap)net;
            map.TrainFor((Dataset)data, epochs, milliseconds, 0.02);
            return map.Progress(epochs);
        }
        [JSExport] internal static int MapEpoch([JSMarshalAs<JSType.Any>] object net) { return ((AttentionMap)net).Epoch; }
        [JSExport] internal static double ScoreMap([JSMarshalAs<JSType.Any>] object net, [JSMarshalAs<JSType.Any>] object data) { return MapLesson.Score((AttentionMap)net, (Dataset)data); }
        [JSExport] internal static double[] PredictMap([JSMarshalAs<JSType.Any>] object net, double[] row) { return Engine.Wide(((AttentionMap)net).Predict(Engine.Narrow(row))); }
        [JSExport] internal static double[] LookOf([JSMarshalAs<JSType.Any>] object net, int cell) { return Engine.Wide(((AttentionMap)net).LookOf(cell)); }

        // ---- stage 5 -----------------------------------------------------------

        [JSExport] [return: JSMarshalAs<JSType.Any>]
        internal static object CrossingData(int frames) { return Crossing.Make(10000, frames, 1); }
        /// <summary>How often it is within 2 meters: for cars in view, then for hidden ones.</summary>
        [JSExport] internal static double[] CrossingScore([JSMarshalAs<JSType.Any>] object net, int frames) { return Crossing.Score((FastNetwork)net, frames, 1500, 99); }

        /// <summary>A car that drives from one side of the map to the other. Returns how many frames that takes.</summary>
        [JSExport]
        internal static double NewCrossing()
        {
            crossing = Crossing.Random(random);
            crossing.Speed = Math.Sign(crossing.Speed) * 6;
            crossing.CarX = 13.4 * Math.Sign(crossing.Speed);
            return 26.8 / 6 / Road.FrameSeconds;
        }
        [JSExport] internal static double[] CrossingBoxes(double ago) { return Boxes(crossing.At(ago)); }
        [JSExport] internal static double[] CrossingRow(double ago) { return Engine.Wide(Road.See(crossing.At(ago), 0)); }
        [JSExport] internal static bool CrossingHidden(double ago) { return crossing.Hidden(ago); }
        [JSExport] internal static double[] CrossingSpots([JSMarshalAs<JSType.Any>] object net, int frames, double ago) { return Engine.Wide(((FastNetwork)net).Predict(crossing.Queue(frames, ago))); }
    }
}
