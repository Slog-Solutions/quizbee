import dns from 'dns/promises';
import net from 'net';
import { nanoid } from 'nanoid';
import { refreshAiEnvFromFiles } from '../config/env.js';
import { normalizeResourceQuestions, validateQuestion } from '../questionTypes/index.js';
import { toPublicResource } from '../serializers/resource.js';

const SUBJECT_BANKS = {
  biology: [
    {
      type: 'multiple_choice',
      prompt: 'What happens to an animal cell when placed in a hypertonic salt solution?',
      options: [
        { text: 'Water rushes into the cell until it bursts', isCorrect: false },
        { text: 'Water moves out of the cell by osmosis, causing it to shrink', isCorrect: true },
        { text: 'Salt ions diffuse freely without membrane transport', isCorrect: false },
        { text: 'No net movement of water molecules occurs', isCorrect: false },
      ],
      explanation: 'In a hypertonic environment, water moves out toward the higher external solute concentration.',
    },
    {
      type: 'multiple_choice',
      prompt: 'Which organelle is primarily responsible for synthesizing ATP via cellular respiration?',
      options: [
        { text: 'Golgi apparatus', isCorrect: false },
        { text: 'Lysosome', isCorrect: false },
        { text: 'Mitochondrion', isCorrect: true },
        { text: 'Smooth endoplasmic reticulum', isCorrect: false },
      ],
      explanation: 'Mitochondria perform the citric acid cycle and oxidative phosphorylation to generate ATP.',
    },
    {
      type: 'true_false',
      prompt: 'During anaphase of mitosis, sister chromatids separate and move toward opposite poles of the cell.',
      options: [
        { text: 'True', isCorrect: true },
        { text: 'False', isCorrect: false },
      ],
      explanation: 'Anaphase begins when cohesin proteins cleave and spindle fibers pull chromatids apart.',
    },
    {
      type: 'multiple_select',
      prompt: 'Which inputs are required for the light-dependent and Calvin cycle reactions of photosynthesis?',
      options: [
        { text: 'Carbon dioxide (CO2)', isCorrect: true },
        { text: 'Water (H2O)', isCorrect: true },
        { text: 'Sunlight energy', isCorrect: true },
        { text: 'Lactic acid', isCorrect: false },
      ],
      explanation: 'Photosynthesis converts CO2 and H2O using light energy into glucose and oxygen.',
    },
    {
      type: 'short_text',
      prompt: 'What macromolecule serves as the primary short-term cellular energy currency?',
      acceptedAnswers: ['ATP', 'adenosine triphosphate'],
      explanation: 'ATP (adenosine triphosphate) stores and transfers energy in high-energy phosphate bonds.',
    },
  ],
  computer_science: [
    {
      type: 'multiple_choice',
      prompt: 'What is the worst-case time complexity of binary search on a sorted array of N elements?',
      options: [
        { text: 'O(1)', isCorrect: false },
        { text: 'O(log N)', isCorrect: true },
        { text: 'O(N)', isCorrect: false },
        { text: 'O(N log N)', isCorrect: false },
      ],
      explanation: 'Binary search halves the search interval on every comparison, yielding O(log N) worst-case time.',
    },
    {
      type: 'multiple_choice',
      prompt: 'Which data structure follows the Last-In, First-Out (LIFO) principle?',
      options: [
        { text: 'Queue', isCorrect: false },
        { text: 'Stack', isCorrect: true },
        { text: 'Hash Table', isCorrect: false },
        { text: 'Binary Search Tree', isCorrect: false },
      ],
      explanation: 'A stack pushes and pops items from the top, removing the most recently inserted element first.',
    },
    {
      type: 'true_false',
      prompt: 'A relational database foreign key enforces referential integrity between rows of two tables.',
      options: [
        { text: 'True', isCorrect: true },
        { text: 'False', isCorrect: false },
      ],
      explanation: 'Foreign keys ensure every child reference points to an existing parent row.',
    },
    {
      type: 'short_text',
      prompt: 'Which FIFO linear data structure is commonly used to implement breadth-first search (BFS)?',
      acceptedAnswers: ['queue', 'a queue'],
      explanation: 'BFS visits nodes level by level using a First-In, First-Out (FIFO) queue.',
    },
  ],
  math: [
    {
      type: 'multiple_choice',
      prompt: 'What is the derivative of f(x) = x^3 + 2x with respect to x?',
      options: [
        { text: '3x^2 + 2', isCorrect: true },
        { text: '3x + 2', isCorrect: false },
        { text: 'x^2 + 2', isCorrect: false },
        { text: '3x^3 + 2x', isCorrect: false },
      ],
      explanation: 'Applying the power rule gives d/dx(x^3) = 3x^2 and d/dx(2x) = 2.',
    },
    {
      type: 'true_false',
      prompt: 'For any right triangle with legs a and b and hypotenuse c, the Pythagorean theorem states a^2 + b^2 = c^2.',
      options: [
        { text: 'True', isCorrect: true },
        { text: 'False', isCorrect: false },
      ],
      explanation: 'In Euclidean geometry, the square of the hypotenuse equals the sum of the squares of both legs.',
    },
    {
      type: 'short_text',
      prompt: 'In the slope-intercept linear equation y = mx + b, which letter represents the y-intercept?',
      acceptedAnswers: ['b'],
      explanation: 'Setting x = 0 gives y = b, identifying the point where the line crosses the y-axis.',
    },
  ],
  history: [
    {
      type: 'multiple_choice',
      prompt: 'Which invention in 15th-century Europe dramatically accelerated the spread of literacy and scientific ideas?',
      options: [
        { text: 'Movable-type printing press', isCorrect: true },
        { text: 'Steam locomotive', isCorrect: false },
        { text: 'Electrical telegraph', isCorrect: false },
        { text: 'Bessemer steel converter', isCorrect: false },
      ],
      explanation: 'Gutenberg’s movable-type press lowered book costs and enabled rapid circulation of scholarship.',
    },
    {
      type: 'true_false',
      prompt: 'Primary historical sources include artifacts, letters, and official records created directly during the era being studied.',
      options: [
        { text: 'True', isCorrect: true },
        { text: 'False', isCorrect: false },
      ],
      explanation: 'Primary sources originate inside the historical period rather than as later commentary.',
    },
  ],
};

