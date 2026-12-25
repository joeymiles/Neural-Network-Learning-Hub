// The two lessons that learn from text, for the browser. Same steps as src/PSNeuron/Text.ps1,
// which explains them. tests/Test-Web.ps1 compares the two.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace PSNeuron.Web
{
    /// <summary>What both lessons share: the words the network knows, and its examples.</summary>
    public abstract class TextLesson
    {
        public string[] Names;
        public Dictionary<string, int> Known;
        public Dataset Data, Test;

        protected void Know(IEnumerable<string> words)
        {
            Names = words.OrderBy(w => w, StringComparer.Ordinal).ToArray();
            Known = Names.Select((w, i) => (w, i)).ToDictionary(p => p.w, p => p.i);
        }

        protected static float[] Only(int index, int size) { var row = new float[size]; row[index] = 1; return row; }

        /// <summary>The network's inputs for a text.</summary>
        public abstract float[] Mark(string text);
    }

    /// <summary>Practice for guessing the next word.</summary>
    public sealed class WordLesson : TextLesson
    {
        public int LookBack;
        public string[] Starts;

        public WordLesson(string text, int lookBack, int mostWords = 200)
        {
            LookBack = lookBack;
            var words = Words.OfText(string.Join("\n", text.Split('\n').Where(l => !l.TrimStart().StartsWith('#'))));
            var sentences = new List<string[]>();
            var one = new List<string>();
            foreach (string w in words)
            {
                one.Add(w);
                // Text without full stops is cut into pieces, so there is still something to keep back.
                if (w == "." || one.Count >= 40) { if (one.Count > 1) sentences.Add(one.ToArray()); one.Clear(); }
            }
            if (one.Count > 1) sentences.Add(one.ToArray());
            if (sentences.Count < 12) throw new ArgumentException("The text needs at least 12 sentences.");

            var learn = sentences.Where((s, i) => i % 6 != 5).ToArray();
            Know(learn.SelectMany(s => s).GroupBy(w => w).OrderByDescending(g => g.Count()).ThenBy(g => g.Key, StringComparer.Ordinal).Take(mostWords).Select(g => g.Key));
            Data = Examples(learn, out Starts);
            Test = Examples(sentences.Where((s, i) => i % 6 == 5).ToArray(), out _);
        }

        Dataset Examples(string[][] sentences, out string[] starts)
        {
            var x = new List<float[]>();
            var y = new List<float[]>();
            var before = new List<string>();
            foreach (var s in sentences)
                for (int i = 0; i < s.Length; i++)
                {
                    if (!Known.TryGetValue(s[i], out int answer)) continue;
                    x.Add(Words.MarkPlaces(s, i, LookBack, Known));
                    y.Add(Only(answer, Names.Length));
                    before.Add(string.Join(" ", s.Take(i)));
                }
            starts = before.ToArray();
            return new Dataset(x.ToArray(), y.ToArray());
        }

        /// <summary>The words of the sentence being written. After a full stop a new one begins.</summary>
        public static string[] Sentence(string text)
        {
            var words = Words.OfText(text);
            return words[(Array.LastIndexOf(words, ".") + 1)..];
        }

        public override float[] Mark(string text)
        {
            var words = Sentence(text);
            return Words.MarkPlaces(words, words.Length, LookBack, Known);
        }
    }

    /// <summary>Support reports with known causes.</summary>
    public sealed class ReportLesson : TextLesson
    {
        public string[] Causes, Checks, Fixes, Others;
        public (string Text, int Cause)[] Learn, Tests;
        /// <summary>How the reports were last laid out as a flat map.</summary>
        public float[][] Map;

        // Words that say how a sentence is built, or belong to made-up addresses, not what it is about.
        static readonly HashSet<string> small = new HashSet<string>(("the is are was an and or of to in on at it its for by be we our my me this that with from but has have as so if www example com").Split(' '));

        /// <summary>Advice holds the columns Cause, Check and Fix. Without it, the reports may have a column Fix.</summary>
        public ReportLesson(string csv, string advice)
        {
            var all = Table(csv);
            if (all.Count == 0 || !all[0].ContainsKey("Report") || !all[0].ContainsKey("Cause")) throw new ArgumentException("The file needs the columns Report and Cause.");
            foreach (var r in all) r["Cause"] = r["Cause"].Trim();
            var rows = all.Where(r => r["Cause"] != "" && r["Report"] != "").ToList();
            Causes = rows.Select(r => r["Cause"]).Distinct().ToArray();
            if (Causes.Length < 2) throw new ArgumentException("The file needs at least two different causes.");
            if (Causes.Length > 12) throw new ArgumentException($"The file has {Causes.Length} different causes. Twelve is the most this lesson can show.");

            var learn = new List<(string, int)>();
            var tests = new List<(string, int)>();
            var seen = new int[Causes.Length];
            foreach (var r in rows)
            {
                int cause = Array.IndexOf(Causes, r["Cause"]);
                seen[cause]++;
                bool isTest = r.TryGetValue("Use", out string use) ? use.Trim().Equals("Test", StringComparison.OrdinalIgnoreCase) : seen[cause] % 6 == 0;
                (isTest ? tests : learn).Add((r["Report"], cause));
            }
            if (tests.Count == 0) throw new ArgumentException("There is nothing to test with. Give a cause at least six reports.");
            for (int c = 0; c < Causes.Length; c++) if (!learn.Exists(l => l.Item2 == c)) throw new ArgumentException($"No report to learn from for: {Causes[c]}");
            Learn = learn.ToArray();
            Tests = tests.ToArray();
            Others = all.Where(r => r["Cause"] == "" && r["Report"] != "").Select(r => r["Report"]).ToArray();

            Know(learn.SelectMany(l => Words.OfReport(l.Item1).Distinct()).Where(w => !small.Contains(w)).GroupBy(w => w).Where(g => g.Count() >= 2).Select(g => g.Key));
            if (Names.Length < 5) throw new ArgumentException("The reports share too few words to learn from.");
            Data = Examples(Learn);
            Test = Examples(Tests);

            var known = (advice != null ? Table(advice) : rows).Where(r => r.TryGetValue("Fix", out string fix) && fix != "").ToList();
            Checks = Causes.Select(c => Advice(known, c, "Check")).ToArray();
            Fixes = Causes.Select(c => Advice(known, c, "Fix")).ToArray();
        }

        static string Advice(List<Dictionary<string, string>> known, string cause, string column)
        {
            var row = known.FindLast(r => r["Cause"] == cause);
            return row != null && row.TryGetValue(column, out string text) ? text : "";
        }

        Dataset Examples((string Text, int Cause)[] items) { return new Dataset(items.Select(i => Mark(i.Text)).ToArray(), items.Select(i => Only(i.Cause, Causes.Length)).ToArray()); }

        public override float[] Mark(string text) { return Words.Mark(Words.OfReport(text), Known); }

        /// <summary>The rows of a CSV file by column name. Quoted fields can hold commas, quotes and line breaks.</summary>
        static List<Dictionary<string, string>> Table(string csv)
        {
            var lines = new List<List<string>>();
            var line = new List<string>();
            var field = new StringBuilder();
            bool quoted = false;
            csv = csv.TrimStart('\uFEFF').Replace("\r\n", "\n").Replace('\r', '\n') + "\n";
            for (int i = 0; i < csv.Length; i++)
            {
                char c = csv[i];
                if (quoted)
                {
                    if (c != '"') field.Append(c);
                    else if (i + 1 < csv.Length && csv[i + 1] == '"') { field.Append('"'); i++; }
                    else quoted = false;
                }
                else if (c == '"') quoted = true;
                else if (c == ',' || c == '\n')
                {
                    line.Add(field.ToString());
                    field.Clear();
                    if (c == ',') continue;
                    if (line.Count > 1 || line[0] != "") lines.Add(line);
                    line = new List<string>();
                }
                else field.Append(c);
            }
            var rows = new List<Dictionary<string, string>>();
            foreach (var values in lines.Skip(1))
            {
                var row = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                for (int k = 0; k < lines[0].Count; k++) row[lines[0][k].Trim()] = k < values.Count ? values[k] : "";
                rows.Add(row);
            }
            return rows;
        }
    }
}
