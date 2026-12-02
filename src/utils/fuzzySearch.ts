import type { BookmarkNode, FlatBookmark } from '../types';

export function flattenBookmarkTree(nodes: BookmarkNode[]): FlatBookmark[] {
  const result: FlatBookmark[] = [];

  function walk(list: BookmarkNode[], path: string[]): void {
    for (const node of list) {
      if (node.url) {
        result.push({
          id: node.id,
          title: node.title || node.url,
          url: node.url,
          path,
        });
      }
      if (node.children && node.children.length > 0) {
        const shouldIncludeFolder = node.id !== '0' && Boolean(node.title?.trim());
        const nextPath = shouldIncludeFolder ? [...path, node.title.trim()] : path;
        walk(node.children, nextPath);
      }
    }
  }

  walk(nodes, []);
  return result;
}

function subsequenceScore(targetLower: string, tokenLower: string): number {
  let ti = 0;
  let consecutive = 0;
  let score = 0;

  for (let i = 0; i < targetLower.length && ti < tokenLower.length; i++) {
    if (targetLower[i] === tokenLower[ti]) {
      ti++;
      consecutive++;
      score += 1 + consecutive * 0.5;
    } else {
      consecutive = 0;
    }
  }

  return ti === tokenLower.length ? score : -1;
}

function scoreField(fieldLower: string, token: string, weight: number): number {
  if (!fieldLower) return -1;
  const idx = fieldLower.indexOf(token);
  if (idx !== -1) {
    const prefixBonus = idx === 0 ? 18 : idx <= 8 ? 8 : 0;
    return (30 + prefixBonus - Math.min(idx, 20) * 0.4) * weight;
  }
  const sub = subsequenceScore(fieldLower, token);
  if (sub > 0) {
    return sub * weight;
  }
  return -1;
}

export interface ScoredBookmark extends FlatBookmark {
  score: number;
}

export function searchBookmarks(
  flat: FlatBookmark[],
  query: string,
  limit = 200
): ScoredBookmark[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  const tokens = normalized.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const matches: ScoredBookmark[] = [];

  for (const item of flat) {
    const titleLower = item.title.toLowerCase();
    const urlLower = item.url.toLowerCase();
    const pathLower = item.path.join(' / ').toLowerCase();

    let totalScore = 0;
    let matchedAll = true;

    for (const token of tokens) {
      const titleScore = scoreField(titleLower, token, 2.2);
      const urlScore = scoreField(urlLower, token, 1.15);
      const pathScore = scoreField(pathLower, token, 0.7);
      const best = Math.max(titleScore, urlScore, pathScore);
      if (best < 0) {
        matchedAll = false;
        break;
      }
      totalScore += best;
    }

    if (matchedAll) {
      matches.push({ ...item, score: totalScore });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, limit);
}