const isPrivateIp = (ip) => {
  if (!ip) return true;
  if (ip === '::1' || ip === '0.0.0.0') return true;
  const clean = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    return false;
  }
  const lower = clean.toLowerCase();
  return lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80');
};

const resolveConfiguredKey = (raw) => {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  if (/^(your_|paste_|replace_|changeme|sk-placeholder)/i.test(clean)) return '';
  return clean;
};

/**
 * Reports active AI backend status without leaking API credentials.
 */
export function getAiStatus() {
  refreshAiEnvFromFiles();
  const geminiKey = resolveConfiguredKey(process.env.GEMINI_API_KEY);
  if (geminiKey) {
    const rawModel = resolveConfiguredKey(process.env.GEMINI_MODEL);
    const preferredModel =
      !rawModel || rawModel === 'gemini-2.5-flash' ? 'gemini-3.5-flash-lite' : rawModel;
    return {
      configured: true,
      provider: 'gemini',
      model: preferredModel,
      engineLabel: 'Google Gemini Academic Engine',
    };
  }
  const openaiKey = resolveConfiguredKey(process.env.OPENAI_API_KEY);
  if (openaiKey) {
    return {
      configured: true,
      provider: 'openai',
      model: resolveConfiguredKey(process.env.OPENAI_MODEL) || 'gpt-4o-mini',
      engineLabel: 'OpenAI Academic Engine',
    };
  }
  return {
    configured: false,
    provider: 'builtin',
    model: 'Quizbee-Academic-Synthesizer',
    engineLabel: 'Built-in Academic Synthesizer',
  };
}

/**
 * Safely fetches public webpage text with SSRF guards and strips markup.
 */
export async function fetchSafePublicUrlText(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    return '';
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) return '';

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    isPrivateIp(hostname)
  ) {
    return '';
  }

  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records.length || records.some((r) => isPrivateIp(r.address))) {
      return '';
    }
  } catch {
    return '';
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const resp = await fetch(parsed.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: { Accept: 'text/html,text/plain;q=0.9' },
    });
    if (!resp.ok) return '';
    const html = (await resp.text()).slice(0, 120000);
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 6000);
  } catch {
    return '';
  } finally {
    clearTimeout(timeout);
  }
}

const parseLlmJsonPayload = (rawText) => {
  if (!rawText || typeof rawText !== 'string') return null;
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
};

async function callExternalLlmJson(systemPrompt, userPrompt) {
  const status = getAiStatus();
  if (!status.configured) return null;

  if (status.provider === 'gemini') {
    const candidateModels = Array.from(
      new Set([
        status.model,
        status.model === 'gemini-flash-latest' ? 'gemini-3.5-flash-lite' : 'gemini-flash-latest',
      ])
    );

    for (const modelName of candidateModels) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          modelName
        )}:generateContent`;
        const resp = await fetch(endpoint, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': resolveConfiguredKey(process.env.GEMINI_API_KEY),
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.45,
            },
          }),
        });

        if (!resp.ok) {
          const errSnippet = (await resp.text()).slice(0, 180).replace(/\s+/g, ' ');
          console.warn(`[AI:gemini] model=${modelName} status=${resp.status} ${errSnippet}`);
          if (resp.status === 404 || resp.status === 400 || resp.status === 429 || resp.status >= 500) {
            continue;
          }
          return null;
        }

        const data = await resp.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const answerPart = [...parts].reverse().find((p) => !p?.thought && typeof p?.text === 'string');
        const rawText = answerPart?.text || parts[0]?.text;
        return parseLlmJsonPayload(rawText);
      } catch (err) {
        console.warn(`[AI:gemini] model=${modelName} error:`, err?.message || err);
      } finally {
        clearTimeout(timeout);
      }
    }
    return null;
  }

  if (status.provider === 'openai') {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35000);
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resolveConfiguredKey(process.env.OPENAI_API_KEY)}`,
        },
        body: JSON.stringify({
          model: status.model,
          temperature: 0.45,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!resp.ok) {
        const errSnippet = (await resp.text()).slice(0, 180).replace(/\s+/g, ' ');
        console.warn(`[AI:openai] model=${status.model} status=${resp.status} ${errSnippet}`);
        return null;
      }
      const data = await resp.json();
      const rawText = data?.choices?.[0]?.message?.content;
      return parseLlmJsonPayload(rawText);
    } catch (err) {
      console.warn('[AI:openai] error:', err?.message || err);
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  return null;
}

