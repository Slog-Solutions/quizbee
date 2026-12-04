import { validateQuestionPayload } from '../../shared/questionTypes.ts';
import { baseNormalizeQuestion, defaultToPublic, extractSubmissionResponse, stripOptionSecrets } from './shared.js';

const MAX_EXPR_LENGTH = 300;
const MAX_TOKENS = 120;
const MAX_AST_DEPTH = 25;

// Safe recursive-descent arithmetic/algebraic expression evaluator (no eval/Function)
function normalizeMathSyntax(raw) {
  const src = String(raw || '').trim();
  if (!src || src.length > MAX_EXPR_LENGTH) return '';
  let s = src.replace(/\\left|\\right|\$/g, '');
  // Convert \frac{a}{b} (iteratively for simple nested braces)
  for (let i = 0; i < 4; i++) {
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');
    s = s.replace(/\\sqrt\{([^{}]+)\}/g, 'sqrt($1)');
  }
  s = s
    .replace(/\\cdot|\\times/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\pi/g, 'pi')
    .replace(/\{/g, '(')
    .replace(/\}/g, ')')
    .replace(/\s+/g, '');

  if (s.length > MAX_EXPR_LENGTH) return '';

  // Insert implicit multiplication: 2x -> 2*x, 2( -> 2*(, )( -> )*(, x( -> x*(, )x -> )*x
  s = s
    .replace(/(\d)([a-zA-Z(])/g, '$1*$2')
    .replace(/\)([a-zA-Z0-9(])/g, ')*$1');
  return s.length <= MAX_EXPR_LENGTH ? s : '';
}

function tokenizeMath(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    if (tokens.length >= MAX_TOKENS) return null;
    const ch = expr[i];
    if (/\d|\./.test(ch)) {
      let num = ch;
      i++;
      while (i < expr.length && /[\d.]/.test(expr[i])) {
        num += expr[i++];
      }
      tokens.push({ type: 'num', value: parseFloat(num) });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let word = ch;
      i++;
      while (i < expr.length && /[a-zA-Z]/.test(expr[i])) {
        word += expr[i++];
      }
      // Split single-letter multiplied variables if not a known function/constant
      const lower = word.toLowerCase();
      if (['pi', 'e', 'sqrt', 'abs', 'sin', 'cos', 'tan', 'log', 'ln'].includes(lower)) {
        tokens.push({ type: 'id', value: lower });
      } else {
        for (let k = 0; k < lower.length; k++) {
          if (k > 0) tokens.push({ type: 'op', value: '*' });
          tokens.push({ type: 'id', value: lower[k] });
        }
      }
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    return null; // Unsupported token
  }
  return tokens;
}

function evalExpression(expr, vars) {
  const tokens = tokenizeMath(expr);
  if (!tokens || tokens.length === 0) return NaN;
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpr(depth = 0) {
    if (depth > MAX_AST_DEPTH) return NaN;
    let left = parseTerm(depth + 1);
    while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseTerm(depth + 1);
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(depth = 0) {
    if (depth > MAX_AST_DEPTH) return NaN;
    let left = parsePower(depth + 1);
    while (peek()?.type === 'op' && (peek().value === '*' || peek().value === '/')) {
      const op = consume().value;
      const right = parsePower(depth + 1);
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }

  function parsePower(depth = 0) {
    if (depth > MAX_AST_DEPTH) return NaN;
    const base = parseUnary(depth + 1);
    if (peek()?.type === 'op' && peek().value === '^') {
      consume();
      const exp = parsePower(depth + 1);
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(depth = 0) {
    if (depth > MAX_AST_DEPTH) return NaN;
    if (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const val = parseUnary(depth + 1);
      return op === '-' ? -val : val;
    }
    return parsePrimary(depth + 1);
  }

  function parsePrimary(depth = 0) {
    if (depth > MAX_AST_DEPTH) return NaN;
    const tok = consume();
    if (!tok) return NaN;
    if (tok.type === 'num') return tok.value;
    if (tok.type === 'paren' && tok.value === '(') {
      const inner = parseExpr(depth + 1);
      if (consume()?.value !== ')') return NaN;
      return inner;
    }
    if (tok.type === 'id') {
      if (tok.value === 'pi') return Math.PI;
      if (tok.value === 'e') return Math.E;
      if (peek()?.value === '(') {
        consume();
        const arg = parseExpr(depth + 1);
        if (consume()?.value !== ')') return NaN;
        if (tok.value === 'sqrt') return Math.sqrt(arg);
        if (tok.value === 'abs') return Math.abs(arg);
        if (tok.value === 'sin') return Math.sin(arg);
        if (tok.value === 'cos') return Math.cos(arg);
        if (tok.value === 'tan') return Math.tan(arg);
        if (tok.value === 'ln') return Math.log(arg);
        if (tok.value === 'log') return Math.log10(arg);
        return NaN;
      }
      if (tok.value in vars) return vars[tok.value];
      return NaN;
    }
    return NaN;
  }

  const res = parseExpr(0);
  return pos === tokens.length ? res : NaN;
}

const SAMPLE_ENVS = [
  { x: 1.7, y: -0.9, a: 2.3, b: 1.1, n: 3, t: 0.7 },
  { x: -2.4, y: 1.8, a: -1.4, b: 2.7, n: 5, t: 1.9 },
  { x: 0.5, y: 2.2, a: 0.8, b: -1.6, n: 2, t: -0.4 },
];

export function areMathExpressionsEquivalent(rawA, rawB, tolerance = 0.001) {
  const normA = normalizeMathSyntax(rawA);
  const normB = normalizeMathSyntax(rawB);
  if (!normA || !normB) return false;
  if (normA.toLowerCase() === normB.toLowerCase()) return true;

  // Support equations containing '=' by testing LHS - RHS proportional equivalence or split equality
  if (normA.includes('=') || normB.includes('=')) {
    const partsA = normA.split('=');
    const partsB = normB.split('=');
    if (partsA.length !== 2 || partsB.length !== 2) return false;
    return (
      areMathExpressionsEquivalent(`(${partsA[0]})-(${partsA[1]})`, `(${partsB[0]})-(${partsB[1]})`, tolerance)
    );
  }

  let validSamples = 0;
  for (const env of SAMPLE_ENVS) {
    const valA = evalExpression(normA, env);
    const valB = evalExpression(normB, env);
    if (!Number.isFinite(valA) || !Number.isFinite(valB)) continue;
    validSamples += 1;
    if (Math.abs(valA - valB) > tolerance) return false;
  }
  return validSamples === SAMPLE_ENVS.length;
}

export default {
  type: 'math_response',
  validate: validateQuestionPayload,
  normalizeForStorage(question) {
    const q = baseNormalizeQuestion(question);
    const acceptedExpressions = Array.isArray(q.answerKey?.acceptedExpressions)
      ? q.answerKey.acceptedExpressions.map(String).filter(Boolean)
      : [];
    const tolerance = Number(q.answerKey?.tolerance ?? q.config?.tolerance ?? 0.001);
    return {
      ...q,
      options: q.options.map(stripOptionSecrets),
      config: { ...q.config, tolerance, allowEquivalent: q.config?.allowEquivalent !== false },
      answerKey: { acceptedExpressions, tolerance },
    };
  },
  toPublic: defaultToPublic,
  grade(question, submission) {
    const sub = extractSubmissionResponse(submission);
    const rawInput = String(sub.mathExpression ?? sub.textAnswer ?? '').trim();
    const accepted = question?.answerKey?.acceptedExpressions || [];
    if (!rawInput || accepted.length === 0) {
      return { credit: 0, correct: false, needsManualGrading: false };
    }
    const tol = Number(question?.answerKey?.tolerance ?? question?.config?.tolerance ?? 0.001);
    const allowEquiv = question?.config?.allowEquivalent !== false;
    const correct = accepted.some((expected) =>
      allowEquiv
        ? areMathExpressionsEquivalent(rawInput, expected, tol)
        : normalizeMathSyntax(rawInput).toLowerCase() === normalizeMathSyntax(expected).toLowerCase()
    );
    return { credit: correct ? 1 : 0, correct, needsManualGrading: false };
  },
};
