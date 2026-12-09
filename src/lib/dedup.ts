import type { FindingRecord } from "./catalog";

const STOPWORDS = new Set([
  "de", "da", "do", "das", "dos", "em", "na", "no", "nas", "nos",
  "para", "por", "com", "sem", "uma", "um", "os", "as", "o", "a",
  "e", "ou", "que", "se", "ao", "aos", "pela", "pelo", "api",
]);

function tokenize(text: string): Set<string> {
  if (!text) return new Set();
  return new Set(
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s/]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOPWORDS.has(w))
  );
}

function jaccardSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface DuplicateMatch {
  finding: FindingRecord;
  score: number;
  reasons: string[];
}

export function findPotentialDuplicates(
  candidate: Partial<FindingRecord>,
  existingFindings: FindingRecord[],
  excludeId: string | null = null
): DuplicateMatch[] {
  if (!candidate.title || candidate.title.trim().length < 4) {
    return [];
  }

  const candTitleTokens = tokenize(candidate.title);
  const candEndpoint = (candidate.endpoint ?? "").trim().toLowerCase();
  const matches: DuplicateMatch[] = [];

  for (const item of existingFindings) {
    if (excludeId && item.id === excludeId) continue;

    let score = 0;
    const reasons: string[] = [];

    if (candidate.projectId && item.projectId === candidate.projectId) {
      score += 20;
    }

    const titleSim = jaccardSimilarity(candTitleTokens, tokenize(item.title));
    if (titleSim >= 0.35) {
      score += Math.round(titleSim * 50);
      reasons.push(`Título semelhante (${Math.round(titleSim * 100)}%)`);
    }

    if (candidate.cwe && item.cwe && candidate.cwe === item.cwe) {
      score += 25;
      reasons.push(`Mesmo CWE (${candidate.cwe.split(" - ")[0]})`);
    } else if (candidate.owasp && item.owasp && candidate.owasp === item.owasp) {
      score += 15;
      reasons.push("Mesma categoria OWASP");
    }

    const itemEndpoint = (item.endpoint ?? "").trim().toLowerCase();
    if (
      candEndpoint &&
      itemEndpoint &&
      (candEndpoint === itemEndpoint ||
        candEndpoint.includes(itemEndpoint) ||
        itemEndpoint.includes(candEndpoint))
    ) {
      score += 25;
      reasons.push("Mesmo endpoint/alvo");
    }

    if (score >= 45 && reasons.length > 0) {
      matches.push({
        finding: item,
        score: Math.min(score, 99),
        reasons,
      });
    }
  }

  return matches.sort((a, b) => b.score - a.score).slice(0, 3);
}
