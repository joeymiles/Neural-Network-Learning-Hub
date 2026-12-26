// Lessons 17 to 21: from neural networks to language models and AI.
Object.assign(SRC, {
  foundation: ["Bommasani and others (2021): On the Opportunities and Risks of Foundation Models", "https://crfm.stanford.edu/report.html"],
  knn: ["IBM: What is the k-nearest neighbors algorithm?", "https://www.ibm.com/think/topics/knn"],
  bayes: ["scikit-learn user guide: Naive Bayes", "https://scikit-learn.org/stable/modules/naive_bayes.html"],
  trees: ["scikit-learn user guide: Decision trees", "https://scikit-learn.org/stable/modules/tree.html"],
  tabular: ["Grinsztajn, Oyallon and Varoquaux (2022): Why do tree-based models still outperform deep learning on tabular data?", "https://arxiv.org/abs/2207.08815"],
  bpe: ["Sennrich, Haddow and Birch (2015): Neural Machine Translation of Rare Words with Subword Units", "https://arxiv.org/abs/1508.07909"],
  tokens: ["OpenAI: What are tokens and how to count them?", "https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them"],
  embed: ["Google Machine Learning Crash Course: embeddings", "https://developers.google.com/machine-learning/crash-course/embeddings/embedding-space"],
  gpt3: ["Brown and others (2020): Language Models are Few-Shot Learners (GPT-3)", "https://arxiv.org/abs/2005.14165"],
  llama: ["Touvron and others (2023): LLaMA, Open and Efficient Foundation Language Models", "https://arxiv.org/abs/2302.13971"],
  llama3: ["Llama Team (2024): The Llama 3 Herd of Models", "https://arxiv.org/abs/2407.21783"],
  rope: ["Su and others (2021): RoFormer, Rotary Position Embedding", "https://arxiv.org/abs/2104.09864"],
  instruct: ["Ouyang and others (2022): Training language models to follow instructions with human feedback", "https://arxiv.org/abs/2203.02155"],
  dpo: ["Rafailov and others (2023): Direct Preference Optimization", "https://arxiv.org/abs/2305.18290"],
  tulu: ["Lambert and others (2024): Tulu 3 (training with checkable rewards)", "https://arxiv.org/abs/2411.15124"],
  r1: ["Guo and others (2025): DeepSeek-R1", "https://arxiv.org/abs/2501.12948"],
  thinking: ["Snell and others (2024): Scaling LLM Test-Time Compute", "https://arxiv.org/abs/2408.03314"],
  madeup: ["Kalai and others (2025): Why Language Models Hallucinate", "https://arxiv.org/abs/2509.04664"],
  middle: ["Liu and others (2023): Lost in the Middle", "https://arxiv.org/abs/2307.03172"],
  rag: ["Lewis and others (2020): Retrieval-Augmented Generation", "https://arxiv.org/abs/2005.11401"],
  agents: ["Anthropic (2024): Building effective agents", "https://www.anthropic.com/research/building-effective-agents"],
  injection: ["OWASP: Prompt injection", "https://genai.owasp.org/llmrisk/llm01-prompt-injection/"]
});
LESSONS.push(
{
  n: 17, stage: 5, title: "Where neural networks fit", minutes: 18, exercise: "classifiers",
  summary: "AI is the widest word and neural networks are one part of it. For many jobs a simpler method does as well, and it is good to know a few.",
  goals: ["Put AI, machine learning, deep learning and language models in order", "Explain how nearest neighbors makes a decision", "Say when a neural network is not the best first choice"],
  sections: [
    { kind: "start", h: "Call it all AI", html: `
<p>A chess program, a spam filter and a chatbot are all called AI. In everyday talk that is fine. All three do something that seems to take intelligence.</p>` },
    { kind: "wall", h: "One word hides big differences", html: `
<p>A classic chess program searches through moves and judges them by rules that people wrote. It may have learned nothing at all. A spam filter learned from examples, but perhaps without a single neuron. A chatbot is a huge neural network. They fail in different ways and need different care, so one word for all three does not help you much.</p>` },
    { kind: "fix", h: "A map of the words", html: `
<p>Go from the widest word to the narrowest. Down to the large language model, each row is a part of the one above it.</p>
<table><thead><tr><th>Word</th><th>What it means</th><th>Example</th></tr></thead><tbody>
<tr><td>Artificial intelligence</td><td>Any system that does tasks which seem to need intelligence. It does not have to learn</td><td>A chess program with written rules</td></tr>
<tr><td>Machine learning</td><td>The rule is found from examples (<a href="#/lesson/1">lesson 1</a>)</td><td>A spam filter that counts words</td></tr>
<tr><td>Deep learning</td><td>Machine learning with neural networks of many layers (<a href="#/lesson/3">lesson 3</a>)</td><td>The network that reads digits, grown much larger</td></tr>
<tr><td>Foundation model</td><td>One large model, trained on broad data, that can be adapted to many tasks</td><td>A model trained on both pictures and text</td></tr>
<tr><td>Large language model</td><td>A foundation model for text</td><td>The model inside a chatbot</td></tr>
<tr><td>AI agent</td><td>Not a smaller part, but something built around a language model: a loop with tools and a goal</td><td>An assistant that fixes a bug and runs the tests</td></tr></tbody></table>
<p>Inside deep learning, the wiring depends on the data. Convolutions suit pictures (<a href="#/lesson/6">lesson 6</a>). Recurrent networks carry a memory through a sequence (<a href="#/lesson/13">lesson 13</a>). Transformers use attention (<a href="#/lesson/10">lesson 10</a>), and nearly all of today's language models are built on them.</p>` },
    { kind: "wall", h: "A network is not always the best tool", html: `
<p>Suppose you want to sort support tickets into ten groups, and you have 300 old ones. A large network may simply memorize them. It also can't easily tell you why it chose a group. For a job like that, older and simpler methods are often a better place to start.</p>` },
    { kind: "fix", h: "Other ways to classify", html: `
<table><thead><tr><th>Method</th><th>How it decides</th><th>Good at</th><th>Weak at</th></tr></thead><tbody>
<tr><td>K-nearest neighbors</td><td>Finds the most similar known examples and takes the group that most of them have</td><td>No training. It can show the examples behind its answer, and a new one counts at once</td><td>Gets slower with every example, and depends on how you measure "similar"</td></tr>
<tr><td>Naive Bayes</td><td>Lets every clue, such as a word, vote for each group, as if the clues had nothing to do with each other</td><td>Fast, and useful for text with few examples</td><td>Clues often do belong together, so it can sound too sure</td></tr>
<tr><td>Logistic regression</td><td>Weighs the inputs and adds them up. It is the single neuron from lesson 1, trained with cross-entropy</td><td>Quick, and you can read the weights</td><td>Draws one straight border</td></tr>
<tr><td>Decision tree</td><td>Asks a chain of yes or no questions</td><td>You can follow every step. Many trees together are strong on tables of numbers</td><td>One deep tree memorizes easily</td></tr></tbody></table>
<p>In nearest neighbors, <i>k</i> is the number of neighbors you ask. With k = 1, a single wrong label is enough for a wrong answer. With a very large k, far-off examples get a vote too, and small groups are drowned out. An odd number avoids ties between two groups.</p>` },
    { kind: "exercise" },
    { kind: "more", h: "What to try first", html: `
<ol><li>If you can write the rule, write the rule.</li>
<li>If you have a table or a few hundred labeled texts, try one of the simple methods.</li>
<li>If you have pictures, sound or a lot of text, or if the simple methods are not good enough, try a neural network.</li></ol>
<p>Test them all on the same hidden examples, and let the scores decide. A study from 2022 compared networks with groups of decision trees on tables of about 10,000 rows. The trees were still ahead, and they took far less computing.</p>` },
    { kind: "more", h: "Learning without labels", html: `
<p>All four methods above need labels. Clustering does not. It puts similar things together and leaves it to you to say what the groups mean. A well-known method for it is called k-means. The name sounds like k-nearest neighbors, but that k is the number of groups, not of neighbors.</p>` }
  ],
  talk: null,
  discuss: [
    ["Your old tickets were labeled in a hurry, and one in ten is wrong. Which of the four methods suffers most?", "Nearest neighbors with k = 1, because it copies the label of a single example. A higher k helps, since the wrong labels are outvoted. A deep decision tree suffers too, because it builds a special branch for the odd cases. Cleaning up the labels helps every method."],
    ["A simple method gets 88% right and a network gets 90%. Which one would you use?", "It depends on what the 2% are worth. The simple one may be cheaper to run, easier to explain and quicker to repair. First check that the gap is real: use the same test set and several random starts. Then ask which mistakes each one makes, because some mistakes cost more than others."]
  ],
  sources: [SRC.foundation, SRC.knn, SRC.bayes, SRC.trees, SRC.tabular]
},
{
  n: 18, stage: 5, title: "Turning text into numbers", minutes: 16, exercise: "tokens",
  summary: "A network can only calculate. So text is cut into pieces called tokens, and every token gets a list of numbers that is learned.",
  goals: ["Explain what a token is and why it is often less than a word", "Say what an embedding holds", "Explain why word order has to be added"],
  sections: [
    { kind: "start", h: "Give every word a number", html: `
<p>Make a list of all words and number them. "Cat" is 1, "dog" is 2, "train" is 3. The Next word network in the Lab does nearly that. It has one input for each word it knows, and switches on the one that is there.</p>` },
    { kind: "wall", h: "New words, and numbers without meaning", html: `
<p>The list is never complete. There are names, typing errors, other languages and words that were invented last week. A word that is not on the list can't be read at all.</p>
<p>The numbers also say nothing. "Dog" is not twice "cat", and nothing tells the network that cats and dogs have more in common than cats and trains.</p>` },
    { kind: "fix", h: "Cut the text into tokens", html: `
<p>Letters never run out, but one letter says very little. So use pieces in between. Start with single characters. Find the pair of neighbors that appears most often in a large text, and join it into one new piece. Repeat this thousands of times. Common words become one piece, and rare words are put together from several. This method is called byte pair encoding.</p>
<p>The pieces are tokens. GPT-2 knows 50,257 of them, and Llama 3 knows about 128,000. In English, a token is about four characters long on average, or three quarters of a word.</p>` },
    { kind: "exercise" },
    { kind: "fix", h: "Give every token a place", html: `
<p>Now each token gets its own list of numbers, called an embedding. At first the numbers are random. Training changes them like any other weight. Tokens that are used in similar ways end up with similar lists, so you can think of them as places on a map where related words live near each other. The map has far more than two directions. In GPT-3, each token has 12,288 numbers.</p>
<p>You have already trained a small one. In the Next word Lab, the weights that lead from a word to the 16 hidden neurons are a list of 16 numbers for that word.</p>
<p>One list per token has a limit. "Bank" gets the same numbers beside a river and in a city. The next lesson shows how the words around it sort that out.</p>` },
    { kind: "exercise", use: "alike" },
    { kind: "more", h: "Put the order back", html: `
<p>"Dog bites man" and "man bites dog" use the same three words. Attention compares all tokens at once and by itself takes no notice of their order. So the position has to be added, with a positional encoding. It is the same problem as the empty map squares in <a href="#/lesson/10">lesson 10</a>.</p>
<p>The first transformer added a pattern of sine and cosine waves to each embedding. Llama and many other newer models instead turn the queries and keys by an angle that depends on the position, so that what counts is how far apart two tokens are. That is called rotary position embedding.</p>` }
  ],
  talk: null,
  discuss: [
    ["Why might a chatbot find it hard to count the letters in a word?", "Because it doesn't see letters. A common word arrives as one or a few tokens, and each is just a number with an embedding. How a token is spelled has to be learned from examples, like any other fact."],
    ["An embedding is learned from text that people wrote. What else could it pick up besides meaning?", "Habits and prejudices. If a text mostly uses \"nurse\" with \"she\" and \"engineer\" with \"he\", the numbers can carry that over. Researchers have measured this in real embeddings. The numbers show how words were used, not how the world should be."]
  ],
  sources: [SRC.bpe, SRC.tokens, SRC.embed, SRC.gpt3, SRC.llama3, SRC.rope]
},
{
  n: 19, stage: 5, title: "Inside a language model", minutes: 18, exercise: "mask",
  summary: "Every token looks back at the others, the result is worked over, and the same block is repeated many times. At the end comes a share for every possible next token.",
  goals: ["Explain why a token may only look back", "Name the four parts of a transformer block", "Describe how the next token is picked"],
  sections: [
    { kind: "start", h: "Look at the last few words", html: `
<p>In <a href="#/lesson/16">lesson 16</a>, a network guessed the next word from the last three. That is enough for short, simple sentences.</p>` },
    { kind: "wall", h: "The word that matters can be far away", html: `
<p>"The keys that I left on the table in the hall this morning ..." Does it go on with "is" or with "are"? The answer depends on "keys", with eleven words in between. A longer window with one input for each word and place would need far too many weights, and most of the words in it don't matter.</p>` },
    { kind: "fix", h: "Let every token ask the others", html: `
<p>Use the attention from <a href="#/lesson/10">lesson 10</a>. There the map asked and the pictures answered. Here every token asks, and the tokens of the same text answer. That is self-attention. Each token has a query, a key and a value. After this step, "bank" has taken in something from "river", and its numbers say which kind of bank it is.</p>
<p>There is one rule. The model learns to guess the next token, so a token must not look at the ones after it. That would be like reading the answer first. Their scores are removed before softmax. This is called a causal mask.</p>` },
    { kind: "exercise" },
    { kind: "fix", h: "Work it over, and repeat", html: `
<p>Attention only gathers. A small network then works on each token by itself. Both together are a transformer block, and four parts belong to it:</p>
<table><thead><tr><th>Part</th><th>What it does</th><th>Seen before</th></tr></thead><tbody>
<tr><td>Self-attention</td><td>Lets tokens collect from the tokens before them. Several heads do this side by side</td><td><a href="#/lesson/10">Lesson 10</a></td></tr>
<tr><td>Feed-forward network</td><td>A small network with one hidden layer, the same for every token. It often uses GELU or SwiGLU</td><td><a href="#/lesson/3">Lesson 3</a></td></tr>
<tr><td>Residual connection</td><td>Adds the result to what was there, so each part only makes a correction</td><td><a href="#/lesson/7">Lesson 7</a></td></tr>
<tr><td>Normalization</td><td>LayerNorm or RMSNorm keeps the numbers in range</td><td><a href="#/lesson/4">Lesson 4</a></td></tr></tbody></table>
<p>Then the same kind of block comes again, with its own weights. GPT-3 has 96 of them in a row, and the largest Llama 3 has 126.</p>` },
    { kind: "more", h: "From the last block to the next word", html: `
<p>After the last block, the numbers of the last token are compared with every token the model knows. That gives one score for each. Softmax turns the scores into shares. One token is picked and added to the text, and everything runs again for the one after it.</p>
<p>Always taking the likeliest token tends to give stiff and repetitive text. So the pick is often left to chance, in line with the shares. A setting called temperature changes them first. Low makes the favorite even stronger, and high gives unlikely tokens more of a chance.</p>` },
    { kind: "exercise", use: "temperature" }
  ],
  talk: null,
  discuss: [
    ["A model answers the same question differently each time. Is it broken?", "Not necessarily. If the next token is drawn by chance, two runs can take different paths, and one early word can change everything after it. A low temperature makes answers more alike. It does not make them more true."],
    ["Every token is compared with all tokens before it. What happens when the text gets ten times as long?", "The number of comparisons grows about a hundred times, because there are ten times as many tokens and each has ten times as many to look at. That is one reason why long texts are expensive and why much research goes into cheaper kinds of attention."]
  ],
  sources: [SRC.attention, SRC.gpt3, SRC.llama, SRC.llama3, SRC.zero]
},
{
  n: 20, stage: 5, title: "How a language model is trained", minutes: 20, exercise: "stages",
  summary: "First it learns to continue text, from a huge amount of it. Then it learns to follow instructions, to give answers people prefer, and to solve problems that can be checked.",
  goals: ["Explain why pretraining needs no labels written by people", "Put the training steps in order and say what each one adds", "Say why a model can sound sure and be wrong"],
  sections: [
    { kind: "start", h: "Predict the next token", html: `
<p>Take a text, hide what comes next, and let the model guess. The text itself is the label, so nobody has to write any. The loss is cross-entropy, from <a href="#/lesson/2">lesson 2</a>: the smaller the share it gave to the real next token, the bigger the penalty. This is pretraining.</p>
<p>The task is simple and the amount is not. GPT-3 trained on 300 billion tokens. The largest Llama 3 trained on about 15.6 trillion. To guess well across so many texts, a model has to pick up grammar, facts and ways of arguing. This step takes by far the most computing.</p>` },
    { kind: "lab", h: "Pretraining in miniature", text: "The Next word network does the same job with about 100 sentences. Watch how unsure it is, and what happens when it reads them too often." },
    { kind: "wall", h: "It continues, but it doesn't answer", html: `
<p>Give such a model the line "What is the capital of France?" It may go on with "What is the capital of Spain?" That is a likely way for a quiz sheet to continue. It learned what text looks like, not that you want an answer.</p>` },
    { kind: "fix", h: "Show it good answers", html: `
<p>Next it trains on examples of a request with a good answer to it. The method is the same as before, only the texts are chosen with care. This is supervised fine-tuning, or SFT. It takes far fewer examples than pretraining. For InstructGPT, a forerunner of ChatGPT, there were about 13,000 requests.</p>` },
    { kind: "fix", h: "Let people compare", html: `
<p>It is hard to write the perfect answer, and much easier to say which of two is better. So people compare answers, and the model is trained toward the ones they prefer.</p>
<ul><li><b>RLHF</b> stands for reinforcement learning from human feedback. A second network, the reward model, learns to predict what people prefer. The language model then practices to score high with it.</li>
<li><b>DPO</b> stands for direct preference optimization. It skips the reward model and trains on the pairs directly.</li></ul>
<p>This can matter more than size. In the InstructGPT study, people preferred the answers of a tuned model with 1.3 billion parameters to those of the original GPT-3 with 175 billion.</p>` },
    { kind: "fix", h: "Practice where the answer can be checked", html: `
<p>In mathematics and programming, a computer can check the result. The number is right, or the program passes its tests. So let the model try many times and reward the attempts that work. This is called reinforcement learning with verifiable rewards, or RLVR.</p>
<p>Models trained like this learn to write out long chains of steps before they answer, and often to check themselves on the way. That costs more time and computing with every question. For hard problems it often pays off. For easy ones it is mostly a waste.</p>` },
    { kind: "exercise" },
    { kind: "more", h: "What training does not give you", html: `
<ul><li><b>Truth.</b> The model learned what is likely, not what is true. When it doesn't know, it can still write something that sounds right. That is often called a hallucination. Researchers point to one reason: many tests give no credit for "I don't know", so guessing pays.</li>
<li><b>News.</b> Its knowledge ends when its training data ends.</li>
<li><b>Exactly what you meant.</b> A model gets better at whatever is rewarded. If the reward can be earned with a trick, it may learn the trick.</li></ul>
<p>The order and the details differ from company to company, and many keep part of their recipe to themselves. The steps here are the ones described in published work.</p>` }
  ],
  talk: null,
  discuss: [
    ["People choose which answers are better. Whose preferences does the model learn?", "Those of the people who were asked, and of whoever wrote their instructions. About 40 contractors did this work for InstructGPT, and its authors say plainly that the result does not speak for everyone. Other people, or other instructions, would have given a different model."],
    ["Why is it harder to use checkable rewards for writing a poem than for solving an equation?", "Because no program can say whether a poem is right. You would have to fall back on people or on a reward model, and both can be pleased by a poem that only looks good. That is why this kind of training works best where there is a clear test."]
  ],
  sources: [SRC.gpt3, SRC.llama3, SRC.instruct, SRC.dpo, SRC.tulu, SRC.r1, SRC.thinking, SRC.madeup]
},
{
  n: 21, stage: 5, title: "Around the model: search, tools and agents", minutes: 16, exercise: "rag",
  summary: "While you use a language model, its weights stay the same. What it can do beyond its training comes from what is put in front of it, and from the tools it may use.",
  goals: ["Explain what a context window is", "Describe how a model can answer from your own documents", "Say what makes an agent different from a chatbot, and what can go wrong"],
  sections: [
    { kind: "start", h: "Ask the model alone", html: `
<p>Type a question, and the model continues the text with an answer. Everything it knows comes from its weights, and they were set during training.</p>` },
    { kind: "wall", h: "It knows neither today's news nor your files", html: `
<p>It has not read this morning's news, your notes or your company's handbook. And it learns nothing from talking to you. The weights stay the same, so by itself it starts every conversation from zero.</p>` },
    { kind: "fix", h: "Put it in front of the model", html: `
<p>The model can use whatever is in the text it is continuing. That text is its context window: the instructions, the conversation so far, your question, and any documents that were added. Think of it as a desk. What lies on the desk can be used, and the desk has a fixed size, counted in tokens.</p>
<p>GPT-3 had room for 2,048 tokens. Many later models have room for over 100,000. But more is not always better. In a study from 2023, models used information best when it was at the beginning or the end of a long text, and often missed it in the middle.</p>
<p>When a chatbot seems to remember you from last week, a program around it has usually saved a note and put it on the desk again.</p>` },
    { kind: "fix", h: "Look it up first", html: `
<p>A whole handbook may not fit on the desk, and most of it has nothing to do with your question. So search first:</p>
<ol><li>Cut the documents into passages, and give each one an embedding.</li>
<li>Give the question an embedding too, and find the passages closest to it. That is the nearest neighbors idea from <a href="#/lesson/17">lesson 17</a>.</li>
<li>Put those passages into the context window, together with the question.</li></ol>
<p>This is retrieval-augmented generation, or RAG. The answer can name its source, and new documents count at once, without training. But if the search brings back the wrong passage, the answer will probably be wrong as well.</p>` },
    { kind: "exercise" },
    { kind: "fix", h: "Let it use tools", html: `
<p>A language model is a poor calculator, but it can ask for one. The program around it tells the model which tools there are, such as a calculator, a web search or a calendar. When the model needs one, it writes a request in an agreed form. The program runs the tool and puts the result into the context window. Then the model goes on writing. This is called tool use, or function calling.</p>
<p>The model never runs anything itself. The program decides what is allowed, and that is where the safety rules belong.</p>` },
    { kind: "more", h: "Agents: a loop with a goal", html: `
<p>Now repeat it. Give the model a goal and some tools, and let it choose the next step, look at the result, and choose again, until it is done. That is an agent. A fixed series of steps that people laid out is usually called a workflow.</p>
<p>Agents can take on longer tasks. The price is that small errors add up. If every step works 95% of the time and nothing gets corrected, 20 steps in a row all work only about 36% of the time. So agents need checks on the way, a limit on the number of steps, and a person's approval before anything that can't be undone.</p>
<p>There is a new kind of attack as well. A web page or an e-mail that the agent reads can contain hidden instructions, and the model may follow them. This is called prompt injection, and there is no complete protection against it yet. The best defense is to give an agent only the access it needs.</p>` },
    { kind: "more", h: "The whole way in one look", html: `
<p>You started with one neuron that multiplies, adds and bends. Layers of them can draw any border. Backpropagation and small steps set their weights. Attention lets the parts of a picture or a text find each other. Stack that in blocks, train it to guess the next token, tune it with examples and rewards, and put search and tools around it. You now know the parts of an AI assistant, and none of them is magic.</p>` }
  ],
  talk: null,
  discuss: [
    ["You want a chatbot that answers questions about your company's rules. Would you fine-tune a model or use RAG?", "Usually start with RAG. The rules change, you want to see the source, and adding a document takes no training. Fine-tuning is better for how to answer, such as a certain tone or format. The two can be combined."],
    ["Which steps would you never let an agent take without asking you?", "Good candidates are steps that can't be undone or that reach other people: sending messages, paying, deleting, publishing. A good question for each tool is what the worst single use of it would cost. Reading is usually cheap to allow. Even then, think about where the text it has read could end up."]
  ],
  sources: [SRC.gpt3, SRC.middle, SRC.rag, SRC.agents, SRC.injection]
}
);
