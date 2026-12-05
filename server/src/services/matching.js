const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
  'with', 'near', 'by', 'from', 'is', 'was', 'it', 'its', 'my', 'i', 'this',
  'that', 'lost', 'found', 'item', 'left', 'around', 'outside', 'inside',
  'very', 'has', 'have', 'had', 'some', 'small', 'large', 'color', 'coloured'
]);

function normalizeToken(token) {
  let t = token.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (t.length > 3 && t.endsWith('ies')) {
    t = t.slice(0, -3) + 'y';
  } else if (t.length > 3 && t.endsWith('es')) {
    t = t.slice(0, -2);
  } else if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss')) {
    t = t.slice(0, -1);
  }
  return t;
}

function tokenize(text, removeStopwords = true) {
  if (!text || typeof text !== 'string') return [];
  const raw = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const tokens = raw.map(normalizeToken).filter((t) => t.length >= 2);
  if (!removeStopwords) return [...new Set(tokens)];
  return [...new Set(tokens.filter((t) => !STOPWORDS.has(t)))];
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        curr[j - 1] + 1,
        prev[j] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function tokenOverlapScore(tokensA, tokensB) {
  if (!tokensA.length || !tokensB.length) return 0;
  let matches = 0;
  for (const a of tokensA) {
    const exactOrFuzzy = tokensB.some((b) => {
      if (a === b) return true;
      if (a.length >= 4 && b.length >= 4 && (a.includes(b) || b.includes(a))) return true;
      if (a.length >= 4 && b.length >= 4 && levenshtein(a, b) <= 1) return true;
      return false;
    });
    if (exactOrFuzzy) matches += 1;
  }
  const unionSize = new Set([...tokensA, ...tokensB]).size;
  const jaccard = unionSize > 0 ? matches / unionSize : 0;
  const containment = matches / Math.min(tokensA.length, tokensB.length);
  return 0.45 * jaccard + 0.55 * containment;
}

function computeNameSimilarity(nameA, nameB) {
  const normA = nameA.toLowerCase().trim();
  const normB = nameB.toLowerCase().trim();
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const tokensA = tokenize(normA, false);
  const tokensB = tokenize(normB, false);
  const overlap = tokenOverlapScore(tokensA, tokensB);

  const maxLen = Math.max(normA.length, normB.length);
  const editSim = maxLen > 0 ? 1 - levenshtein(normA, normB) / maxLen : 0;
  const substrBonus = (normA.includes(normB) || normB.includes(normA)) ? 0.85 : 0;

  return Math.min(1, Math.max(overlap, editSim * 0.9, substrBonus));
}

function computeDateProximityScore(dateA, dateB) {
  if (!dateA || !dateB) return { points: 0, daysDiff: null };
  const tA = Date.parse(`${dateA}T00:00:00Z`);
  const tB = Date.parse(`${dateB}T00:00:00Z`);
  if (Number.isNaN(tA) || Number.isNaN(tB)) return { points: 0, daysDiff: null };

  const daysDiff = Math.round(Math.abs(tA - tB) / (1000 * 60 * 60 * 24));
  if (daysDiff === 0) return { points: 10, daysDiff };
  if (daysDiff <= 2) return { points: 8, daysDiff };
  if (daysDiff <= 5) return { points: 6, daysDiff };
  if (daysDiff <= 10) return { points: 3, daysDiff };
  if (daysDiff <= 21) return { points: 1, daysDiff };
  return { points: 0, daysDiff };
}

/**
 * Score how well candidateItem matches targetItem.
 * Only compares opposite types (lost vs found) that are both active.
 */
function scoreMatch(targetItem, candidateItem) {
  if (!targetItem || !candidateItem) return null;
  if (targetItem.id === candidateItem.id) return null;
  if (targetItem.type === candidateItem.type) return null;
  if (targetItem.status !== 'active' || candidateItem.status !== 'active') return null;

  const reasons = [];

  // 1. Name similarity (0 - 45 points)
  const nameSim = computeNameSimilarity(targetItem.name, candidateItem.name);
  const namePoints = Math.round(nameSim * 45);
  if (nameSim >= 0.4) {
    reasons.push('Similar item name');
  }

  // 2. Category match (0 - 20 points)
  const sameCategory = targetItem.category === candidateItem.category;
  const categoryPoints = sameCategory ? 20 : 0;
  if (sameCategory) {
    reasons.push(`Same category (${targetItem.category})`);
  }

  // 3. Location similarity (0 - 15 points)
  const locTokensA = tokenize(targetItem.location, true);
  const locTokensB = tokenize(candidateItem.location, true);
  const locSim = tokenOverlapScore(locTokensA, locTokensB);
  const locationPoints = Math.round(locSim * 15);
  if (locSim >= 0.35) {
    reasons.push('Similar location');
  }

  // 4. Date proximity (0 - 10 points)
  const { points: datePoints, daysDiff } = computeDateProximityScore(
    targetItem.eventDate,
    candidateItem.eventDate
  );
  if (datePoints >= 6 && daysDiff !== null) {
    reasons.push(daysDiff === 0 ? 'Same day' : `Within ${daysDiff} day${daysDiff === 1 ? '' : 's'}`);
  }

  // 5. Description & cross-field keywords (0 - 10 points)
  const descTokensA = tokenize(`${targetItem.name} ${targetItem.description}`, true);
  const descTokensB = tokenize(`${candidateItem.name} ${candidateItem.description}`, true);
  const keywordSim = tokenOverlapScore(descTokensA, descTokensB);
  const keywordPoints = Math.round(keywordSim * 10);
  if (keywordSim >= 0.25 && !reasons.includes('Similar item name')) {
    reasons.push('Matching keywords');
  } else if (keywordPoints >= 4) {
    reasons.push('Matching description details');
  }

  const totalScore = Math.min(100, namePoints + categoryPoints + locationPoints + datePoints + keywordPoints);

  // Require meaningful signal: either strong name/keyword similarity OR same category + another signal
  const hasMeaningfulSignal =
    nameSim >= 0.35 ||
    (sameCategory && (locationPoints >= 5 || keywordPoints >= 3 || namePoints >= 10));

  if (totalScore < 35 || !hasMeaningfulSignal) {
    return null;
  }

  const confidence = totalScore >= 72 ? 'High' : totalScore >= 52 ? 'Medium' : 'Possible';

  return {
    item: candidateItem,
    score: totalScore,
    confidence,
    reasons
  };
}

function findMatchesForItem(targetItem, allItems, limit = 5) {
  if (!targetItem || targetItem.status !== 'active') return [];
  const scored = [];
  for (const candidate of allItems) {
    const result = scoreMatch(targetItem, candidate);
    if (result) scored.push(result);
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

function computeMatchSummaryMap(activeItems) {
  const summaryMap = new Map();
  for (const item of activeItems) {
    const matches = findMatchesForItem(item, activeItems, 3);
    summaryMap.set(item.id, {
      possibleMatchCount: matches.length,
      topMatchScore: matches.length ? matches[0].score : 0
    });
  }
  return summaryMap;
}

module.exports = {
  scoreMatch,
  findMatchesForItem,
  computeMatchSummaryMap
};
