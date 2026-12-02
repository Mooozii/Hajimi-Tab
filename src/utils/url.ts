import { ICON_COLORS } from '../constants/defaults';
import { isChromeExtension } from './env';

const SCHEME_RE = /^[a-zA-Z][a-zA-Z\d+\-.]*:/;

export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const candidate = SCHEME_RE.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function extractHostname(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return url;
  }
}

export function getInitialChar(title: string, url: string): string {
  const cleanTitle = title.trim();
  if (cleanTitle) {
    const match = cleanTitle.match(/[\p{L}\p{N}]/u);
    if (match) {
      return match[0].toUpperCase();
    }
    return Array.from(cleanTitle)[0]?.toUpperCase() ?? 'A';
  }
  const host = extractHostname(url);
  const hostMatch = host.match(/[\p{L}\p{N}]/u);
  return hostMatch ? hostMatch[0].toUpperCase() : 'W';
}

export function hashStringToColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return ICON_COLORS[hash % ICON_COLORS.length];
}

export function buildSearchUrl(template: string, query: string): string | null {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const encoded = encodeURIComponent(trimmed);
  const raw = template.includes('%s')
    ? template.replaceAll('%s', encoded)
    : `${template}${encoded}`;

  return normalizeUrl(raw);
}

export function isValidSearchTemplate(template: string): boolean {
  const trimmed = template.trim();
  if (!trimmed) return false;
  const sample = trimmed.includes('%s') ? trimmed.replaceAll('%s', 'test') : `${trimmed}test`;
  return normalizeUrl(sample) !== null;
}

export function getChromeFaviconUrl(pageUrl: string, size = 64): string | null {
  if (!isChromeExtension()) return null;
  try {
    const normalized = normalizeUrl(pageUrl);
    if (!normalized) return null;
    const base = chrome.runtime.getURL('/_favicon/');
    const url = new URL(base);
    url.searchParams.set('pageUrl', normalized);
    url.searchParams.set('size', String(size));
    return url.toString();
  } catch {
    return null;
  }
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
