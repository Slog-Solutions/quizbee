/**
 * Resource & Question Serializer
 * Ensures secret answer keys (`options[].isCorrect`, `matchTarget`, `category`,
 * `short_text` accepted answers, `reorder` canonical order, `answerKey`, `rubric`, `explanation`)
 * are NEVER leaked to learners or public session endpoints unless explicitly authorized.
 */

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicScramble(items, seedStr) {
  if (!Array.isArray(items) || items.length <= 1) return items ? [...items] : [];
  const arr = [...items];
  let seed = hashString(String(seedStr || 'quizbee'));
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const sameAsInput = arr.every((item, idx) => item === items[idx]);
  if (sameAsInput && arr.length >= 2) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export function toPublicQuestion(question, { includeAnswerKey = false } = {}) {
  if (!question) return question;
  const q = typeof question.toObject === 'function' ? question.toObject() : { ...question };
  const rawOptions = (q.options || []).map((opt) =>
    typeof opt.toObject === 'function' ? opt.toObject() : { ...opt }
  );

  if (includeAnswerKey) {
    return { ...q, options: rawOptions };
  }

  const { answerKey, rubric, explanation, ...safeQuestion } = q;
  const stripOptionSecrets = (o) => {
    const { isCorrect, matchTarget, category, ...rest } = o;
    return rest;
  };

  let publicOptions = rawOptions.map(stripOptionSecrets);
  const extras = {};

  if (q.type === 'short_text') {
    // Accepted answers live in options[].text; never ship them to learners
    publicOptions = [];
  } else if (q.type === 'reorder') {
    // Canonical order in rawOptions IS the answer key; permute deterministically
    publicOptions = deterministicScramble(publicOptions, q.id || q.prompt || 'reorder');
  } else if (q.type === 'matching') {
    // Ship unique shuffled match targets separately without per-option correlation
    const targets = [...new Set(rawOptions.map((o) => o.matchTarget).filter(Boolean))];
    extras.matchTargets = deterministicScramble(targets, `match:${q.id || q.prompt}`);
  } else if (q.type === 'categorize') {
    // Ship category bucket names separately without per-option assignment
    const categories = [...new Set(rawOptions.map((o) => o.category).filter(Boolean))].sort();
    extras.categories = categories;
  }

  return {
    ...safeQuestion,
    ...extras,
    options: publicOptions,
  };
}

export function toPublicResource(
  resource,
  { includeAnswerKey = false, revealedQuestionIndex = -1 } = {}
) {
  if (!resource) return resource;
  const r = typeof resource.toObject === 'function' ? resource.toObject() : { ...resource };
  return {
    ...r,
    questions: (r.questions || []).map((q, idx) =>
      toPublicQuestion(q, {
        includeAnswerKey: Boolean(
          includeAnswerKey || (revealedQuestionIndex >= 0 && idx === revealedQuestionIndex)
        ),
      })
    ),
  };
}

export function toPublicParticipant(participant, { includeAnswers = false } = {}) {
  if (!participant) return participant;
  if (includeAnswers) return participant;
  const { answers, email, ...safe } = participant;
  return safe;
}