function toCanonicalQuestion(raw, idx, { difficulty = 'intermediate', includeExplanations = true } = {}) {
  const id = String(raw?.id || `q_ai_${nanoid(6)}_${idx + 1}`);
  const allowed = ['multiple_choice', 'true_false', 'multiple_select', 'short_text', 'fill_blank'];
  const type = allowed.includes(raw?.type) ? raw.type : 'multiple_choice';
  const prompt = String(raw?.prompt || raw?.question || '').trim();
  if (!prompt) return null;

  const basePoints = difficulty === 'advanced' ? 150 : 100;
  const timeLimitSeconds = Number(raw?.timeLimitSeconds || raw?.timeLimit) || (type === 'true_false' ? 20 : 30);
  const explanation = includeExplanations && raw?.explanation ? String(raw.explanation).trim() : undefined;

  if (type === 'short_text') {
    const accepted = Array.isArray(raw?.acceptedAnswers)
      ? raw.acceptedAnswers
      : Array.isArray(raw?.answerKey?.acceptedAnswers)
      ? raw.answerKey.acceptedAnswers
      : raw?.correctText
      ? [String(raw.correctText)]
      : [];
    const cleanAccepted = accepted.map((a) => String(a).trim()).filter(Boolean);
    if (cleanAccepted.length === 0) return null;
    return {
      id,
      type: 'short_text',
      prompt,
      points: Number(raw?.points) || basePoints,
      timeLimitSeconds,
      explanation,
      options: [],
      answerKey: { acceptedAnswers: cleanAccepted, caseSensitive: false },
    };
  }

  if (type === 'fill_blank') {
    const template = prompt.includes('[[blank]]') ? prompt : `${prompt} [[blank]]`;
    const acceptedPerBlank = Array.isArray(raw?.answerKey?.acceptedPerBlank)
      ? raw.answerKey.acceptedPerBlank
      : raw?.acceptedAnswers
      ? [raw.acceptedAnswers]
      : [];
    if (!acceptedPerBlank.length || !acceptedPerBlank[0]?.length) return null;
    return {
      id,
      type: 'fill_blank',
      prompt: template,
      points: Number(raw?.points) || basePoints,
      timeLimitSeconds,
      explanation,
      options: [],
      config: { template, blanksCount: acceptedPerBlank.length, caseSensitive: false },
      answerKey: { acceptedPerBlank },
    };
  }

  const rawOptions = Array.isArray(raw?.options) ? raw.options : [];
  const options = rawOptions
    .map((o, oIdx) => {
      if (typeof o === 'string') {
        return {
          id: `opt_${id}_${oIdx}`,
          text: o.trim(),
          isCorrect: Number(raw?.correctAnswer) === oIdx,
        };
      }
      return {
        id: String(o?.id || `opt_${id}_${oIdx}`),
        text: String(o?.text || '').trim(),
        isCorrect: Boolean(o?.isCorrect),
      };
    })
    .filter((o) => Boolean(o.text));

  if (options.length < 2) return null;
  if (!options.some((o) => o.isCorrect)) {
    options[0].isCorrect = true;
  }

  return {
    id,
    type,
    prompt,
    points: Number(raw?.points) || basePoints,
    timeLimitSeconds,
    explanation,
    options,
  };
}

function extractSentencesAndConcepts(contentText) {
  const clean = String(contentText || '').replace(/\s+/g, ' ').trim();
  if (!clean) return { sentences: [], concepts: [] };

  const sentences = clean
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && s.length <= 260);

  const concepts = [];
  for (const s of sentences) {
    const defMatch = s.match(/^([A-Z][A-Za-z0-9\s-]{2,36})\s+(?:is|are|refers to|means|produces|causes|defines)\s+(.+)$/i);
    if (defMatch) {
      concepts.push({ term: defMatch[1].trim(), definition: defMatch[2].trim().replace(/[.!?]+$/, ''), sentence: s });
    }
  }
  return { sentences, concepts };
}

function pickSubjectBank(topic) {
  const lower = String(topic || '').toLowerCase();
  if (/(bio|cell|osmosis|atp|mitosis|photosynthesis|genetics|dna|anatomy)/.test(lower)) {
    return SUBJECT_BANKS.biology;
  }
  if (/(cs|computer|algorithm|data structure|code|software|database|network|python|javascript)/.test(lower)) {
    return SUBJECT_BANKS.computer_science;
  }
  if (/(math|calculus|algebra|geometry|equation|integral|derivative|statistics)/.test(lower)) {
    return SUBJECT_BANKS.math;
  }
  if (/(history|revolution|civilization|century|constitution|empire|war)/.test(lower)) {
    return SUBJECT_BANKS.history;
  }
  return null;
}

