export type ThemeMode = 'dark' | 'light' | 'system';

export type IconMode = 'auto' | 'letter' | 'custom';

export type GroupIconName =
  | 'home'
  | 'code'
  | 'compass'
  | 'sparkles'
  | 'briefcase'
  | 'play'
  | 'book'
  | 'star'
  | 'layers'
  | 'globe';

export interface ShortcutItem {
  id: string;
  title: string;
  url: string;
  iconMode: IconMode;
  bgColor?: string;
  customIcon?: string;
  createdAt: number;
}

export interface ShortcutGroup {
  id: string;
  name: string;
  icon: GroupIconName;
  items: ShortcutItem[];
}

export interface SearchEngine {
  id: string;
  name: string;
  urlTemplate: string;
  shortLabel: string;
  color: string;
  isBuiltin?: boolean;
}

export interface WallpaperConfig {
  type: 'preset' | 'custom';
  presetId: string;
  customId?: string;
  blur: number;
  dim: number;
}

export interface AppSettings {
  theme: ThemeMode;
  wallpaper: WallpaperConfig;
  showClock: boolean;
  use24Hour: boolean;
  showSeconds: boolean;
  showDate: boolean;
  iconSize: number;
  iconRadius: number;
  iconGap: number;
  gridColumns: number;
  showIconLabels: boolean;
  openLinksInNewTab: boolean;
  openSearchInNewTab: boolean;
  showBookmarksBar: boolean;
}

export interface AppState {
  version: number;
  activeGroupId: string;
  activeEngineId: string;
  groups: ShortcutGroup[];
  searchEngines: SearchEngine[];
  settings: AppSettings;
}

export interface BookmarkNode {
  id: string;
  title: string;
  url?: string;
  parentId?: string;
  index?: number;
  dateAdded?: number;
  children?: BookmarkNode[];
}

export interface BookmarkClipboardState {
  mode: 'cut' | 'copy';
  node: BookmarkNode;
}

export type BookmarkModalRequest =
  | { mode: 'edit-bookmark'; node: BookmarkNode }
  | { mode: 'edit-folder'; node: BookmarkNode }
  | { mode: 'add-bookmark'; parentId: string; index?: number }
  | { mode: 'add-folder'; parentId: string; index?: number };

export interface FlatBookmark {
  id: string;
  title: string;
  url: string;
  path: string[];
}

export interface ToastMessage {
  id: string;
  text: string;
  variant?: 'info' | 'success' | 'error';
  undoLabel?: string;
  onUndo?: () => void;
}
