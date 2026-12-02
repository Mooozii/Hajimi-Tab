import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  GripVertical,
  Pin,
  Search,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DragEvent, MouseEvent } from 'react';
import {
  deleteBookmarkNode,
  fetchBookmarkTree,
  findBookmarkLocation,
  isBookmarkDescendant,
  isSystemBookmarkRoot,
  moveBookmarkNode,
  pasteBookmarkFromClipboard,
  saveBookmarkFromModal,
  subscribeBookmarksChange,
} from '../services/bookmarks';
import type {
  BookmarkClipboardState,
  BookmarkModalRequest,
  BookmarkNode,
  ShortcutItem,
} from '../types';
import { flattenBookmarkTree, searchBookmarks } from '../utils/fuzzySearch';
import { extractHostname, hashStringToColor, normalizeUrl } from '../utils/url';
import { BookmarkContextMenu } from './BookmarkContextMenu';
import { BookmarkNodeModal } from './BookmarkNodeModal';
import { SiteIcon } from './SiteIcon';

interface BookmarksDrawerProps {
  open: boolean;
  activeGroupName: string;
  activeGroupItems: ShortcutItem[];
  openInNewTab: boolean;
  showBookmarksBar: boolean;
  onClose: () => void;
  onPinBookmark: (title: string, url: string) => void;
  onToggleBookmarksBar: () => void;
  onNotify: (text: string, variant?: 'info' | 'success' | 'error') => void;
}

type DropPosition = 'before' | 'after' | 'inside';

interface DropTargetState {
  targetId: string;
  position: DropPosition;
}

