/**
 * INTENT DETECTION ENGINE
 *
 * Input:  a sentence typed by the operator, e.g. "why are payments failing?"
 * Output: { intent, confidence, matchedKeywords, urgent, ... }
 *
 * This is a rule-based keyword scoring engine. There is no machine learning and
 * no API call - everything happens synchronously in the browser. That is a
 * deliberate choice: the behaviour is completely predictable, it can be
 * explained line by line, and it works offline.
 *
 * HOW SCORING WORKS
 *   1. Normalise the text (lower case, strip punctuation).
 *   2. For each of the five intents, walk its keyword list. Every keyword that
 *      appears in the text adds its weight to that intent's score.
 *   3. The intent with the highest score wins.
 *   4. Confidence combines two ideas: how much evidence we found (strength) and
 *      how far ahead the winner is from the runner-up (margin).
 *   5. If confidence is below the threshold, we do not guess - the UI asks the
 *      operator to choose between the two best candidates.
 *
 * URGENCY IS A SEPARATE AXIS
 * Priority words ("urgent", "asap", "now") do not pick a layout. They raise the
 * density of whichever layout the task words chose, so "urgent: UPI failures"
 * stays an investigation and simply gets tighter. They only decide the layout
 * when the sentence contains no task at all ("asap!!").
 *
 * The same sentence is also read by src/engine/entities.js, which pulls out the
 * scope (method, region, reason, range, merchant) and applies it as filters.
 */

import { extractEntities, normalize } from './entities.js';

/* ------------------------------------------------------------------ */
/* The five intents                                                   */
/* ------------------------------------------------------------------ */

export const INTENTS = {
  OVERVIEW: 'overview',
  INVESTIGATE_FAILURES: 'investigate_failures',
  SALES_REPORT: 'sales_report',
  URGENT_INCIDENT: 'urgent_incident',
  COMPARE_METHODS: 'compare_methods',
};

/** Human-readable information about each intent, used by the UI. */
export const INTENT_META = {
  overview: {
    id: 'overview',
    label: 'Overview',
    headline: 'Operations overview',
    description: 'Balanced view of volume, revenue, reliability and alerts.',
    example: 'Show me the overview',
  },
  investigate_failures: {
    id: 'investigate_failures',
    label: 'Investigate Failures',
    headline: 'Failure investigation',
    description: 'A four-step workspace that walks from symptom to resolution.',
    example: 'Investigate failed transactions',
  },
  sales_report: {
    id: 'sales_report',
    label: 'Sales Report',
    headline: 'Revenue report',
    description: 'Report layout focused on collected revenue and merchants.',
    example: 'Generate a sales report',
  },
  urgent_incident: {
    id: 'urgent_incident',
    label: 'Urgent Incident',
    headline: 'Incident console',
    description: 'High-density console for live triage during an incident.',
    example: 'The payment gateway is down, investigate urgently',
  },
  compare_methods: {
    id: 'compare_methods',
    label: 'Compare Methods',
    headline: 'Payment method comparison',
    description: 'Side-by-side metrics for UPI, card, netbanking and wallet.',
    example: 'Compare UPI and card performance',
  },
};

/**
 * Keyword tables.
 *
 * Each entry is [keyword, weight]:
 *   weight 4-5  the word alone is a strong signal ("revenue", "incident")
 *   weight 3    clearly related ("failed", "compare")
 *   weight 1-2  supporting evidence that only matters alongside others
 *
 * Keywords are stored as STEMS, not full words. "compar" matches compare,
 * compares, comparison and comparing (see wordMatches below). Multi-word
 * entries like "root cause" are matched as phrases.
 */