function buildContentGroundedItems(topic, content, requestedTypes, count, difficulty) {
  const { sentences, concepts } = extractSentencesAndConcepts(content);
  const bank = pickSubjectBank(topic);
  const items = [];
  const typesCycle = requestedTypes.length > 0 ? requestedTypes : ['multiple_choice', 'true_false', 'multiple_select', 'short_text'];

  const otherTerms = concepts.map((c) => c.term).concat([
    `Secondary ${topic} factor`,
    'Unrelated background variable',
    'Auxiliary support mechanism',
  ]);

  let cIdx = 0;
  let sIdx = 0;
  let bIdx = 0;

  while (items.length < count) {
    const qType = typesCycle[items.length % typesCycle.length];

    if (concepts[cIdx]) {
      const item = concepts[cIdx++];
      if (qType === 'short_text') {
        items.push({
          type: 'short_text',
          prompt: `Which term from your material is described as: "${item.definition}"?`,
          acceptedAnswers: [item.term],
          explanation: item.sentence,
        });
        continue;
      }
      if (qType === 'fill_blank') {
        items.push({
          type: 'fill_blank',
          prompt: `[[blank]] is characterized by: ${item.definition}.`,
          answerKey: { acceptedPerBlank: [[item.term]] },
          explanation: item.sentence,
        });
        continue;
      }
      if (qType === 'true_false') {
        items.push({
          type: 'true_false',
          prompt: `Based on the study text: ${item.sentence}`,
          options: [
            { text: 'True', isCorrect: true },
            { text: 'False', isCorrect: false },
          ],
          explanation: `Directly supported by the source statement: "${item.sentence}".`,
        });
        continue;
      }
      const distractors = otherTerms.filter((t) => t.toLowerCase() !== item.term.toLowerCase()).slice(0, 3);
      while (distractors.length < 3) {
        distractors.push(`Alternative ${topic} concept #${distractors.length + 1}`);
      }
      items.push({
        type: 'multiple_choice',
        prompt: `According to the source notes, which concept is best described as "${item.definition}"?`,
        options: [
          { text: item.term, isCorrect: true },
          ...distractors.map((d) => ({ text: d, isCorrect: false })),
        ],
        explanation: item.sentence,
      });
      continue;
    }

    if (sentences[sIdx]) {
      const sent = sentences[sIdx++];
      const words = sent.replace(/[^A-Za-z0-9\s-]/g, '').split(/\s+/).filter((w) => w.length >= 5);
      const keyword = words[Math.min(words.length - 1, Math.floor(words.length / 2))] || topic.split(' ')[0] || 'concept';

      if (qType === 'fill_blank' && words.length > 0) {
        const blanked = sent.replace(new RegExp(`\\b${keyword}\\b`, 'i'), '[[blank]]');
        items.push({
          type: 'fill_blank',
          prompt: blanked.includes('[[blank]]') ? blanked : `${sent} (Key term: [[blank]])`,
          answerKey: { acceptedPerBlank: [[keyword]] },
          explanation: `Original source sentence: "${sent}".`,
        });
        continue;
      }
      if (qType === 'true_false') {
        items.push({
          type: 'true_false',
          prompt: `Statement from study material: "${sent}"`,
          options: [
            { text: 'True', isCorrect: true },
            { text: 'False', isCorrect: false },
          ],
          explanation: 'Verified directly from the uploaded/pasted notes.',
        });
        continue;
      }
      items.push({
        type: 'multiple_choice',
        prompt: `Which statement accurately summarizes this point from the ${topic} material?`,
        options: [
          { text: sent.replace(/[.!?]+$/, ''), isCorrect: true },
          { text: `${topic} operates independently of ${keyword} in all scenarios`, isCorrect: false },
          { text: `${keyword} prevents any measurable change within ${topic}`, isCorrect: false },
          { text: `None of the mechanisms in ${topic} depend on observable evidence`, isCorrect: false },
        ],
        explanation: `Grounded in source note: "${sent}".`,
      });
      continue;
    }

    if (bank && bIdx < bank.length) {
      items.push(bank[bIdx++]);
      continue;
    }

    const n = items.length + 1;
    if (qType === 'true_false') {
      items.push({
        type: 'true_false',
        prompt: `Evaluating edge cases and verifying assumptions improves accuracy in ${topic} (${difficulty} level, item ${n}).`,
        options: [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ],
        explanation: `Testing edge cases in ${topic} confirms whether reasoning holds consistently.`,
      });
    } else if (qType === 'multiple_select') {
      items.push({
        type: 'multiple_select',
        prompt: `Which strategies demonstrate mastery when solving applied ${topic} problems? (Select all that apply)`,
        options: [
          { text: 'Connecting core definitions to concrete problem constraints', isCorrect: true },
          { text: 'Checking units, assumptions, and intermediate steps', isCorrect: true },
          { text: 'Guessing final answers without analyzing key variables', isCorrect: false },
          { text: 'Skipping conceptual explanations during review', isCorrect: false },
        ],
        explanation: `Strong problem solving in ${topic} combines conceptual understanding with step-by-step verification.`,
      });
    } else {
      items.push({
        type: 'multiple_choice',
        prompt: `Checkpoint ${n} (${topic}): Which approach best solves an applied ${difficulty} problem in this unit?`,
        options: [
          { text: `Identify core ${topic} variables, apply principles, and verify against constraints`, isCorrect: true },
          { text: `Memorize isolated terms without linking cause and effect in ${topic}`, isCorrect: false },
          { text: `Ignore boundary conditions when interpreting ${topic} results`, isCorrect: false },
          { text: `Skip checking whether the conclusion answers the prompt`, isCorrect: false },
        ],
        explanation: `Connecting core ${topic} principles to problem constraints avoids common misconceptions.`,
      });
    }
  }

  return items;
}

export async function fetchYouTubeMetadataText(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    return '';
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) return '';
  const host = parsed.hostname.toLowerCase();
  const isYt =
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtu.be';
  if (!isYt) return '';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(parsed.toString())}&format=json`;
    const resp = await fetch(oembedUrl, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) return '';
    const data = await resp.json();
    const title = String(data?.title || '').trim();
    const author = String(data?.author_name || '').trim();
    return [title ? `Video Title: ${title}` : '', author ? `Instructor/Channel: ${author}` : '']
      .filter(Boolean)
      .join('. ');
  } catch {
    return '';
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Generates an interactive Quizbee activity (questions, slides, flashcards) using
 * an external LLM when configured or the built-in Academic Content Synthesizer.
 */
export async function generateActivityWithAi({
  topic = 'Cellular Biology & Homeostasis',
  sourceType = 'prompt',
  content = '',
  url = '',
  questionCount = 5,
  difficulty = 'intermediate',
  activityType = 'quiz',
  questionTypes = ['multiple_choice', 'true_false', 'multiple_select', 'short_text'],
  includeExplanations = true,
  gradeLevel = 'High School & College',
} = {}) {
  const safeCount = Math.min(Math.max(Number(questionCount) || 5, 1), 15);
  let resolvedContent = String(content || '').trim();
  let effectiveTopic = String(topic || '').trim();
  if (!resolvedContent && sourceType === 'url' && url) {
    resolvedContent = await fetchSafePublicUrlText(url);
  }
  if (!resolvedContent && sourceType === 'youtube' && url) {
    const ytMeta = await fetchYouTubeMetadataText(url);
    if (ytMeta) {
      resolvedContent = ytMeta;
      if (!effectiveTopic || effectiveTopic === 'Video Lesson Comprehension') {
        effectiveTopic = ytMeta.replace(/^Video Title:\s*/i, '').split('.')[0].trim() || effectiveTopic;
      }
    }
  }
  effectiveTopic = effectiveTopic || 'Academic Study Activity';

  const aiStatus = getAiStatus();
  let llmOutput = null;

  if (aiStatus.configured) {
    const systemPrompt = `You are Quizbee Academic AI Studio for school and college teachers.
