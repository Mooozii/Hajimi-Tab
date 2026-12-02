import { ChevronDown, Folder, PanelRightOpen } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import {
  deleteBookmarkNode,
  fetchBookmarkTree,
  pasteBookmarkFromClipboard,
  saveBookmarkFromModal,
  subscribeBookmarksChange,
} from '../services/bookmarks';
import type {
  BookmarkClipboardState,
  BookmarkModalRequest,
  BookmarkNode,
} from '../types';
import { extractHostname, hashStringToColor, normalizeUrl } from '../utils/url';
import { BookmarkContextMenu } from './BookmarkContextMenu';
import { BookmarkNodeModal } from './BookmarkNodeModal';
import { SiteIcon } from './SiteIcon';

interface BookmarksBarProps {
  openInNewTab: boolean;
  showBookmarksBar: boolean;
  onToggleBookmarksBar: () => void;
  onOpenDrawer: () => void;
  onNotify: (text: string, variant?: 'info' | 'success' | 'error') => void;
}

export function BookmarksBar({
  openInNewTab,
  showBookmarksBar,
  onToggleBookmarksBar,
  onOpenDrawer,
  onNotify,
}: BookmarksBarProps) {
  const [tree, setTree] = useState<BookmarkNode[]>([]);
  const [openFolder, setOpenFolder] = useState<{
    node: BookmarkNode;
    left: number;
    top: number;
  } | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    node: BookmarkNode;
    x: number;
    y: number;
  } | null>(null);
  const [clipboard, setClipboard] = useState<BookmarkClipboardState | null>(null);
  const [nodeModal, setNodeModal] = useState<BookmarkModalRequest | null>(null);

  const folderDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const res = await fetchBookmarkTree();
      if (!cancelled) {
        setTree(res.nodes);
      }
    };
    void load();
    const unsub = subscribeBookmarksChange(() => {
      void load();
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!openFolder) return;
    const handleDown = (e: PointerEvent) => {
      if (!folderDropdownRef.current?.contains(e.target as Node)) {
        setOpenFolder(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenFolder(null);
    };
    window.addEventListener('pointerdown', handleDown);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openFolder]);

  const barRoot = useMemo(() => {
    const roots = tree[0]?.children ?? tree;
    return roots.find((n) => n.id === '1') ?? roots[0] ?? null;
  }, [tree]);

  const barItems = barRoot?.children ?? [];

  const openUrl = (url: string, forceNewTab = false) => {
    const safe = normalizeUrl(url);
    if (!safe) return;
    if (openInNewTab || forceNewTab) {
      window.open(safe, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = safe;
    }
  };

  const handlePaste = async (parentId: string, index?: number) => {
    if (!clipboard) return;
    try {
      const { clearedClipboard } = await pasteBookmarkFromClipboard(
        tree,
        clipboard,
        parentId,
        index
      );
      if (clearedClipboard) {
        setClipboard(null);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '粘贴失败', 'error');
    }
  };

  const handleDeleteNode = async (targetNode: BookmarkNode) => {
    try {
      await deleteBookmarkNode(targetNode);
      if (clipboard?.node.id === targetNode.id) setClipboard(null);
      onNotify(`已删除「${targetNode.title || '未命名'}」`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '删除失败', 'error');
    }
  };

  const handleModalSubmit = async (payload: { title: string; url?: string }) => {
    if (!nodeModal) return;
    const { message } = await saveBookmarkFromModal(nodeModal, payload);
    onNotify(message, 'success');
  };

  return (
    <>
      <div className="fixed top-14 left-4 right-4 sm:left-6 sm:right-6 z-20 flex justify-center pointer-events-none">
        <div
          className="glass-pill pointer-events-auto max-w-full rounded-2xl px-2 py-1 flex items-center gap-1 overflow-x-auto thin-scrollbar"
          onContextMenu={(e) => {
            if (barRoot) {
              e.preventDefault();
              setContextMenu({ node: barRoot, x: e.clientX, y: e.clientY });
            }
          }}
        >
          {barItems.length === 0 ? (
            <span className="px-2.5 py-1 text-xs opacity-60">书签栏暂无书签</span>
          ) : (
            barItems.map((item) => {
              const isFolder = !item.url;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e: MouseEvent<HTMLButtonElement>) => {
                    if (isFolder) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setOpenFolder((prev) =>
                        prev?.node.id === item.id
                          ? null
                          : {
                              node: item,
                              left: Math.min(rect.left, window.innerWidth - 260),
                              top: rect.bottom + 6,
                            }
                      );
                    } else if (item.url) {
                      openUrl(item.url, e.ctrlKey || e.metaKey);
                    }
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setContextMenu({ node: item, x: e.clientX, y: e.clientY });
                  }}
                  title={item.url ? `${item.title}\n${item.url}` : item.title}
                  className="h-7 px-2 rounded-xl flex items-center gap-1.5 text-xs font-medium hover:bg-white/12 light:hover:bg-black/8 transition-colors shrink-0 max-w-[160px]"
                >
                  {isFolder ? (
                    <Folder size={13} className="text-amber-400 shrink-0" />
                  ) : (
                    <SiteIcon
                      item={{
                        title: item.title,
                        url: item.url!,
                        iconMode: 'auto',
                        bgColor: hashStringToColor(item.url!),
                      }}
                      size={16}
                      radiusPercent={24}
                      className="shrink-0"
                    />
                  )}
                  <span className="truncate">{item.title || '未命名'}</span>
                  {isFolder && <ChevronDown size={11} className="opacity-60 shrink-0" />}
                </button>
              );
            })
          )}

          <div className="w-px h-4 bg-current opacity-15 mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={onOpenDrawer}
            className="h-7 px-2 rounded-xl flex items-center gap-1 text-[11px] opacity-75 hover:opacity-100 hover:bg-white/12 light:hover:bg-black/8 transition-colors shrink-0"
            title="在右侧展开全部书签"
          >
            <PanelRightOpen size={13} />
            <span className="hidden sm:inline">管理</span>
          </button>
        </div>
      </div>

      {/* Folder dropdown */}
      {openFolder && (
        <div
          ref={folderDropdownRef}
          style={{ left: `${openFolder.left}px`, top: `${openFolder.top}px` }}
          className="glass-surface fixed z-30 w-64 max-h-80 overflow-y-auto thin-scrollbar rounded-2xl p-1.5 animate-scale-in"
        >
          {(openFolder.node.children ?? []).length === 0 ? (
            <div className="px-3 py-4 text-center text-xs opacity-60">空文件夹</div>
          ) : (
            (openFolder.node.children ?? []).map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={(e) => {
                  if (child.url) {
                    openUrl(child.url, e.ctrlKey || e.metaKey);
                    setOpenFolder(null);
                  } else {
                    setOpenFolder({
                      ...openFolder,
                      node: child,
                    });
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setContextMenu({ node: child, x: e.clientX, y: e.clientY });
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/12 light:hover:bg-black/8 transition-colors text-left"
              >
                {child.url ? (
                  <SiteIcon
                    item={{
                      title: child.title,
                      url: child.url,
                      iconMode: 'auto',
                      bgColor: hashStringToColor(child.url),
                    }}
                    size={20}
                    radiusPercent={24}
                    className="shrink-0"
                  />
                ) : (
                  <Folder size={15} className="text-amber-400 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium truncate">
                    {child.title || (child.url ? extractHostname(child.url) : '未命名文件夹')}
                  </div>
                  {child.url && (
                    <div className="text-[10px] opacity-55 truncate">
                      {extractHostname(child.url)}
                    </div>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {contextMenu && (
        <BookmarkContextMenu
          node={contextMenu.node}
          tree={tree}
          x={contextMenu.x}
          y={contextMenu.y}
          clipboard={clipboard}
          showBookmarksBar={showBookmarksBar}
          onClose={() => setContextMenu(null)}
          onOpenNodeModal={(req) => setNodeModal(req)}
          onCut={(node) => {
            setClipboard({ mode: 'cut', node });
            onNotify(`已剪切「${node.title || '未命名'}」`, 'info');
          }}
          onCopy={(node) => {
            setClipboard({ mode: 'copy', node });
            onNotify(`已复制「${node.title || '未命名'}」`, 'info');
          }}
          onPaste={handlePaste}
          onDelete={handleDeleteNode}
          onToggleBookmarksBar={onToggleBookmarksBar}
          onNotify={onNotify}
        />
      )}

      {nodeModal && (
        <BookmarkNodeModal
          request={nodeModal}
          onClose={() => setNodeModal(null)}
          onSubmit={handleModalSubmit}
        />
      )}
    </>
  );
}