const INTENT_KEYWORDS = {
  overview: [
    ['overview', 5],
    ['dashboard', 4],
    ['summary', 3],
    ['summarise', 3],
    ['summarize', 3],
    ['everything', 3],
    ['all metrics', 4],
    ['big picture', 4],
    ['back to normal', 5],
    ['reset', 3],
    ['home', 2],
    ['general', 2],
    ['default', 2],
    ['today', 1],
    ['health', 2],
  ],

  investigate_failures: [
    ['investigat', 5],
    ['root cause', 5],
    ['troubleshoot', 5],
    ['diagnos', 4],
    ['fail', 4],
    ['declin', 3],
    ['reject', 3],
    ['unsuccessful', 3],
    ['debug', 3],
    ['why', 2],
    ['error', 2],
    ['timeout', 2],
    ['problem', 2],
    ['issue', 2],
    ['drill', 2],
    ['dig into', 3],
    ['not working', 3],
    ['what happened', 3],
    ['reason', 2],
  ],

  sales_report: [
    ['revenue', 5],
    ['sales', 5],
    ['earn', 4],
    ['income', 4],
    ['turnover', 4],
    ['gmv', 4],
    ['profit', 3],
    ['report', 3],
    ['how much', 3],
    ['money', 2],
    ['collect', 2],
    ['merchant', 2],
    ['growth', 2],
    ['export', 2],
    ['financial', 3],
    ['business', 2],
    ['month', 1],
    ['week', 1],
  ],

  // NOTE: pure priority words ("urgent", "asap", "now") are deliberately NOT
  // here. They live in URGENCY_KEYWORDS below and change the DENSITY of
  // whatever layout is chosen. Only words that say a SYSTEM IS IN TROUBLE
  // ("is down", "outage", "broken") are evidence for the incident console
  // itself - otherwise "urgent: UPI failures" would open the console instead
  // of the investigation the operator actually asked for.
  urgent_incident: [
    ['incident', 5],
    ['outage', 5],
    ['emergency', 5],
    ['war room', 5],
    ['something is wrong', 5],
    ['something wrong', 4],
    ['gateway down', 5],
    ['is down', 5],
    ['are down', 5],
    ['not responding', 4],
    ['not reachable', 4],
    ['is broken', 4],
    ['broken', 4],
    ['sev1', 5],
    ['on call', 3],
    ['firefight', 4],
    ['escalat', 3],
    ['critical', 3],
    ['alert', 3],
    ['down', 3],
    ['help', 2],
    ['breach', 2],
    ['gateway', 1],
  ],

  compare_methods: [
    ['compar', 5],
    ['versus', 5],
    ['side by side', 5],
    ['which is better', 5],
    ['payment method', 5],
    ['vs', 3],
    ['method', 3],
    ['channel', 3],
    ['benchmark', 3],
    // Naming a channel is weak evidence of wanting a COMPARISON - it is much
    // more often just the scope of another request ("failed UPI payments").
    // Entity extraction now turns those words into a filter instead, so they
    // only break ties here.
    ['upi', 1],
    ['netbanking', 1],
    ['wallet', 1],
    ['card', 1],
    ['perform', 2],
    ['better', 2],
    ['best', 2],
    ['rank', 2],
    ['against', 1],
  ],
};

/**
 * Urgency vocabulary.
 *
 * Urgency is detected SEPARATELY from intent, because it is a different
 * question. "Show revenue now" is still a sales request - but the operator is
 * in a hurry, so the layout switches to high density. Urgency words also push
 * the urgent_incident score up, which is how "the gateway is down, investigate
 * urgently" resolves to the incident console rather than the slower
 * investigation workspace.
 */
const URGENCY_KEYWORDS = [
  'urgent',
  'urgently',
  'now',
  'right now',
  'asap',
  'immediately',
  'critical',
  'down',
  'outage',
  'emergency',
  'broken',
  'severe',
  'sev1',
  'p1',
  'escalate',
  'firefight',
  'breach',
];

/** Below this confidence, the UI asks instead of guessing. */
export const CONFIDENCE_THRESHOLD = 55;

/** How much evidence counts as "plenty". Score 6+ gives full strength. */
const FULL_EVIDENCE_SCORE = 6;

/* ------------------------------------------------------------------ */
/* Text helpers                                                       */
/* ------------------------------------------------------------------ */

/**
 * Does this keyword appear in the text?
 *
 * Phrases ("root cause") are a straight substring check on the normalised text.
 * Single keywords are matched against whole words, with a small prefix rule:
 * a stem of 4+ characters also matches longer words that start with it, so
 * "fail" matches failed / failing / failure without a stemming library.
 */
function keywordMatches(keyword, normalizedText, words) {
  if (keyword.includes(' ')) {
    return normalizedText.includes(keyword);
  }

  for (const word of words) {
    if (word === keyword) return true;
    if (keyword.length >= 4 && word.startsWith(keyword)) return true;
  }

  return false;
}

/* ------------------------------------------------------------------ */
/* The main function                                                  */
/* ------------------------------------------------------------------ */

/**
 * Detect the intent behind a sentence.
 *
 * @param {string} rawText what the operator typed
 * @returns {{
 *   query: string, intent: string, confidence: number,
 *   matchedKeywords: string[], urgent: boolean, urgencyKeywords: string[],
 *   needsClarification: boolean, candidates: string[],
 *   scores: Array<{intent: string, score: number, matched: string[]}>,
 *   source: string
 * }}
 */