export function BookmarksDrawer({
  open,
  activeGroupName,
  activeGroupItems,
  openInNewTab,
  showBookmarksBar,
  onClose,
  onPinBookmark,
  onToggleBookmarksBar,
  onNotify,
}: BookmarksDrawerProps) {
  const [tree, setTree] = useState<BookmarkNode[]>([]);
  const [isMock, setIsMock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set(['1', '2']));

  // Drag & Drop state
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTargetState | null>(null);
  const hoverExpandTimerRef = useRef<{ folderId: string; timer: number } | null>(null);

  // Context Menu, Clipboard & Node Edit/Add Modal state
  const [contextMenu, setContextMenu] = useState<{
    node: BookmarkNode;
    x: number;
    y: number;
  } | null>(null);
  const [clipboard, setClipboard] = useState<BookmarkClipboardState | null>(null);
  const [nodeModal, setNodeModal] = useState<BookmarkModalRequest | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const clearHoverExpandTimer = useCallback(() => {
    if (hoverExpandTimerRef.current) {
      window.clearTimeout(hoverExpandTimerRef.current.timer);
      hoverExpandTimerRef.current = null;
    }
  }, []);

  const clearDragState = useCallback(() => {
    clearHoverExpandTimer();
    setDraggedId(null);
    setDropTarget(null);
  }, [clearHoverExpandTimer]);

  useEffect(() => {
    return () => {
      clearHoverExpandTimer();
    };
  }, [clearHoverExpandTimer]);

  useEffect(() => {
    if (!open) {
      setContextMenu(null);
      setNodeModal(null);
      clearDragState();
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const res = await fetchBookmarkTree();
      if (cancelled) return;
      setTree(res.nodes);
      setIsMock(res.isMock);
      setLoading(false);

      const initialExpanded = new Set<string>();
      for (const root of res.nodes) {
        for (const child of root.children ?? []) {
          if (child.children) {
            initialExpanded.add(child.id);
          }
        }
      }
      if (initialExpanded.size > 0) {
        setExpandedIds((prev) => (prev.size > 0 ? prev : initialExpanded));
      }
    };

    void load();
    const unsubscribe = subscribeBookmarksChange(() => {
      void load();
    });

    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 80);

    return () => {
      cancelled = true;
      window.clearTimeout(focusTimer);
      unsubscribe();
    };
  }, [open, clearDragState]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !contextMenu && !nodeModal) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose, contextMenu, nodeModal]);

  const pinnedUrlSet = useMemo(() => {
    const set = new Set<string>();
    for (const item of activeGroupItems) {
      set.add(item.url);
    }
    return set;
  }, [activeGroupItems]);

  const flatBookmarks = useMemo(() => flattenBookmarkTree(tree), [tree]);

  const searchResults = useMemo(
    () => searchBookmarks(flatBookmarks, query),
    [flatBookmarks, query]
  );

  const topNodes = useMemo(() => {
    if (tree.length === 1 && tree[0].id === '0' && tree[0].children) {
      return tree[0].children;
    }
    return tree;
  }, [tree]);

  if (!open) return null;

  const isTreeDragEnabled = !query.trim();

  const toggleFolder = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const openBookmarkUrl = (url: string, forceNewTab = false) => {
    const safeUrl = normalizeUrl(url);
    if (!safeUrl) return;
    if (openInNewTab || forceNewTab) {
      window.open(safeUrl, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = safeUrl;
    }
  };

  const openContextMenuForNode = (node: BookmarkNode, clientX: number, clientY: number) => {
    setContextMenu({ node, x: clientX, y: clientY });
  };

  const handleRowDragStart = (e: DragEvent<HTMLDivElement>, node: BookmarkNode) => {
    if (!isTreeDragEnabled || isSystemBookmarkRoot(node)) {
      e.preventDefault();
      return;
    }
    e.stopPropagation();
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', node.id);
    setDraggedId(node.id);
    setContextMenu(null);
  };

  const handleRowDragOver = (e: DragEvent<HTMLDivElement>, node: BookmarkNode) => {
    if (!isTreeDragEnabled || !draggedId) return;
    if (draggedId === node.id || isBookmarkDescendant(tree, draggedId, node.id)) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';

    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5;
    const isFolder = !node.url;
    const isSystemRoot = isSystemBookmarkRoot(node);

    let position: DropPosition;
    if (isSystemRoot) {
      position = 'inside';
    } else if (isFolder) {
      position = ratio < 0.25 ? 'before' : ratio > 0.75 ? 'after' : 'inside';
    } else {
      position = ratio < 0.5 ? 'before' : 'after';
    }

    setDropTarget((prev) =>
      prev && prev.targetId === node.id && prev.position === position
        ? prev
        : { targetId: node.id, position }
    );

    if (position === 'inside' && isFolder && !expandedIds.has(node.id)) {
      if (hoverExpandTimerRef.current?.folderId !== node.id) {
        clearHoverExpandTimer();
        const folderId = node.id;
        const timer = window.setTimeout(() => {
          setExpandedIds((prev) => {
            const next = new Set(prev);
            next.add(folderId);
            return next;
          });
          hoverExpandTimerRef.current = null;
        }, 500);
        hoverExpandTimerRef.current = { folderId, timer };
      }
    } else {
      clearHoverExpandTimer();
    }
  };

  const handleRowDrop = async (e: DragEvent<HTMLDivElement>, node: BookmarkNode) => {
    if (!isTreeDragEnabled) return;
    e.preventDefault();
    e.stopPropagation();

    const sourceId = draggedId || e.dataTransfer.getData('text/plain');
    const resolvedPos = dropTarget?.targetId === node.id ? dropTarget.position : null;
    clearDragState();

    if (!sourceId || !resolvedPos || sourceId === node.id) return;
    if (isBookmarkDescendant(tree, sourceId, node.id)) return;

    const targetLoc = findBookmarkLocation(tree, node.id);
    if (!targetLoc) return;

    try {
      if (resolvedPos === 'inside') {
        await moveBookmarkNode(sourceId, { parentId: targetLoc.node.id });
        setExpandedIds((prev) => {
          const next = new Set(prev);
          next.add(targetLoc.node.id);
          return next;
        });
      } else if (targetLoc.parent) {
        const rawIndex =
          resolvedPos === 'before' ? targetLoc.index : targetLoc.index + 1;
        await moveBookmarkNode(sourceId, {
          parentId: targetLoc.parent.id,
          index: rawIndex,
        });
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '移动书签失败', 'error');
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
      setExpandedIds((prev) => {
        const next = new Set(prev);
        next.add(parentId);
        return next;
      });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '粘贴失败', 'error');
    }
  };

  const handleDeleteNode = async (targetNode: BookmarkNode) => {
    try {
      await deleteBookmarkNode(targetNode);
      if (clipboard?.node.id === targetNode.id) {
        setClipboard(null);
      }
      onNotify(`已删除「${targetNode.title || '未命名'}」`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '删除失败', 'error');
    }
  };

  const handleModalSubmit = async (payload: { title: string; url?: string }) => {
    if (!nodeModal) return;
    const { message, expandedParentId } = await saveBookmarkFromModal(
      nodeModal,
      payload
    );
    if (expandedParentId) {
      setExpandedIds((prev) => {
        const next = new Set(prev);
        next.add(expandedParentId);
        return next;
      });
    }
    onNotify(message, 'success');
  };

  const getDropIndicatorClass = (nodeId: string): string => {
    if (!dropTarget || dropTarget.targetId !== nodeId) return '';
    if (dropTarget.position === 'before') {
      return 'before:absolute before:inset-x-2 before:top-0 before:h-0.5 before:bg-indigo-400 before:rounded-full before:z-10';
    }
    if (dropTarget.position === 'after') {
      return 'after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-indigo-400 after:rounded-full after:z-10';
    }
    return 'bg-indigo-500/20 ring-1 ring-indigo-400/80';
  };

  const renderBookmarkRow = (
    node: BookmarkNode,
    depth = 0,
    subtitle?: string,
    allowDrag = true
  ) => {
    const url = node.url ?? '';
    const normalized = normalizeUrl(url);
    const isPinned = normalized ? pinnedUrlSet.has(normalized) : false;
    const displayTitle = node.title.trim() || extractHostname(url);
    const isCut = clipboard?.mode === 'cut' && clipboard.node.id === node.id;
    const isDragged = draggedId === node.id;
    const canDrag = allowDrag && isTreeDragEnabled;

    return (
      <div
        key={node.id}
        draggable={canDrag}
        onDragStart={canDrag ? (e) => handleRowDragStart(e, node) : undefined}
        onDragOver={canDrag ? (e) => handleRowDragOver(e, node) : undefined}
        onDrop={canDrag ? (e) => void handleRowDrop(e, node) : undefined}
        onDragEnd={canDrag ? clearDragState : undefined}
        onContextMenu={(e: MouseEvent<HTMLDivElement>) => {
          e.preventDefault();
          e.stopPropagation();
          openContextMenuForNode(node, e.clientX, e.clientY);
        }}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        className={`relative group flex items-center gap-2 pr-2 py-2 rounded-xl hover:bg-white/10 light:hover:bg-black/5 transition-colors ${
          isDragged || isCut ? 'opacity-45' : ''
        } ${getDropIndicatorClass(node.id)}`}
      >
        {canDrag && (
          <span
            className="opacity-0 group-hover:opacity-45 cursor-grab active:cursor-grabbing shrink-0 -ml-1"
            title="拖拽排序或移入文件夹"
          >
            <GripVertical size={13} />
          </span>
        )}

        <button
          type="button"
          onClick={(e) => openBookmarkUrl(url, e.ctrlKey || e.metaKey)}
          className="flex-1 flex items-center gap-2.5 min-w-0 text-left"
          title={`${displayTitle}\n${url}`}
        >
          <SiteIcon
            item={{
              title: displayTitle,
              url,
              iconMode: 'auto',
              bgColor: hashStringToColor(url),
            }}
            size={24}
            radiusPercent={24}
            className="shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs sm:text-[13px] font-medium truncate">
              {displayTitle}
            </div>
            <div className="text-[11px] opacity-55 truncate">
              {subtitle || extractHostname(url)}
            </div>
          </div>
        </button>

        {normalized && (
          <button
            type="button"
            onClick={() => onPinBookmark(displayTitle, normalized)}
            disabled={isPinned}
            title={
              isPinned
                ? `已固定到「${activeGroupName}」`
                : `固定到新标签页「${activeGroupName}」`
            }
            className={`h-7 px-2 rounded-lg flex items-center gap-1 text-[11px] font-medium transition-all shrink-0 ${
              isPinned
                ? 'bg-emerald-500/20 text-emerald-300 light:text-emerald-700 cursor-default'
                : 'bg-indigo-500/20 hover:bg-indigo-500 text-indigo-300 light:text-indigo-700 hover:text-white'
            }`}
          >
            {isPinned ? (
              <>
                <Check size={12} />
                <span>已固定</span>
              </>
            ) : (
              <>
                <Pin size={12} />
                <span>固定</span>
              </>
            )}
          </button>
        )}
      </div>
    );
  };

  const renderTreeNodes = (nodes: BookmarkNode[], depth = 0) => {
    return nodes.map((node) => {
      if (node.url) {
        return renderBookmarkRow(node, depth);
      }

      const children = node.children ?? [];
      const isExpanded = expandedIds.has(node.id);
      const isSystemRoot = isSystemBookmarkRoot(node);
      const isCut = clipboard?.mode === 'cut' && clipboard.node.id === node.id;
      const isDragged = draggedId === node.id;
      const canDrag = isTreeDragEnabled && !isSystemRoot;

      return (
        <div key={node.id} className="select-none">
          <div
            draggable={canDrag}
            onDragStart={canDrag ? (e) => handleRowDragStart(e, node) : undefined}
            onDragOver={(e) => handleRowDragOver(e, node)}
            onDrop={(e) => void handleRowDrop(e, node)}
            onDragEnd={canDrag ? clearDragState : undefined}
            onContextMenu={(e: MouseEvent<HTMLDivElement>) => {
              e.preventDefault();
              e.stopPropagation();
              openContextMenuForNode(node, e.clientX, e.clientY);
            }}
            style={{ paddingLeft: `${depth * 12 + 8}px` }}
            className={`relative group flex items-center justify-between pr-2.5 py-2 rounded-xl hover:bg-white/10 light:hover:bg-black/5 transition-colors ${
              isDragged || isCut ? 'opacity-45' : ''
            } ${getDropIndicatorClass(node.id)}`}
          >
            <button
              type="button"
              onClick={() => toggleFolder(node.id)}
              className="flex-1 flex items-center gap-2 min-w-0 text-left"
            >
              {canDrag && (
                <span
                  className="opacity-0 group-hover:opacity-45 cursor-grab active:cursor-grabbing shrink-0 -ml-1"
                  title="拖拽排序或移入其他文件夹"
                >
                  <GripVertical size={13} />
                </span>
              )}
              {isExpanded ? (
                <ChevronDown size={14} className="opacity-60 shrink-0" />
              ) : (
                <ChevronRight size={14} className="opacity-60 shrink-0" />
              )}
              {isExpanded ? (
                <FolderOpen size={15} className="text-amber-400 shrink-0" />
              ) : (
                <Folder size={15} className="text-amber-400/85 shrink-0" />
              )}
              <span className="text-xs sm:text-[13px] font-medium truncate">
                {node.title || '未命名文件夹'}
              </span>
            </button>
            <span className="text-[11px] opacity-45 tabular-nums ml-2 shrink-0">
              {children.length}
            </span>
          </div>

          {isExpanded && children.length > 0 && (
            <div className="space-y-0.5">{renderTreeNodes(children, depth + 1)}</div>
          )}
        </div>
      );
    });
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex justify-end bg-black/35 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="浏览器书签抽屉"
      >
        <aside
          className="glass-surface h-full w-[360px] sm:w-[420px] max-w-[92vw] flex flex-col animate-slide-right border-r-0 rounded-l-3xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-5 pt-5 pb-3 border-b border-white/10 light:border-black/10">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Bookmark size={17} className="text-indigo-400" />
                <h2 className="text-sm sm:text-base font-semibold">浏览器书签</h2>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 light:bg-black/5 opacity-75 tabular-nums">
                  {flatBookmarks.length}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-white/10 light:hover:bg-black/5 transition-colors"
                aria-label="关闭书签抽屉"
              >
                <X size={18} />
              </button>
            </div>

            <div className="relative flex items-center">
              <Search size={15} className="absolute left-3 opacity-50 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="模糊搜索书签标题或网址..."
                className="glass-input w-full h-9 pl-9 pr-8 rounded-xl text-xs sm:text-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 w-6 h-6 rounded-full flex items-center justify-center opacity-60 hover:opacity-100"
                  aria-label="清除搜索"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] opacity-60">
              <span className="truncate">
                {isTreeDragEnabled
                  ? '拖拽调整位置 · 右键完整管理 · 固定到「' + activeGroupName + '」'
                  : '固定目标分组：' + activeGroupName}
              </span>
              {isMock && (
                <span className="text-emerald-400 light:text-emerald-700 shrink-0">
                  示例书签
                </span>
              )}
            </div>
          </div>

          {/* Body */}
          <div
            className="flex-1 overflow-y-auto thin-scrollbar px-3 py-3 space-y-1"
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setDropTarget(null);
              }
            }}
            onContextMenu={(e) => {
              if (topNodes[0]) {
                e.preventDefault();
                openContextMenuForNode(topNodes[0], e.clientX, e.clientY);
              }
            }}
          >
            {loading ? (
              <div className="py-12 text-center text-xs opacity-60">正在加载书签...</div>
            ) : query.trim() ? (
              searchResults.length > 0 ? (
                <div className="space-y-0.5">
                  {searchResults.map((bm) => {
                    const realNode = findBookmarkLocation(tree, bm.id)?.node ?? {
                      id: bm.id,
                      title: bm.title,
                      url: bm.url,
                    };
                    return renderBookmarkRow(
                      realNode,
                      0,
                      bm.path.length > 0
                        ? `${bm.path.join(' / ')} · ${extractHostname(bm.url)}`
                        : extractHostname(bm.url),
                      false
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 text-center text-xs opacity-60">
                  没有匹配“{query}”的书签
                </div>
              )
            ) : topNodes.length > 0 ? (
              renderTreeNodes(topNodes)
            ) : (
              <div className="py-12 text-center text-xs opacity-60">暂无浏览器书签</div>
            )}
          </div>
        </aside>
      </div>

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