Return STRICT JSON matching:
{
  "title": "Concise academic title",
  "description": "1-2 sentence educational overview",
  "learningObjectives": ["objective 1", "objective 2", "objective 3"],
  "slides": [{"title": "string", "content": "markdown bullet points"}],
  "flashcards": [{"front": "term or prompt", "back": "clear definition", "hint": "optional hint"}],
  "questions": [
    {
      "type": "multiple_choice | true_false | multiple_select | short_text | fill_blank",
      "prompt": "clear academic question (use [[blank]] for fill_blank)",
      "options": [{"text": "choice", "isCorrect": true}],
      "acceptedAnswers": ["only for short_text"],
      "answerKey": {"acceptedPerBlank": [["answer for blank 1"]]},
      "explanation": "1 sentence feedback",
      "points": 100,
      "timeLimitSeconds": 30
    }
  ]
}`;
    const userPrompt = `Generate a ${difficulty} ${activityType} for ${gradeLevel} students.
Topic: ${effectiveTopic}
Question count: ${safeCount}
Allowed question types: ${questionTypes.join(', ')}
${activityType === 'lesson' || activityType === 'presentation' ? 'Include 3-5 concise teaching slides.' : ''}
${activityType === 'flashcards' ? `Include ${safeCount} clear flashcards.` : ''}
${resolvedContent ? `Ground questions directly in this source text:\n${resolvedContent.slice(0, 6000)}` : ''}`;

    llmOutput = await callExternalLlmJson(systemPrompt, userPrompt);
  }

  const rawQuestions =
    Array.isArray(llmOutput?.questions) && llmOutput.questions.length > 0
      ? llmOutput.questions
      : buildContentGroundedItems(effectiveTopic, resolvedContent, questionTypes, safeCount, difficulty);

  const canonicalCandidates = rawQuestions
    .map((q, idx) => toCanonicalQuestion(q, idx, { difficulty, includeExplanations }))
    .filter(Boolean);

  const normalized = normalizeResourceQuestions(canonicalCandidates).filter(
    (q) => validateQuestion(q).valid
  );

  // Guarantee requested count isn't empty
  const finalQuestions =
    normalized.length > 0
      ? normalized.slice(0, safeCount)
      : normalizeResourceQuestions(
          buildContentGroundedItems(effectiveTopic, resolvedContent, ['multiple_choice'], safeCount, difficulty).map((q, idx) =>
            toCanonicalQuestion(q, idx, { difficulty, includeExplanations })
          )
        );

  const slides =
    Array.isArray(llmOutput?.slides) && llmOutput.slides.length > 0
      ? llmOutput.slides.map((s, idx) => ({
          id: `slide_ai_${nanoid(5)}_${idx + 1}`,
          title: String(s.title || `Concept ${idx + 1}`),
          content: String(s.content || ''),
        }))
      : activityType === 'lesson' || activityType === 'presentation'
      ? [
          {
            id: `slide_ai_${nanoid(5)}_1`,
            title: `${effectiveTopic}: Core Concepts`,
            content: `### Learning Focus\n- Understand the foundational principles of **${effectiveTopic}**.\n- Connect vocabulary to real examples before checking mastery.`,
          },
          {
            id: `slide_ai_${nanoid(5)}_2`,
            title: `${effectiveTopic}: Problem-Solving Strategy`,
            content: `### Step-by-Step Checklist\n- Identify given constraints and key variables.\n- Eliminate distractors using conceptual evidence.`,
          },
        ]
      : [];

  const { concepts } = extractSentencesAndConcepts(resolvedContent);
  const flashcards =
    Array.isArray(llmOutput?.flashcards) && llmOutput.flashcards.length > 0
      ? llmOutput.flashcards.map((f, idx) => ({
          id: `fc_ai_${nanoid(5)}_${idx + 1}`,
          front: String(f.front || `Term ${idx + 1}`),
          back: String(f.back || ''),
          hint: f.hint ? String(f.hint) : '',
        }))
      : activityType === 'flashcards'
      ? (concepts.length > 0
          ? concepts.slice(0, safeCount).map((c, idx) => ({
              id: `fc_ai_${nanoid(5)}_${idx + 1}`,
              front: c.term,
              back: c.definition,
              hint: effectiveTopic,
            }))
          : finalQuestions.map((q, idx) => ({
              id: `fc_ai_${nanoid(5)}_${idx + 1}`,
              front: q.prompt,
              back:
                q.explanation ||
                q.options?.find((o) => o.isCorrect)?.text ||
                q.answerKey?.acceptedAnswers?.[0] ||
                effectiveTopic,
              hint: `${effectiveTopic} • Card ${idx + 1}`,
            })))
      : [];

  const title = String(
    llmOutput?.title || `${effectiveTopic} ${activityType === 'flashcards' ? 'Flashcards' : 'Study Activity'}`
  ).trim();
  const description = String(
    llmOutput?.description || `AI-generated ${difficulty} ${activityType} covering ${effectiveTopic} for ${gradeLevel}.`
  ).trim();

  return {
    provider: llmOutput ? aiStatus.provider : 'builtin',
    aiModel: llmOutput ? aiStatus.model : 'Quizbee-Academic-Synthesizer',
    title,
    description,
    type: activityType,
    difficulty,
    topic: effectiveTopic,
    estimatedMinutes: Math.max(5, Math.ceil(finalQuestions.length * 1.8)),
    learningObjectives: Array.isArray(llmOutput?.learningObjectives)
      ? llmOutput.learningObjectives
      : [
          `Explain key terms and mechanisms in ${effectiveTopic}`,
          `Apply ${effectiveTopic} concepts to structured practice scenarios`,
          `Identify and correct common misconceptions`,
        ],
    slides,
    flashcards,
    questions: finalQuestions,
    publicQuestions: finalQuestions.map((q) => toPublicResource({ questions: [q] }, { includeAnswerKey: true }).questions[0]),
  };
}

