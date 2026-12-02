import { useState } from 'react';
import { BookmarksBar } from './components/BookmarksBar';
import { BookmarksDrawer } from './components/BookmarksDrawer';
import { ClockWidget } from './components/ClockWidget';
import { ContextMenu } from './components/ContextMenu';
import { GroupDock } from './components/GroupDock';
import { GroupModal } from './components/GroupModal';
import { SearchBar } from './components/SearchBar';
import { SettingsDrawer } from './components/SettingsDrawer';
import type { SettingsTab } from './components/SettingsDrawer';
import { ShortcutGrid } from './components/ShortcutGrid';
import { ShortcutModal } from './components/ShortcutModal';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { WallpaperLayer } from './components/WallpaperLayer';
import { useAppState } from './hooks/useAppState';
import { useCustomWallpaper } from './hooks/useCustomWallpaper';
import { openChromeCustomize } from './services/bookmarks';
import type { ShortcutGroup, ShortcutItem, ThemeMode } from './types';

type ShortcutModalState =
  | { mode: 'create' }
  | { mode: 'edit'; item: ShortcutItem }
  | null;

type GroupModalState =
  | { mode: 'create' }
  | { mode: 'edit'; group: ShortcutGroup }
  | null;

interface ContextMenuState {
  item: ShortcutItem;
  x: number;
  y: number;
}

const THEME_CYCLE: ThemeMode[] = ['dark', 'light', 'system'];

