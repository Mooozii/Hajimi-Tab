import {
  CURRENT_STATE_VERSION,
  DEFAULT_SEARCH_ENGINES,
  DEFAULT_SETTINGS,
  createDefaultState,
} from '../constants/defaults';
import { getWallpaperPreset } from '../constants/wallpapers';
import type {
  AppSettings,
  AppState,
  GroupIconName,
  IconMode,
  SearchEngine,
  ShortcutGroup,
  ShortcutItem,
  ThemeMode,
} from '../types';
import { hasChromeStorage } from '../utils/env';
import {
  generateId,
  hashStringToColor,
  isValidSearchTemplate,
  normalizeUrl,
} from '../utils/url';

export const STATE_STORAGE_KEY = 'aurora_newtab_state_v1';
export const BOOT_STORAGE_KEY = 'aurora_newtab_boot';

const VALID_GROUP_ICONS: ReadonlySet<GroupIconName> = new Set([
  'home',
  'code',
  'compass',
  'sparkles',
  'briefcase',
  'play',
  'book',
  'star',
  'layers',
  'globe',
]);

const VALID_ICON_MODES: ReadonlySet<IconMode> = new Set(['auto', 'letter', 'custom']);
const VALID_THEMES: ReadonlySet<ThemeMode> = new Set(['dark', 'light', 'system']);

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function sanitizeShortcutItem(raw: unknown): ShortcutItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.url !== 'string') return null;

  const normalizedUrl = normalizeUrl(obj.url);
  if (!normalizedUrl) return null;

  const title =
    typeof obj.title === 'string' && obj.title.trim()
      ? obj.title.trim().slice(0, 80)
      : normalizedUrl;

  const iconMode: IconMode =
    typeof obj.iconMode === 'string' && VALID_ICON_MODES.has(obj.iconMode as IconMode)
      ? (obj.iconMode as IconMode)
      : 'auto';

  const bgColor =
    typeof obj.bgColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(obj.bgColor)
      ? obj.bgColor
      : hashStringToColor(normalizedUrl);

  const customIcon =
    typeof obj.customIcon === 'string' && obj.customIcon.startsWith('data:image/')
      ? obj.customIcon
      : undefined;

  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : generateId('sc'),
    title,
    url: normalizedUrl,
    iconMode: iconMode === 'custom' && !customIcon ? 'auto' : iconMode,
    bgColor,
    customIcon,
    createdAt: typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) ? obj.createdAt : Date.now(),
  };
}

function sanitizeGroup(raw: unknown): ShortcutGroup | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim().slice(0, 32) : '未命名';
  const icon: GroupIconName =
    typeof obj.icon === 'string' && VALID_GROUP_ICONS.has(obj.icon as GroupIconName)
      ? (obj.icon as GroupIconName)
      : 'layers';

  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items = rawItems.map(sanitizeShortcutItem).filter((item): item is ShortcutItem => item !== null);

  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : generateId('group'),
    name,
    icon,
    items,
  };
}

function sanitizeEngine(raw: unknown): SearchEngine | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.name !== 'string' || typeof obj.urlTemplate !== 'string') return null;
  if (!isValidSearchTemplate(obj.urlTemplate)) return null;

  const name = obj.name.trim().slice(0, 30);
  if (!name) return null;

  const shortLabel =
    typeof obj.shortLabel === 'string' && obj.shortLabel.trim()
      ? obj.shortLabel.trim().slice(0, 3)
      : name.slice(0, 1).toUpperCase();

  const color =
    typeof obj.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(obj.color)
      ? obj.color
      : hashStringToColor(name);

  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : generateId('eng'),
    name,
    urlTemplate: obj.urlTemplate.trim(),
    shortLabel,
    color,
    isBuiltin: Boolean(obj.isBuiltin),
  };
}

function sanitizeSettings(raw: unknown, allowCustomWallpaper = true): AppSettings {
  const defaults = DEFAULT_SETTINGS;
  if (!raw || typeof raw !== 'object') {
    return { ...defaults, wallpaper: { ...defaults.wallpaper } };
  }

  const obj = raw as Record<string, unknown>;
  const rawWp = obj.wallpaper && typeof obj.wallpaper === 'object' ? (obj.wallpaper as Record<string, unknown>) : {};
  const presetId =
    typeof rawWp.presetId === 'string' && rawWp.presetId.trim()
      ? getWallpaperPreset(rawWp.presetId).id
      : defaults.wallpaper.presetId;

  const type =
    allowCustomWallpaper && rawWp.type === 'custom'
      ? 'custom'
      : 'preset';

  const theme: ThemeMode =
    typeof obj.theme === 'string' && VALID_THEMES.has(obj.theme as ThemeMode)
      ? (obj.theme as ThemeMode)
      : defaults.theme;

  return {
    theme,
    wallpaper: {
      type,
      presetId,
      customId: type === 'custom' && typeof rawWp.customId === 'string' ? rawWp.customId : undefined,
      blur: clampNumber(rawWp.blur, 0, 30, defaults.wallpaper.blur),
      dim: clampNumber(rawWp.dim, 0, 75, defaults.wallpaper.dim),
    },
    showClock: typeof obj.showClock === 'boolean' ? obj.showClock : defaults.showClock,
    use24Hour: typeof obj.use24Hour === 'boolean' ? obj.use24Hour : defaults.use24Hour,
    showSeconds: typeof obj.showSeconds === 'boolean' ? obj.showSeconds : defaults.showSeconds,
    showDate: typeof obj.showDate === 'boolean' ? obj.showDate : defaults.showDate,
    iconSize: clampNumber(obj.iconSize, 48, 96, defaults.iconSize),
    iconRadius: clampNumber(obj.iconRadius, 0, 50, defaults.iconRadius),
    iconGap: clampNumber(obj.iconGap, 12, 48, defaults.iconGap),
    gridColumns: clampNumber(obj.gridColumns, 4, 10, defaults.gridColumns),
    showIconLabels: typeof obj.showIconLabels === 'boolean' ? obj.showIconLabels : defaults.showIconLabels,
    openLinksInNewTab:
      typeof obj.openLinksInNewTab === 'boolean' ? obj.openLinksInNewTab : defaults.openLinksInNewTab,
    openSearchInNewTab:
      typeof obj.openSearchInNewTab === 'boolean' ? obj.openSearchInNewTab : defaults.openSearchInNewTab,
    showBookmarksBar:
      typeof obj.showBookmarksBar === 'boolean' ? obj.showBookmarksBar : defaults.showBookmarksBar,
  };
}