/**
 * Generates a fresh replacement question for an existing prompt.
 */
export async function regenerateSingleQuestionWithAi({
  topic = 'Academic Study',
  content = '',
  existingQuestion = null,
  difficulty = 'intermediate',
  questionType = 'multiple_choice',
} = {}) {
  const result = await generateActivityWithAi({
    topic: existingQuestion?.prompt ? `${topic} (distinct variation avoiding "${existingQuestion.prompt.slice(0, 60)}")` : topic,
    content,
    questionCount: 2,
    difficulty,
    activityType: 'quiz',
    questionTypes: [questionType || existingQuestion?.type || 'multiple_choice'],
    includeExplanations: true,
  });

  const candidate =
    result.questions.find((q) => q.prompt !== existingQuestion?.prompt) || result.questions[0];
  return {
    provider: result.provider,
    aiModel: result.aiModel,
    question: candidate,
  };
}

/**
 * Generates a multi-module course syllabus plus ready-to-save module resources.
 */
export async function generateCourseOutlineWithAi({
  topic = 'Introduction to Biology',
  content = '',
  moduleCount = 3,
  difficulty = 'intermediate',
  gradeLevel = 'High School & College',
} = {}) {
  const safeModules = Math.min(Math.max(Number(moduleCount) || 3, 2), 6);
  const status = getAiStatus();
  let llmCourse = null;

  if (status.configured) {
    llmCourse = await callExternalLlmJson(
      `You are Quizbee Curriculum AI. Return JSON:
{
  "title": "Course title",
  "description": "Course summary",
  "modules": [
    {"title": "Module 1 title", "focus": "specific subtopic", "type": "lesson | quiz | flashcards", "minScoreToUnlock": 70}
  ]
}`,
      `Build a ${safeModules}-module ${difficulty} academic course for ${gradeLevel} on "${topic}". Mix lessons, flashcards, and scored quizzes.`
    );
  }

  const defaultPlans = [
    { suffix: 'Foundations & Vocabulary', type: 'lesson', minScoreToUnlock: 60 },
    { suffix: 'Core Mechanisms & Guided Practice', type: 'quiz', minScoreToUnlock: 70 },
    { suffix: 'Active Recall Flashcards', type: 'flashcards', minScoreToUnlock: 70 },
    { suffix: 'Applied Problem Solving', type: 'quiz', minScoreToUnlock: 75 },
    { suffix: 'Case Analysis & Review', type: 'lesson', minScoreToUnlock: 80 },
    { suffix: 'Final Mastery Assessment', type: 'quiz', minScoreToUnlock: 85 },
  ];

  const moduleSpecs =
    Array.isArray(llmCourse?.modules) && llmCourse.modules.length > 0
      ? llmCourse.modules.slice(0, safeModules)
      : Array.from({ length: safeModules }, (_, idx) => {
          const preset = defaultPlans[idx % defaultPlans.length];
          return {
            title: `Module ${idx + 1}: ${topic} — ${preset.suffix}`,
            focus: `${topic} (${preset.suffix})`,
            type: preset.type,
            minScoreToUnlock: preset.minScoreToUnlock,
          };
        });

  const generatedModules = [];
  for (let i = 0; i < moduleSpecs.length; i++) {
    const spec = moduleSpecs[i];
    const generated = await generateActivityWithAi({
      topic: String(spec.focus || spec.title || topic),
      content,
      questionCount: spec.type === 'lesson' ? 3 : 4,
      difficulty,
      activityType: ['lesson', 'quiz', 'flashcards'].includes(spec.type) ? spec.type : 'quiz',
      includeExplanations: true,
      gradeLevel,
    });
    generatedModules.push({
      moduleTitle: String(spec.title || generated.title),
      resourceType: generated.type,
      minScoreToUnlock: Number(spec.minScoreToUnlock) || (i === 0 ? 60 : 70),
      activity: generated,
    });
  }

  return {
    provider: llmCourse ? status.provider : 'builtin',
    title: String(llmCourse?.title || `${topic} Complete Course`).trim(),
    description: String(
      llmCourse?.description || `Structured ${safeModules}-module academic course covering ${topic} with sequential mastery gates.`
    ).trim(),
    modules: generatedModules,
  };
}

/**
 * Analyzes an assessment Report to surface teaching insights and draft a remedial quiz.
 */
