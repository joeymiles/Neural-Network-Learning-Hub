// The practice data of src/PSNeuron/Data.ps1, for the browser. Same formulas and same order of
// random numbers, so both show the same dots. tests/Test-Web.ps1 compares the two.
using System;
using System.Globalization;
using System.IO;

namespace PSNeuron.Web
{
    public static class Samples
    {
        /// <summary>Made-up servers for the first lesson: load, errors, and 1 if someone had to look at it.</summary>
        public static float[][] Alerts(int count, int seed)
        {
            var random = new Random(seed);
            var rows = new float[count][];
            for (int made = 0; made < count;)
            {
                double load = random.NextDouble(), errors = random.NextDouble(), trouble = 0.8 * load + 1.2 * errors - 1;
                // Leave a gap around the line, and keep the two groups the same size.
                if (Math.Abs(trouble) < 0.08 || (trouble > 0) != (made % 2 == 1)) continue;
                rows[made++] = new[] { (float)load, (float)errors, trouble > 0 ? 1f : 0f };
            }
            return rows;
        }

        /// <summary>Two colors of dots: x and y from 0 to 1, then 0 or 1 for the color.</summary>
        public static float[][] Dots(string pattern, int count, int seed)
        {
            var random = new Random(seed);
            var rows = new float[count][];
            for (int i = 0; i < count; i++)
            {
                int group = i % 2;
                double u = random.NextDouble(), jx = (random.NextDouble() - 0.5) * 0.05, jy = (random.NextDouble() - 0.5) * 0.05, x, y, a;
                switch (pattern)
                {
                    case "Circle":
                        double radius = group == 1 ? 0.16 * Math.Sqrt(random.NextDouble()) : 0.3 + 0.12 * random.NextDouble();
                        x = 0.5 + radius * Math.Cos(u * 2 * Math.PI);
                        y = 0.5 + radius * Math.Sin(u * 2 * Math.PI);
                        break;
                    case "Moons":
                        a = u * Math.PI;
                        if (group == 1) { x = 0.38 + 0.25 * Math.Cos(a); y = 0.42 + 0.3 * Math.Sin(a); }
                        else { x = 0.63 - 0.25 * Math.Cos(a); y = 0.58 - 0.3 * Math.Sin(a); }
                        break;
                    case "Spiral":
                        double t = 0.12 + 0.88 * u;
                        a = t * 1.35 * 2 * Math.PI + group * Math.PI;
                        x = 0.5 + 0.42 * t * Math.Cos(a);
                        y = 0.5 + 0.42 * t * Math.Sin(a);
                        jx *= 0.5; jy *= 0.5;
                        break;
                    case "Corners":
                        x = 0.1 + 0.3 * u + 0.5 * random.Next(2);
                        y = 0.1 + 0.3 * random.NextDouble() + 0.5 * ((x > 0.5) ^ (group == 1) ? 1 : 0);
                        break;
                    default: throw new ArgumentException("Unknown pattern: " + pattern);
                }
                rows[i] = new[] { (float)(x + jx), (float)(y + jy), group };
            }
            return rows;
        }

        /// <summary>CPU, memory, disk, network, requests, response time. A fault breaks the pattern between them.</summary>
        public static float[] Reading(string fault, Random random)
        {
            double load = random.NextDouble(), disk = random.NextDouble();
            if (fault != "None") { load *= 0.3; disk *= 0.5; }
            double[] row =
            {
                0.1 + 0.75 * load, 0.3 + 0.4 * load, 0.1 + 0.7 * disk,
                0.1 + 0.6 * load + 0.2 * disk, 0.05 + 0.85 * load, 0.1 + 0.35 * load + 0.4 * disk
            };
            if (fault == "RunawayProcess") row[0] = 0.72;
            if (fault == "SlowReplies") row[5] = 0.66;
            var reading = new float[6];
            for (int k = 0; k < 6; k++)
            {
                double noise = (random.NextDouble() + random.NextDouble() + random.NextDouble() - 1.5) * 0.06;
                reading[k] = (float)Math.Clamp(row[k] + noise, 0.0, 1.0);
            }
            return reading;
        }

        /// <summary>Reads data/digits.csv: 64 pixels from 0 to 16, then the digit.</summary>
        public static Dataset Digits(TextReader csv)
        {
            var x = new System.Collections.Generic.List<float[]>();
            var y = new System.Collections.Generic.List<float[]>();
            csv.ReadLine();
            for (string line = csv.ReadLine(); line != null; line = csv.ReadLine())
            {
                string[] parts = line.Split(',');
                var pixels = new float[64];
                var answer = new float[10];
                for (int i = 0; i < 64; i++) pixels[i] = int.Parse(parts[i], CultureInfo.InvariantCulture) / 16f;
                answer[int.Parse(parts[64], CultureInfo.InvariantCulture)] = 1;
                x.Add(pixels);
                y.Add(answer);
            }
            return new Dataset(x.ToArray(), y.ToArray());
        }
    }
}