export default function App() {
  const {
    customWallpaperUrl,
    customWallpaperMeta,
    isUploading,
    uploadWallpaper,
    removeWallpaper,
  } = useCustomWallpaper();

  const {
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
  } = useAppState(customWallpaperMeta);

  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('appearance');
  const [shortcutModal, setShortcutModal] = useState<ShortcutModalState>(null);
  const [groupModal, setGroupModal] = useState<GroupModalState>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

  const anyOverlayOpen =
    bookmarksOpen || settingsOpen || shortcutModal !== null || groupModal !== null;

  const handleCycleTheme = () => {
    const idx = THEME_CYCLE.indexOf(state.settings.theme);
    const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
    updateSettings({ theme: next });
  };

  const handleCustomizeChrome = async () => {
    const opened = await openChromeCustomize();
    if (!opened) {
      setBookmarksOpen(false);
      setSettingsTab('appearance');
      setSettingsOpen(true);
      pushToast({
        text: '本地预览模式下已打开外观设置；在 Chrome 扩展中将直接打开 Chrome 外观页',
        variant: 'info',
      });
    }
  };

  const handleUploadCustomWallpaper = async (file: File) => {
    const meta = await uploadWallpaper(file);
    updateWallpaper({ type: 'custom', customId: meta.id });
    pushToast({ text: '本地壁纸已保存到 IndexedDB', variant: 'success' });
  };

  const handleRemoveCustomWallpaper = async () => {
    await removeWallpaper();
    updateWallpaper({ type: 'preset', customId: undefined });
    pushToast({ text: '已移除本地壁纸并切换回默认渐变', variant: 'info' });
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden flex flex-col">
      {isLoaded && (
        <>
          <WallpaperLayer
            wallpaper={state.settings.wallpaper}
            customWallpaperUrl={customWallpaperUrl}
            customLqipUrl={customWallpaperMeta?.lqipDataUrl}
            customDominantColor={customWallpaperMeta?.dominantColor}
          />

          <TopBar
            theme={state.settings.theme}
            onCustomizeChrome={() => void handleCustomizeChrome()}
            onCycleTheme={handleCycleTheme}
            onToggleSettings={() => {
              setBookmarksOpen(false);
              setSettingsTab('appearance');
              setSettingsOpen((v) => !v);
            }}
            onToggleBookmarks={() => {
              setSettingsOpen(false);
              setBookmarksOpen((v) => !v);
            }}
          />

          {state.settings.showBookmarksBar && (
            <BookmarksBar
              openInNewTab={state.settings.openLinksInNewTab}
              showBookmarksBar={state.settings.showBookmarksBar}
              onToggleBookmarksBar={() =>
                updateSettings({ showBookmarksBar: !state.settings.showBookmarksBar })
              }
              onOpenDrawer={() => {
                setSettingsOpen(false);
                setBookmarksOpen(true);
              }}
              onNotify={(text, variant = 'info') => pushToast({ text, variant })}
            />
          )}

          <main
            className={`relative z-10 flex-1 flex flex-col items-center justify-center pb-28 px-4 ${
              state.settings.showBookmarksBar ? 'pt-28' : 'pt-20'
            }`}
          >
            <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
              {state.settings.showClock && (
                <ClockWidget
                  use24Hour={state.settings.use24Hour}
                  showSeconds={state.settings.showSeconds}
                  showDate={state.settings.showDate}
                />
              )}

              <SearchBar
                engines={state.searchEngines}
                activeEngine={activeEngine}
                openInNewTab={state.settings.openSearchInNewTab}
                disableGlobalHotkey={anyOverlayOpen}
                onSelectEngine={setActiveEngineId}
                onOpenEngineManager={() => {
                  setBookmarksOpen(false);
                  setSettingsTab('search');
                  setSettingsOpen(true);
                }}
              />

              <ShortcutGrid
                group={activeGroup}
                settings={state.settings}
                onReorder={reorderShortcuts}
                onAddClick={() => setShortcutModal({ mode: 'create' })}
                onItemContextMenu={(item, x, y) => setContextMenu({ item, x, y })}
              />
            </div>
          </main>

          <GroupDock
            groups={state.groups}
            activeGroupId={activeGroup.id}
            disableGlobalHotkeys={anyOverlayOpen}
            onSelectGroup={setActiveGroupId}
            onAddGroup={() => setGroupModal({ mode: 'create' })}
            onEditGroup={(group) => setGroupModal({ mode: 'edit', group })}
            onDeleteGroup={deleteGroup}
          />

          {contextMenu && (
            <ContextMenu
              item={contextMenu.item}
              currentGroupId={activeGroup.id}
              groups={state.groups}
              x={contextMenu.x}
              y={contextMenu.y}
              onClose={() => setContextMenu(null)}
              onOpenNewTab={(item) =>
                window.open(item.url, '_blank', 'noopener,noreferrer')
              }
              onEdit={(item) => setShortcutModal({ mode: 'edit', item })}
              onMoveToGroup={(itemId, targetGroupId) =>
                moveShortcutToGroup(activeGroup.id, targetGroupId, itemId)
              }
              onDelete={(itemId) => deleteShortcut(activeGroup.id, itemId)}
            />
          )}

          {shortcutModal && (
            <ShortcutModal
              mode={shortcutModal.mode}
              initialItem={
                shortcutModal.mode === 'edit' ? shortcutModal.item : undefined
              }
              initialGroupId={activeGroup.id}
              groups={state.groups}
              onClose={() => setShortcutModal(null)}
              onSubmit={(targetGroupId, draft) => {
                if (shortcutModal.mode === 'create') {
                  addShortcut(targetGroupId, draft);
                } else {
                  updateShortcut(
                    activeGroup.id,
                    shortcutModal.item.id,
                    targetGroupId,
                    draft
                  );
                }
              }}
            />
          )}

          {groupModal && (
            <GroupModal
              mode={groupModal.mode}
              initialGroup={
                groupModal.mode === 'edit' ? groupModal.group : undefined
              }
              onClose={() => setGroupModal(null)}
              onSubmit={(name, icon) => {
                if (groupModal.mode === 'create') {
                  addGroup(name, icon);
                } else {
                  renameGroup(groupModal.group.id, name, icon);
                }
              }}
            />
          )}

          <BookmarksDrawer
            open={bookmarksOpen}
            activeGroupName={activeGroup.name}
            activeGroupItems={activeGroup.items}
            openInNewTab={state.settings.openLinksInNewTab}
            showBookmarksBar={state.settings.showBookmarksBar}
            onClose={() => setBookmarksOpen(false)}
            onPinBookmark={pinBookmarkToActiveGroup}
            onToggleBookmarksBar={() =>
              updateSettings({ showBookmarksBar: !state.settings.showBookmarksBar })
            }
            onNotify={(text, variant = 'info') => pushToast({ text, variant })}
          />

          <SettingsDrawer
            open={settingsOpen}
            initialTab={settingsTab}
            state={state}
            customWallpaperUrl={customWallpaperUrl}
            customWallpaperMeta={customWallpaperMeta}
            isUploadingWallpaper={isUploading}
            onClose={() => setSettingsOpen(false)}
            onUpdateSettings={updateSettings}
            onUpdateWallpaper={updateWallpaper}
            onUploadWallpaper={handleUploadCustomWallpaper}
            onRemoveWallpaper={handleRemoveCustomWallpaper}
            onResetLayout={resetLayoutSettings}
            onAddEngine={addSearchEngine}
            onUpdateEngine={updateSearchEngine}
            onDeleteEngine={deleteSearchEngine}
            onSelectEngine={setActiveEngineId}
            onResetEngines={resetSearchEngines}
            onImportState={importState}
            onResetAllData={resetAllData}
            onNotify={(text, variant = 'info') => pushToast({ text, variant })}
          />

          <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        </>
      )}
    </div>
  );
}