export async function analyzeReportWithAi(report, resource = null) {
  const breakdown = Array.isArray(report?.questionBreakdown) ? report.questionBreakdown : [];
  const learners = Array.isArray(report?.participants) ? report.participants : [];

  const weakQuestions = [...breakdown]
    .filter((q) => (q.correctPercent ?? 100) < 75)
    .sort((a, b) => (a.correctPercent ?? 0) - (b.correctPercent ?? 0));

  const strugglingLearners = learners
    .filter((l) => (l.accuracyPercent ?? 100) < 70)
    .map((l) => ({ name: l.name, accuracyPercent: l.accuracyPercent, score: l.score }));

  const weakestTargets = weakQuestions.length > 0 ? weakQuestions : breakdown.slice(0, 2);
  const remediationTopic = `${report?.resourceTitle || 'Class Assessment'} Targeted Review`;

  const status = getAiStatus();
  let llmInsight = null;
  if (status.configured) {
    llmInsight = await callExternalLlmJson(
      `You are an academic instructional coach. Return JSON:
{
  "summary": "2-sentence class performance insight",
  "strengths": ["strength 1", "strength 2"],
  "focusAreas": ["misconception or gap 1", "gap 2"],
  "recommendedActions": ["next instructional step 1", "step 2"]
}`,
      `Assessment: ${report?.resourceTitle}
Average Score: ${report?.averageScorePercent}% | Completion: ${report?.completionRate}% | Students: ${report?.totalParticipants}
Weak Questions: ${weakestTargets.map((q) => `"${q.prompt}" (${q.correctPercent}% accurate)`).join('; ') || 'None under 75%'}`
    );
  }

  const avg = Number(report?.averageScorePercent ?? 0);
  const summary =
    llmInsight?.summary ||
    (avg >= 80
      ? `The class averaged ${avg}% on "${report?.resourceTitle}", demonstrating strong mastery across core items${
          weakQuestions.length > 0 ? ` with minor review needed on ${weakQuestions.length} item(s).` : '.'
        }`
      : `The class averaged ${avg}% on "${report?.resourceTitle}", indicating re-teaching is needed on ${
          weakQuestions.length || breakdown.length || 1
        } challenging concept(s) affecting ${strugglingLearners.length || 'multiple'} learner(s).`);

  const focusAreas =
    Array.isArray(llmInsight?.focusAreas) && llmInsight.focusAreas.length > 0
      ? llmInsight.focusAreas
      : weakestTargets.length > 0
      ? weakestTargets.map((q) => `Review "${q.prompt}" (${q.correctPercent}% accuracy)`)
      : ['Reinforce foundational vocabulary and worked examples before advancing units'];

  const recommendedActions =
    Array.isArray(llmInsight?.recommendedActions) && llmInsight.recommendedActions.length > 0
      ? llmInsight.recommendedActions
      : [
          strugglingLearners.length > 0
            ? `Assign the generated remedial review quiz to ${strugglingLearners.length} student(s) scoring below 70%.`
            : 'Run a quick 5-minute warm-up poll on the lowest-accuracy question at the start of next class.',
          'Walk through step-by-step explanations for distractor choices most often picked.',
        ];

  const sourceSnippets = weakestTargets
    .map((q) => {
      const fullQ = resource?.questions?.find((rq) => rq.id === q.questionId);
      return `${q.prompt} ${fullQ?.explanation || ''}`.trim();
    })
    .filter(Boolean)
    .join('. ');

  const remedialActivity = await generateActivityWithAi({
    topic: remediationTopic,
    content: sourceSnippets,
    questionCount: Math.max(3, Math.min(5, weakestTargets.length + 2)),
    difficulty: 'foundational',
    activityType: 'quiz',
    includeExplanations: true,
  });

  return {
    provider: llmInsight ? status.provider : 'builtin',
    summary,
    averageScorePercent: avg,
    weakQuestions: weakestTargets.map((q) => ({
      questionId: q.questionId,
      prompt: q.prompt,
      correctPercent: q.correctPercent,
    })),
    strugglingLearners,
    focusAreas,
    recommendedActions,
    remedialDraft: {
      title: remedialActivity.title,
      description: `Targeted remediation generated from "${report?.resourceTitle}" analytics.`,
      questions: remedialActivity.questions,
    },
  };
}

/**
 * Generates Institution-wide Admin Executive Insights from live KPIs, class completion, and course averages.
 */