export function detectIntent(rawText, merchants) {
  const text = normalize(rawText);
  const words = text.length ? text.split(' ') : [];

  /* --- 1. Urgency, scored on its own axis ----------------------------- */
  const urgencyKeywords = [];
  for (const keyword of URGENCY_KEYWORDS) {
    if (keywordMatches(keyword, text, words)) urgencyKeywords.push(keyword);
  }
  const urgent = urgencyKeywords.length > 0;

  /* --- 2. Scope: which slice of the data is this about? --------------- */
  const entities = extractEntities(rawText, merchants);

  /* --- 3. Score every intent ----------------------------------------- */
  const scores = [];
  for (const intent of Object.keys(INTENT_KEYWORDS)) {
    let score = 0;
    const matched = [];

    for (const [keyword, weight] of INTENT_KEYWORDS[intent]) {
      if (keywordMatches(keyword, text, words)) {
        score += weight;
        matched.push(keyword);
      }
    }

    // Naming a failure reason ("card declined", "timeout") is strong evidence
    // that the task is an investigation, whatever other words are present.
    if (intent === INTENTS.INVESTIGATE_FAILURES && entities.filters.reason) {
      score += 3;
      matched.push('reason: ' + entities.filters.reason);
    }

    scores.push({ intent, score, matched });
  }

  scores.sort((a, b) => b.score - a.score);
  const winner = scores[0];
  const runnerUp = scores[1];

  /* --- 4. Nothing matched -------------------------------------------- */
  if (!text || winner.score === 0) {
    // An emergency with no task in it ("asap!!") is the one case where
    // urgency alone decides the layout.
    if (urgent) {
      const strength = Math.min(1, urgencyKeywords.length / 2);
      return {
        query: rawText,
        intent: INTENTS.URGENT_INCIDENT,
        confidence: Math.round(100 * (0.6 * strength + 0.4)),
        matchedKeywords: urgencyKeywords,
        urgent: true,
        urgencyKeywords,
        entities,
        filters: entities.filters,
        needsClarification: false,
        candidates: [INTENTS.URGENT_INCIDENT],
        scores,
        source: 'urgency',
      };
    }

    return {
      query: rawText || '',
      intent: INTENTS.OVERVIEW,
      confidence: 0,
      matchedKeywords: [],
      urgent,
      urgencyKeywords,
      entities,
      filters: entities.filters,
      needsClarification: true,
      // No evidence at all, so we offer every mode rather than inventing two.
      candidates: Object.keys(INTENT_META),
      scores,
      source: 'text',
    };
  }

  /* --- 5. Scope that would contradict the task ------------------------ */
  // A comparison is ABOUT the payment methods, so a method named there is the
  // subject, not a filter. Applying it would collapse a four-column board to
  // one column and hide the comparison the operator asked for.
  if (winner.intent === INTENTS.COMPARE_METHODS && entities.filters.method) {
    delete entities.filters.method;
    entities.matched = entities.matched.filter((item) => item.key !== 'method');
  }

  /* --- 6. Confidence -------------------------------------------------- */
  // strength: did we find enough evidence? 0 to 1.
  const strength = Math.min(1, winner.score / FULL_EVIDENCE_SCORE);
  // margin: how clearly does the winner beat the runner-up? 0 to 1.
  const margin = (winner.score - runnerUp.score) / winner.score;
  const confidence = Math.round(100 * (0.6 * strength + 0.4 * margin));

  const needsClarification = confidence < CONFIDENCE_THRESHOLD;

  return {
    query: rawText,
    intent: winner.intent,
    confidence,
    matchedKeywords: winner.matched,
    urgent,
    urgencyKeywords,
    entities,
    filters: entities.filters,
    needsClarification,
    candidates: [winner.intent, runnerUp.intent],
    scores,
    source: 'text',
  };
}

/**
 * When the operator clicks a chip or answers a clarification question there is
 * nothing to guess, so confidence is 100 by definition.
 */
export function intentFromChoice(intentId) {
  return {
    query: INTENT_META[intentId] ? INTENT_META[intentId].label : intentId,
    intent: intentId,
    confidence: 100,
    matchedKeywords: [],
    urgent: intentId === INTENTS.URGENT_INCIDENT,
    urgencyKeywords: [],
    // A chip carries no scope, so the mode's own default filters apply.
    entities: { filters: {}, matched: [] },
    filters: {},
    needsClarification: false,
    candidates: [intentId],
    scores: [],
    source: 'choice',
  };
}

/** A short sentence explaining the confidence number, for the Why panel. */
export function describeConfidence(result) {
  if (result.source === 'choice') return 'Selected directly, so no guessing was needed.';
  if (result.source === 'urgency') {
    return (
      'No task words were found, but ' +
      result.urgencyKeywords.length +
      ' urgency word(s) were, so the incident console was opened.'
    );
  }
  if (result.confidence === 0) return 'No known keywords were found in the request.';

  const winner = result.scores[0];
  const runnerUp = result.scores[1];
  const parts = [
    'Matched ' + winner.matched.length + ' keyword(s) for a score of ' + winner.score,
  ];

  if (runnerUp && runnerUp.score > 0) {
    parts.push(
      'runner-up ' + INTENT_META[runnerUp.intent].label + ' scored ' + runnerUp.score
    );
  } else {
    parts.push('no other intent matched');
  }

  return parts.join('; ') + '.';
}