export function normalizeAppState(raw: unknown, options?: { allowCustomWallpaper?: boolean }): AppState {
  const fallback = createDefaultState();
  if (!raw || typeof raw !== 'object') return fallback;

  const obj = raw as Record<string, unknown>;
  const rawGroups = Array.isArray(obj.groups) ? obj.groups : [];
  const groups = rawGroups.map(sanitizeGroup).filter((g): g is ShortcutGroup => g !== null);
  const safeGroups = groups.length > 0 ? groups : fallback.groups;

  const rawEngines = Array.isArray(obj.searchEngines) ? obj.searchEngines : [];
  const engines = rawEngines.map(sanitizeEngine).filter((e): e is SearchEngine => e !== null);
  const safeEngines =
    engines.length > 0 ? engines : DEFAULT_SEARCH_ENGINES.map((engine) => ({ ...engine }));

  const activeGroupId =
    typeof obj.activeGroupId === 'string' && safeGroups.some((g) => g.id === obj.activeGroupId)
      ? obj.activeGroupId
      : safeGroups[0].id;

  const activeEngineId =
    typeof obj.activeEngineId === 'string' && safeEngines.some((e) => e.id === obj.activeEngineId)
      ? obj.activeEngineId
      : safeEngines[0].id;

  return {
    version: CURRENT_STATE_VERSION,
    activeGroupId,
    activeEngineId,
    groups: safeGroups,
    searchEngines: safeEngines,
    settings: sanitizeSettings(obj.settings, options?.allowCustomWallpaper ?? true),
  };
}

export async function loadAppState(): Promise<AppState> {
  try {
    if (hasChromeStorage()) {
      const result = await chrome.storage.local.get(STATE_STORAGE_KEY);
      const raw = result?.[STATE_STORAGE_KEY];
      if (!raw) return createDefaultState();
      return normalizeAppState(raw);
    }

    const rawText = window.localStorage.getItem(STATE_STORAGE_KEY);
    if (!rawText) return createDefaultState();
    return normalizeAppState(JSON.parse(rawText));
  } catch {
    return createDefaultState();
  }
}

export async function saveAppState(state: AppState): Promise<void> {
  try {
    if (hasChromeStorage()) {
      await chrome.storage.local.set({ [STATE_STORAGE_KEY]: state });
      return;
    }
    window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('保存配置失败:', err);
  }
}

export function resolveEffectiveTheme(theme: ThemeMode): 'dark' | 'light' {
  if (theme === 'dark' || theme === 'light') return theme;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'dark';
}

export function syncBootSnapshot(
  state: AppState,
  customMeta?: { dominantColor: string; lqipDataUrl: string } | null
): void {
  try {
    const resolvedTheme = resolveEffectiveTheme(state.settings.theme);
    const wp = state.settings.wallpaper;

    let bgColor: string;
    let bgImage: string | undefined;
    let lqip: string | undefined;

    if (wp.type === 'custom' && customMeta) {
      bgColor = customMeta.dominantColor || '#0b1020';
      if (customMeta.lqipDataUrl?.startsWith('data:image/')) {
        lqip = customMeta.lqipDataUrl;
      }
    } else {
      const preset = getWallpaperPreset(wp.presetId);
      bgColor = preset.baseColor;
      bgImage = preset.cssBackground;
    }

    const payload = {
      theme: resolvedTheme,
      bgColor,
      bgImage,
      lqip,
    };

    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--boot-bg', bgColor);
    if (lqip) {
      rootStyle.setProperty('--boot-bg-image', `url("${lqip.replace(/"/g, '')}")`);
    } else {
      rootStyle.setProperty('--boot-bg-image', bgImage ?? 'none');
    }

    window.localStorage.setItem(BOOT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore localStorage quota or private-mode errors
  }
}

interface ExportEnvelope {
  app: string;
  version: number;
  exportedAt: string;
  data: AppState;
}

export function exportStateToJson(state: AppState): string {
  const envelope: ExportEnvelope = {
    app: 'hajimi-tab',
    version: CURRENT_STATE_VERSION,
    exportedAt: new Date().toISOString(),
    data: state,
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseAndValidateImportJson(
  raw: string
): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'JSON 根节点格式无效' };
    }

    const record = parsed as Record<string, unknown>;
    const candidate =
      (record.app === 'hajimi-tab' || record.app === 'aurora-newtab') &&
      record.data &&
      typeof record.data === 'object'
        ? (record.data as Record<string, unknown>)
        : record;

    if (!Array.isArray(candidate.groups) || candidate.groups.length === 0) {
      return { ok: false, error: '配置中缺少有效的分组与图标数据' };
    }

    // Reset custom wallpaper type on import because IndexedDB blobs are not included in JSON backups
    const state = normalizeAppState(candidate, { allowCustomWallpaper: false });
    return { ok: true, state };
  } catch {
    return { ok: false, error: '文件不是有效的 JSON 格式' };
  }
}
