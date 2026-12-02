import { arrayMove } from '@dnd-kit/sortable';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SEARCH_ENGINES,
  DEFAULT_SETTINGS,
  createDefaultState,
} from '../constants/defaults';
import {
  loadAppState,
  resolveEffectiveTheme,
  saveAppState,
  syncBootSnapshot,
} from '../services/storage';
import { clearAllWallpapers } from '../services/wallpaperDb';
import type {
  AppSettings,
  AppState,
  GroupIconName,
  IconMode,
  SearchEngine,
  ShortcutGroup,
  ShortcutItem,
  ToastMessage,
  WallpaperConfig,
} from '../types';
import { generateId, hashStringToColor, normalizeUrl } from '../utils/url';
import type { CustomWallpaperMeta } from './useCustomWallpaper';

export interface ShortcutDraft {
  title: string;
  url: string;
  iconMode: IconMode;
  bgColor?: string;
  customIcon?: string;
}

export function useAppState(customWallpaperMeta: CustomWallpaperMeta | null) {
  const [state, setState] = useState<AppState>(() => createDefaultState());
  const [isLoaded, setIsLoaded] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const skipNextSaveRef = useRef(true);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      const timer = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  useEffect(() => {
    return () => {
      for (const timer of toastTimersRef.current.values()) {
        window.clearTimeout(timer);
      }
      toastTimersRef.current.clear();
    };
  }, []);

  // Load persisted state once on mount
  useEffect(() => {
    let cancelled = false;
    async function init() {
      const loaded = await loadAppState();
      if (cancelled) return;
      skipNextSaveRef.current = true;
      setState(loaded);
      setIsLoaded(true);
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist state changes after initial load
  useEffect(() => {
    if (!isLoaded) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    void saveAppState(state);
  }, [state, isLoaded]);

  // Apply theme class & sync boot snapshot for zero-white-flash startup
  useEffect(() => {
    if (!isLoaded) return;

    const applyThemeAndBoot = () => {
      const resolved = resolveEffectiveTheme(state.settings.theme);
      const root = document.documentElement;
      root.classList.remove('dark', 'light');
      root.classList.add(resolved);
      syncBootSnapshot(state, customWallpaperMeta);
    };

    applyThemeAndBoot();

    if (state.settings.theme !== 'system' || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyThemeAndBoot);
    return () => mq.removeEventListener('change', applyThemeAndBoot);
  }, [isLoaded, state, customWallpaperMeta]);

  const activeGroup: ShortcutGroup = useMemo(() => {
    return state.groups.find((g) => g.id === state.activeGroupId) ?? state.groups[0];
  }, [state.groups, state.activeGroupId]);

  const activeEngine: SearchEngine = useMemo(() => {
    return (
      state.searchEngines.find((e) => e.id === state.activeEngineId) ?? state.searchEngines[0]
    );
  }, [state.searchEngines, state.activeEngineId]);

  const setActiveGroupId = useCallback((groupId: string) => {
    setState((prev) =>
      prev.groups.some((g) => g.id === groupId) ? { ...prev, activeGroupId: groupId } : prev
    );
  }, []);

  const addGroup = useCallback(
    (name: string, icon: GroupIconName) => {
      const trimmed = name.trim().slice(0, 32);
      if (!trimmed) return;
      const newGroup: ShortcutGroup = {
        id: generateId('group'),
        name: trimmed,
        icon,
        items: [],
      };
      setState((prev) => ({
        ...prev,
        groups: [...prev.groups, newGroup],
        activeGroupId: newGroup.id,
      }));
      pushToast({ text: `已新建分组「${trimmed}」`, variant: 'success' });
    },
    [pushToast]
  );

  const renameGroup = useCallback(
    (groupId: string, name: string, icon: GroupIconName) => {
      const trimmed = name.trim().slice(0, 32);
      if (!trimmed) return;
      setState((prev) => ({
        ...prev,
        groups: prev.groups.map((g) =>
          g.id === groupId ? { ...g, name: trimmed, icon } : g
        ),
      }));
      pushToast({ text: `已更新分组「${trimmed}」`, variant: 'success' });
    },
    [pushToast]
  );

  const deleteGroup = useCallback(
    (groupId: string) => {
      setState((prev) => {
        if (prev.groups.length <= 1) {
          return prev;
        }
        const target = prev.groups.find((g) => g.id === groupId);
        const remaining = prev.groups.filter((g) => g.id !== groupId);
        const nextActive =
          prev.activeGroupId === groupId ? remaining[0].id : prev.activeGroupId;
        if (target) {
          pushToast({ text: `已删除分组「${target.name}」`, variant: 'info' });
        }
        return {
          ...prev,
          groups: remaining,
          activeGroupId: nextActive,
        };
      });
    },
    [pushToast]
  );

  const addShortcut = useCallback(
    (groupId: string, draft: ShortcutDraft) => {
      const normalizedUrl = normalizeUrl(draft.url);
      if (!normalizedUrl) return;
      const item: ShortcutItem = {
        id: generateId('sc'),
        title: draft.title.trim() || normalizedUrl,
        url: normalizedUrl,
        iconMode: draft.iconMode,
        bgColor: draft.bgColor || hashStringToColor(normalizedUrl),
        customIcon: draft.iconMode === 'custom' ? draft.customIcon : undefined,
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        groups: prev.groups.map((g) =>
          g.id === groupId ? { ...g, items: [...g.items, item] } : g
        ),
      }));
      pushToast({ text: `已添加「${item.title}」`, variant: 'success' });
    },
    [pushToast]
  );

  const updateShortcut = useCallback(
    (originalGroupId: string, itemId: string, targetGroupId: string, draft: ShortcutDraft) => {
      const normalizedUrl = normalizeUrl(draft.url);
      if (!normalizedUrl) return;
      setState((prev) => {
        const srcGroup = prev.groups.find((g) => g.id === originalGroupId);
        const existing = srcGroup?.items.find((i) => i.id === itemId);
        if (!existing) return prev;

        const updated: ShortcutItem = {
          ...existing,
          title: draft.title.trim() || normalizedUrl,
          url: normalizedUrl,
          iconMode: draft.iconMode,
          bgColor: draft.bgColor || existing.bgColor || hashStringToColor(normalizedUrl),
          customIcon:
            draft.iconMode === 'custom' ? draft.customIcon ?? existing.customIcon : undefined,
        };

        if (originalGroupId === targetGroupId) {
          return {
            ...prev,
            groups: prev.groups.map((g) =>
              g.id === originalGroupId
                ? {
                    ...g,
                    items: g.items.map((it) => (it.id === itemId ? updated : it)),
                  }
                : g
            ),
          };
        }

        return {
          ...prev,
          groups: prev.groups.map((g) => {
            if (g.id === originalGroupId) {
              return { ...g, items: g.items.filter((it) => it.id !== itemId) };
            }
            if (g.id === targetGroupId) {
              return { ...g, items: [...g.items, updated] };
            }
            return g;
          }),
        };
      });
      pushToast({ text: '图标已保存', variant: 'success' });
    },
    [pushToast]
  );

  const deleteShortcut = useCallback(
    (groupId: string, itemId: string) => {
      setState((prev) => {
        const group = prev.groups.find((g) => g.id === groupId);
        if (!group) return prev;
        const index = group.items.findIndex((i) => i.id === itemId);
        if (index === -1) return prev;
        const removedItem = group.items[index];

        pushToast({
          text: `已删除「${removedItem.title}」`,
          variant: 'info',
          undoLabel: '撤销',
          onUndo: () => {
            setState((current) => ({
              ...current,
              groups: current.groups.map((g) => {
                if (g.id !== groupId) return g;
                if (g.items.some((it) => it.id === removedItem.id)) return g;
                const copy = [...g.items];
                copy.splice(Math.min(index, copy.length), 0, removedItem);
                return { ...g, items: copy };
              }),
            }));
          },
        });

        return {
          ...prev,
          groups: prev.groups.map((g) =>
            g.id === groupId
              ? { ...g, items: g.items.filter((i) => i.id !== itemId) }
              : g
          ),
        };
      });
    },
    [pushToast]
  );

  const moveShortcutToGroup = useCallback(
    (fromGroupId: string, toGroupId: string, itemId: string) => {
      if (fromGroupId === toGroupId) return;
      setState((prev) => {
        const fromGroup = prev.groups.find((g) => g.id === fromGroupId);
        const toGroup = prev.groups.find((g) => g.id === toGroupId);
        const target = fromGroup?.items.find((i) => i.id === itemId);
        if (!fromGroup || !toGroup || !target) return prev;

        pushToast({
          text: `已将「${target.title}」移动到「${toGroup.name}」`,
          variant: 'success',
        });

        return {
          ...prev,
          groups: prev.groups.map((g) => {
            if (g.id === fromGroupId) {
              return { ...g, items: g.items.filter((i) => i.id !== itemId) };
            }
            if (g.id === toGroupId) {
              return { ...g, items: [...g.items, target] };
            }
            return g;
          }),
        };
      });
    },
    [pushToast]
  );

  const reorderShortcuts = useCallback(
    (groupId: string, oldIndex: number, newIndex: number) => {
      if (oldIndex === newIndex || oldIndex < 0 || newIndex < 0) return;
      setState((prev) => ({
        ...prev,
        groups: prev.groups.map((g) => {
          if (g.id !== groupId) return g;
          if (oldIndex >= g.items.length || newIndex >= g.items.length) return g;
          return { ...g, items: arrayMove(g.items, oldIndex, newIndex) };
        }),
      }));
    },
    []
  );

  const pinBookmarkToActiveGroup = useCallback(
    (title: string, url: string) => {
      const normalized = normalizeUrl(url);
      if (!normalized) {
        pushToast({ text: '仅支持固定 http / https 书签', variant: 'error' });
        return;
      }

      setState((prev) => {
        const targetGroup =
          prev.groups.find((g) => g.id === prev.activeGroupId) ?? prev.groups[0];
        if (!targetGroup) return prev;

        const alreadyPinned = targetGroup.items.some((item) => item.url === normalized);
        if (alreadyPinned) {
          pushToast({ text: `「${title || normalized}」已在当前分组中`, variant: 'info' });
          return prev;
        }

        const newItem: ShortcutItem = {
          id: generateId('sc'),
          title: title.trim() || normalized,
          url: normalized,
          iconMode: 'auto',
          bgColor: hashStringToColor(normalized),
          createdAt: Date.now(),
        };

        pushToast({
          text: `已固定「${newItem.title}」到「${targetGroup.name}」`,
          variant: 'success',
        });

        return {
          ...prev,
          groups: prev.groups.map((g) =>
            g.id === targetGroup.id ? { ...g, items: [...g.items, newItem] } : g
          ),
        };
      });
    },
    [pushToast]
  );

  const setActiveEngineId = useCallback((engineId: string) => {
    setState((prev) =>
      prev.searchEngines.some((e) => e.id === engineId)
        ? { ...prev, activeEngineId: engineId }
        : prev
    );
  }, []);

  const addSearchEngine = useCallback(
    (engine: Omit<SearchEngine, 'id'>) => {
      const newEngine: SearchEngine = {
        ...engine,
        id: generateId('eng'),
      };
      setState((prev) => ({
        ...prev,
        searchEngines: [...prev.searchEngines, newEngine],
        activeEngineId: newEngine.id,
      }));
      pushToast({ text: `已添加搜索引擎「${newEngine.name}」`, variant: 'success' });
    },
    [pushToast]
  );

  const updateSearchEngine = useCallback(
    (engineId: string, patch: Partial<Omit<SearchEngine, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        searchEngines: prev.searchEngines.map((e) =>
          e.id === engineId ? { ...e, ...patch } : e
        ),
      }));
      pushToast({ text: '搜索引擎已更新', variant: 'success' });
    },
    [pushToast]
  );

  const deleteSearchEngine = useCallback(
    (engineId: string) => {
      setState((prev) => {
        if (prev.searchEngines.length <= 1) return prev;
        const remaining = prev.searchEngines.filter((e) => e.id !== engineId);
        const nextActive =
          prev.activeEngineId === engineId ? remaining[0].id : prev.activeEngineId;
        return {
          ...prev,
          searchEngines: remaining,
          activeEngineId: nextActive,
        };
      });
      pushToast({ text: '已删除搜索引擎', variant: 'info' });
    },
    [pushToast]
  );

  const resetSearchEngines = useCallback(() => {
    setState((prev) => ({
      ...prev,
      searchEngines: DEFAULT_SEARCH_ENGINES.map((e) => ({ ...e })),
      activeEngineId: DEFAULT_SEARCH_ENGINES[0].id,
    }));
    pushToast({ text: '已恢复默认搜索引擎', variant: 'success' });
  }, [pushToast]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const updateWallpaper = useCallback((patch: Partial<WallpaperConfig>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        wallpaper: {
          ...prev.settings.wallpaper,
          ...patch,
        },
      },
    }));
  }, []);

  const resetLayoutSettings = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        showClock: DEFAULT_SETTINGS.showClock,
        use24Hour: DEFAULT_SETTINGS.use24Hour,
        showSeconds: DEFAULT_SETTINGS.showSeconds,
        showDate: DEFAULT_SETTINGS.showDate,
        iconSize: DEFAULT_SETTINGS.iconSize,
        iconRadius: DEFAULT_SETTINGS.iconRadius,
        iconGap: DEFAULT_SETTINGS.iconGap,
        gridColumns: DEFAULT_SETTINGS.gridColumns,
        showIconLabels: DEFAULT_SETTINGS.showIconLabels,
        openLinksInNewTab: DEFAULT_SETTINGS.openLinksInNewTab,
        openSearchInNewTab: DEFAULT_SETTINGS.openSearchInNewTab,
        showBookmarksBar: DEFAULT_SETTINGS.showBookmarksBar,
      },
    }));
    pushToast({ text: '已恢复默认布局参数', variant: 'success' });
  }, [pushToast]);

  const importState = useCallback(
    (nextState: AppState) => {
      setState(nextState);
      pushToast({ text: '配置已导入并生效', variant: 'success' });
    },
    [pushToast]
  );

  const resetAllData = useCallback(async () => {
    await clearAllWallpapers();
    setState(createDefaultState());
    pushToast({ text: '已恢复出厂默认配置', variant: 'info' });
  }, [pushToast]);

  return {
    state,
    isLoaded,
    activeGroup,
    activeEngine,
    toasts,
    pushToast,
    dismissToast,
    setActiveGroupId,
    addGroup,
    renameGroup,
    deleteGroup,
    addShortcut,
    updateShortcut,
    deleteShortcut,
    moveShortcutToGroup,
    reorderShortcuts,
    pinBookmarkToActiveGroup,
    setActiveEngineId,
    addSearchEngine,
    updateSearchEngine,
    deleteSearchEngine,
    resetSearchEngines,
    updateSettings,
    updateWallpaper,
    resetLayoutSettings,
    importState,
    resetAllData,
  };
}