export async function analyzeCampusWithAi({ kpis = {}, classProgress = [], courseProgress = [] } = {}) {
  const status = getAiStatus();
  const lowestClasses = [...classProgress]
    .sort((a, b) => (Number(a.averageScore) || 0) - (Number(b.averageScore) || 0))
    .slice(0, 3);
  const pendingTeachers = Number(kpis.pendingTeachers || 0);
  const completionRate = Number(kpis.assignmentCompletionRate || 0);
  const avgScore = Number(kpis.averageScorePercent || 0);

  let llmOut = null;
  if (status.configured) {
    llmOut = await callExternalLlmJson(
      `You are an Academic Dean AI Advisor for a school/college LMS. Return STRICT JSON:
{
  "summary": "2-sentence executive summary of campus learning health",
  "strengths": ["2 short bullet points"],
  "priorities": ["2-3 concrete administrative or instructional actions"]
}`,
      `Campus KPIs: ${kpis.totalTeachers || 0} teachers (${pendingTeachers} pending approval), ${kpis.totalLearners || 0} learners, ${kpis.totalClasses || 0} classes, ${kpis.publishedQuizzes || 0} published quizzes.
Assignment completion: ${completionRate}%, Average score: ${avgScore}%.
Lowest-scoring classes: ${lowestClasses.map((c) => `${c.name} (${c.averageScore}% avg, ${c.completionRate}% completion)`).join('; ') || 'No score history yet'}.
Courses: ${courseProgress.map((c) => `${c.title} (${c.averageScore}% avg)`).join('; ') || 'None yet'}.`
    );
  }

  const summary =
    String(llmOut?.summary || '').trim() ||
    `Your institution currently serves ${kpis.totalLearners || 0} learner(s) across ${
      kpis.totalClasses || 0
    } active class(es) with a ${completionRate}% assignment completion rate and ${avgScore}% average quiz accuracy.`;

  const strengths =
    Array.isArray(llmOut?.strengths) && llmOut.strengths.length > 0
      ? llmOut.strengths.map(String)
      : [
          `${kpis.publishedQuizzes || 0} published quiz/learning activities and ${kpis.totalCourses || 0} course track(s) active for learners.`,
          avgScore >= 75
            ? `Strong institution-wide assessment accuracy (${avgScore}% average).`
            : `All ${kpis.totalClasses || 0} class sections are structured with live join-code enrollment.`,
        ];

  const priorities =
    Array.isArray(llmOut?.priorities) && llmOut.priorities.length > 0
      ? llmOut.priorities.map(String)
      : [
          ...(pendingTeachers > 0
            ? [`Review and authorize ${pendingTeachers} pending teacher signup(s) so faculty can launch quizzes.`]
            : []),
          ...(lowestClasses.length > 0 && Number(lowestClasses[0]?.averageScore || 0) < 75
            ? [
                `Coordinate targeted review assignments for ${lowestClasses[0].name} (currently ${lowestClasses[0].averageScore}% average).`,
              ]
            : []),
          completionRate < 80
            ? 'Send reminders for pending homework deadlines in Teachers & Progress Analytics.'
            : 'Maintain weekly formative live check-ins to sustain mastery above 80%.',
        ];

  return {
    provider: llmOut ? status.provider : 'builtin',
    summary,
    strengths,
    priorities,
  };
}

/**
 * Generates safe, supportive AI study coaching for learners (mistake explanation, flashcard mnemonic, or revision plan).
 */
export async function generateStudyCoachWithAi({
  mode = 'study_plan',
  topic = 'Academic Study',
  questionPrompt = '',
  explanation = '',
  front = '',
  back = '',
} = {}) {
  const status = getAiStatus();
  const safeTopic = String(topic || 'Academic Study').trim().slice(0, 120);
  let llmOut = null;

  if (status.configured) {
    llmOut = await callExternalLlmJson(
      `You are Quizbee AI Study Coach helping a school/college student learn actively. Return STRICT JSON:
{
  "headline": "Short encouraging heading",
  "guidance": "2-3 concise, student-friendly sentences explaining the concept or memory strategy",
  "steps": ["actionable step 1", "actionable step 2", "actionable step 3"]
}`,
      `Mode: ${mode}
Topic: ${safeTopic}
${questionPrompt ? `Question: ${questionPrompt}` : ''}
${explanation ? `Reference explanation: ${explanation}` : ''}
${front ? `Flashcard front: ${front}` : ''}
${back ? `Flashcard back: ${back}` : ''}`
    );
  }

  if (mode === 'explain_mistake') {
    const headline = String(llmOut?.headline || '').trim() || 'Concept Breakdown & Study Tip';
    const guidance =
      String(llmOut?.guidance || '').trim() ||
      (explanation
        ? `Here is the key idea: ${explanation} Re-read the question constraints and connect cause to outcome before moving on.`
        : `Focus on the core rule behind "${questionPrompt || safeTopic}": break the problem into given facts vs. what the question asks, then test each option against that definition.`);
    const steps =
      Array.isArray(llmOut?.steps) && llmOut.steps.length > 0
        ? llmOut.steps.map(String)
        : [
            'Underline the core keyword or constraint in the prompt.',
            'Summarize the right answer in your own words without looking.',
            'Retry one similar practice question to lock in retention.',
          ];
    return { provider: llmOut ? status.provider : 'builtin', headline, guidance, steps };
  }

  if (mode === 'flashcard_mnemonic') {
    const cleanFront = String(front || safeTopic).trim();
    const cleanBack = String(back || '').trim();
    const headline = String(llmOut?.headline || '').trim() || `Memory Hook for "${cleanFront}"`;
    const guidance =
      String(llmOut?.guidance || '').trim() ||
      `Link "${cleanFront}" directly to its role ("${cleanBack || safeTopic}") by picturing a quick real-world cause-and-effect trigger every time you flip this card.`;
    const steps =
      Array.isArray(llmOut?.steps) && llmOut.steps.length > 0
        ? llmOut.steps.map(String)
        : [
            `Say "${cleanFront} → ${cleanBack.split('.')[0] || 'key mechanism'}" out loud once.`,
            'Write one concrete example from your notes where this concept appears.',
            'Test recall again tomorrow before checking the back of the card.',
          ];
    return { provider: llmOut ? status.provider : 'builtin', headline, guidance, steps };
  }

  const headline = String(llmOut?.headline || '').trim() || `3-Step Study Plan: ${safeTopic}`;
  const guidance =
    String(llmOut?.guidance || '').trim() ||
    `Master ${safeTopic} efficiently using active recall instead of passive re-reading: review key definitions first, self-test with practice items, and fix missed concepts immediately.`;
  const steps =
    Array.isArray(llmOut?.steps) && llmOut.steps.length > 0
      ? llmOut.steps.map(String)
      : [
          `Review core vocabulary and formulas for ${safeTopic} for 10 minutes.`,
          'Complete a self-paced practice quiz or flashcard deck to identify weak spots.',
          'Revisit any missed items and write one sentence explaining why each answer works.',
        ];

  return { provider: llmOut ? status.provider : 'builtin', headline, guidance, steps };
}
