import type { AppSettings, AppState, SearchEngine, ShortcutGroup } from '../types';

export const ICON_COLORS: string[] = [
  '#4F46E5', // Indigo
  '#0EA5E9', // Sky
  '#0D9488', // Teal
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#F97316', // Orange
  '#EF4444', // Red
  '#EC4899', // Pink
  '#A855F7', // Purple
  '#6366F1', // Soft Violet
  '#3B82F6', // Blue
  '#64748B', // Slate
];

export const DEFAULT_SEARCH_ENGINES: SearchEngine[] = [
  {
    id: 'google',
    name: 'Google',
    urlTemplate: 'https://www.google.com/search?q=%s',
    shortLabel: 'G',
    color: '#4285F4',
    isBuiltin: true,
  },
  {
    id: 'bing',
    name: 'Bing',
    urlTemplate: 'https://www.bing.com/search?q=%s',
    shortLabel: 'B',
    color: '#008373',
    isBuiltin: true,
  },
  {
    id: 'github',
    name: 'GitHub',
    urlTemplate: 'https://github.com/search?q=%s',
    shortLabel: 'GH',
    color: '#334155',
    isBuiltin: true,
  },
  {
    id: 'bilibili',
    name: 'Bilibili',
    urlTemplate: 'https://search.bilibili.com/all?keyword=%s',
    shortLabel: 'B站',
    color: '#FB7299',
    isBuiltin: true,
  },
  {
    id: 'baidu',
    name: '百度',
    urlTemplate: 'https://www.baidu.com/s?wd=%s',
    shortLabel: '度',
    color: '#2932E1',
    isBuiltin: true,
  },
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    urlTemplate: 'https://duckduckgo.com/?q=%s',
    shortLabel: 'D',
    color: '#DE5833',
    isBuiltin: true,
  },
  {
    id: 'zhihu',
    name: '知乎',
    urlTemplate: 'https://www.zhihu.com/search?type=content&q=%s',
    shortLabel: '知',
    color: '#0066FF',
    isBuiltin: true,
  },
];

const NOW = 1735689600000;

export const DEFAULT_GROUPS: ShortcutGroup[] = [
  {
    id: 'group-home',
    name: '常用',
    icon: 'home',
    items: [
      { id: 'sc-github', title: 'GitHub', url: 'https://github.com', iconMode: 'auto', bgColor: '#334155', createdAt: NOW },
      { id: 'sc-google', title: 'Google', url: 'https://www.google.com', iconMode: 'auto', bgColor: '#3B82F6', createdAt: NOW + 1 },
      { id: 'sc-bilibili', title: 'Bilibili', url: 'https://www.bilibili.com', iconMode: 'auto', bgColor: '#EC4899', createdAt: NOW + 2 },
      { id: 'sc-chatgpt', title: 'ChatGPT', url: 'https://chatgpt.com', iconMode: 'auto', bgColor: '#0D9488', createdAt: NOW + 3 },
      { id: 'sc-notion', title: 'Notion', url: 'https://www.notion.so', iconMode: 'auto', bgColor: '#64748B', createdAt: NOW + 4 },
      { id: 'sc-youtube', title: 'YouTube', url: 'https://www.youtube.com', iconMode: 'auto', bgColor: '#EF4444', createdAt: NOW + 5 },
      { id: 'sc-zhihu', title: '知乎', url: 'https://www.zhihu.com', iconMode: 'auto', bgColor: '#3B82F6', createdAt: NOW + 6 },
      { id: 'sc-douban', title: '豆瓣', url: 'https://www.douban.com', iconMode: 'auto', bgColor: '#10B981', createdAt: NOW + 7 },
    ],
  },
  {
    id: 'group-dev',
    name: '开发',
    icon: 'code',
    items: [
      { id: 'sc-mdn', title: 'MDN Web Docs', url: 'https://developer.mozilla.org', iconMode: 'auto', bgColor: '#4F46E5', createdAt: NOW + 10 },
      { id: 'sc-so', title: 'Stack Overflow', url: 'https://stackoverflow.com', iconMode: 'auto', bgColor: '#F97316', createdAt: NOW + 11 },
      { id: 'sc-npm', title: 'npm', url: 'https://www.npmjs.com', iconMode: 'auto', bgColor: '#EF4444', createdAt: NOW + 12 },
      { id: 'sc-tailwind', title: 'Tailwind CSS', url: 'https://tailwindcss.com', iconMode: 'auto', bgColor: '#0EA5E9', createdAt: NOW + 13 },
      { id: 'sc-vite', title: 'Vite', url: 'https://vite.dev', iconMode: 'auto', bgColor: '#A855F7', createdAt: NOW + 14 },
      { id: 'sc-ts', title: 'TypeScript', url: 'https://www.typescriptlang.org', iconMode: 'auto', bgColor: '#3B82F6', createdAt: NOW + 15 },
    ],
  },
  {
    id: 'group-inspire',
    name: '灵感',
    icon: 'sparkles',
    items: [
      { id: 'sc-figma', title: 'Figma', url: 'https://www.figma.com', iconMode: 'auto', bgColor: '#A855F7', createdAt: NOW + 20 },
      { id: 'sc-excalidraw', title: 'Excalidraw', url: 'https://excalidraw.com', iconMode: 'auto', bgColor: '#6366F1', createdAt: NOW + 21 },
      { id: 'sc-wiki', title: 'Wikipedia', url: 'https://www.wikipedia.org', iconMode: 'auto', bgColor: '#64748B', createdAt: NOW + 22 },
      { id: 'sc-sspai', title: '少数派', url: 'https://sspai.com', iconMode: 'auto', bgColor: '#EF4444', createdAt: NOW + 23 },
    ],
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  wallpaper: {
    type: 'preset',
    presetId: 'aurora-night',
    blur: 0,
    dim: 12,
  },
  showClock: true,
  use24Hour: true,
  showSeconds: false,
  showDate: true,
  iconSize: 64,
  iconRadius: 24,
  iconGap: 24,
  gridColumns: 6,
  showIconLabels: true,
  openLinksInNewTab: false,
  openSearchInNewTab: false,
  showBookmarksBar: false,
};

export const CURRENT_STATE_VERSION = 1;

export function createDefaultState(): AppState {
  return {
    version: CURRENT_STATE_VERSION,
    activeGroupId: DEFAULT_GROUPS[0].id,
    activeEngineId: DEFAULT_SEARCH_ENGINES[0].id,
    groups: DEFAULT_GROUPS.map((group) => ({
      ...group,
      items: group.items.map((item) => ({ ...item })),
    })),
    searchEngines: DEFAULT_SEARCH_ENGINES.map((engine) => ({ ...engine })),
    settings: {
      ...DEFAULT_SETTINGS,
      wallpaper: { ...DEFAULT_SETTINGS.wallpaper },
    },
  };
}
