import { Check, ChevronRight } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  collectBookmarkUrls,
  findBookmarkLocation,
  isBookmarkDescendant,
  isSystemBookmarkRoot,
  openChromeBookmarkManager,
  openUrlInSplitView,
  openUrlsInIncognito,
  openUrlsInNewTab,
  openUrlsInNewWindow,
} from '../services/bookmarks';
import type {
  BookmarkClipboardState,
  BookmarkModalRequest,
  BookmarkNode,
} from '../types';
import { normalizeUrl } from '../utils/url';

export type { BookmarkModalRequest };

interface BookmarkContextMenuProps {
  node: BookmarkNode;
  tree: BookmarkNode[];
  x: number;
  y: number;
  clipboard: BookmarkClipboardState | null;
  showBookmarksBar: boolean;
  onClose: () => void;
  onOpenNodeModal: (req: BookmarkModalRequest) => void;
  onCut: (node: BookmarkNode) => void;
  onCopy: (node: BookmarkNode) => void;
  onPaste: (parentId: string, index?: number) => Promise<void>;
  onDelete: (node: BookmarkNode) => Promise<void>;
  onToggleBookmarksBar: () => void;
  onNotify: (text: string, variant?: 'info' | 'success' | 'error') => void;
}

function MenuItem({
  label,
  disabled = false,
  danger = false,
  rightSlot,
  onClick,
  onMouseEnter,
}: {
  label: string;
  disabled?: boolean;
  danger?: boolean;
  rightSlot?: React.ReactNode;
  onClick?: () => void;
  onMouseEnter?: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onMouseEnter={onMouseEnter}
      onClick={disabled ? undefined : onClick}
      className={`w-full flex items-center justify-between gap-3 px-3 py-1.5 rounded-lg text-[13px] text-left transition-colors ${
        disabled
          ? 'opacity-35 cursor-default'
          : danger
            ? 'text-rose-400 light:text-rose-600 hover:bg-rose-500/15'
            : 'hover:bg-white/12 light:hover:bg-black/8'
      }`}
    >
      <span className="truncate">{label}</span>
      {rightSlot}
    </button>
  );
}

function MenuDivider() {
  return <div className="my-1 border-t border-white/10 light:border-black/10" />;
}

export function BookmarkContextMenu({
  node,
  tree,
  x,
  y,
  clipboard,
  showBookmarksBar,
  onClose,
  onOpenNodeModal,
  onCut,
  onCopy,
  onPaste,
  onDelete,
  onToggleBookmarksBar,
  onNotify,
}: BookmarkContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const submenuTriggerRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  const [submenuOpen, setSubmenuOpen] = useState(false);
  const [submenuSide, setSubmenuSide] = useState<'left' | 'right'>('right');

  const isFolder = !node.url;
  const isSystemRoot = isSystemBookmarkRoot(node);
  const urls = collectBookmarkUrls(node);
  const singleUrl = node.url ? normalizeUrl(node.url) : null;

  const loc = findBookmarkLocation(tree, node.id);
  const insertParentId = isFolder ? node.id : (loc?.parent?.id ?? node.parentId ?? '1');
  const insertIndex = isFolder ? undefined : (loc ? loc.index + 1 : undefined);

  const canPaste = Boolean(
    clipboard &&
      (clipboard.mode === 'copy' ||
        !isBookmarkDescendant(tree, clipboard.node.id, insertParentId))
  );

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 10;
    const nextLeft = Math.min(x, Math.max(pad, window.innerWidth - rect.width - pad));
    const nextTop = Math.min(y, Math.max(pad, window.innerHeight - rect.height - pad));
    setPos({ left: nextLeft, top: nextTop });
    setSubmenuSide(nextLeft + rect.width + 210 > window.innerWidth ? 'left' : 'right');
  }, [x, y]);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleViewportChange = () => onClose();

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleEsc);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [onClose]);

  const handleOpenIncognito = async (targetUrls: string[]) => {
    onClose();
    const res = await openUrlsInIncognito(targetUrls);
    if (!res.ok && res.message) {
      onNotify(res.message, 'info');
    }
  };

  return (
    <div
      ref={menuRef}
      style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
      className="glass-surface fixed z-50 w-56 rounded-2xl p-1.5 animate-scale-in select-none"
      role="menu"
      aria-label={`书签操作菜单：${node.title || '未命名'}`}
    >
      {/* Group 1: Open actions */}
      {isFolder ? (
        <>
          <MenuItem
            label={`在新标签页中打开所有书签 (${urls.length})`}
            disabled={urls.length === 0}
            onMouseEnter={() => setSubmenuOpen(false)}
            onClick={() => {
              void openUrlsInNewTab(urls);
              onClose();
            }}
          />
          <MenuItem
            label="在新窗口中打开所有书签"
            disabled={urls.length === 0}
            onMouseEnter={() => setSubmenuOpen(false)}
            onClick={() => {
              void openUrlsInNewWindow(urls);
              onClose();
            }}
          />
          <MenuItem
            label="在无痕式窗口中打开所有书签"
            disabled={urls.length === 0}
            onMouseEnter={() => setSubmenuOpen(false)}
            onClick={() => void handleOpenIncognito(urls)}
          />
        </>
      ) : (
        <>
          <MenuItem
            label="在新标签页中打开"
            disabled={!singleUrl}
            onMouseEnter={() => setSubmenuOpen(false)}
            onClick={() => {
              if (singleUrl) void openUrlsInNewTab([singleUrl]);
              onClose();
            }}
          />
          <MenuItem
            label="在新窗口中打开"
            disabled={!singleUrl}
            onMouseEnter={() => setSubmenuOpen(false)}
            onClick={() => {
              if (singleUrl) void openUrlsInNewWindow([singleUrl]);
              onClose();
            }}
          />
          <MenuItem
            label="在拆分视图中打开"
            disabled={!singleUrl}
            onMouseEnter={() => setSubmenuOpen(false)}
            onClick={() => {
              if (singleUrl) void openUrlInSplitView(singleUrl);
              onClose();
            }}
          />
          <MenuItem
            label="在无痕式窗口中打开"
            disabled={!singleUrl}
            onMouseEnter={() => setSubmenuOpen(false)}
            onClick={() => {
              if (singleUrl) void handleOpenIncognito([singleUrl]);
            }}
          />
        </>
      )}

      <MenuDivider />

      {/* Group 2: Edit */}
      <MenuItem
        label="修改..."
        disabled={isSystemRoot}
        onMouseEnter={() => setSubmenuOpen(false)}
        onClick={() => {
          onOpenNodeModal({
            mode: isFolder ? 'edit-folder' : 'edit-bookmark',
            node,
          });
          onClose();
        }}
      />

      <MenuDivider />

      {/* Group 3: Clipboard */}
      <MenuItem
        label="剪切"
        disabled={isSystemRoot}
        onMouseEnter={() => setSubmenuOpen(false)}
        onClick={() => {
          onCut(node);
          onClose();
        }}
      />
      <MenuItem
        label="复制"
        disabled={isSystemRoot}
        onMouseEnter={() => setSubmenuOpen(false)}
        onClick={() => {
          onCopy(node);
          onClose();
        }}
      />
      <MenuItem
        label="粘贴"
        disabled={!canPaste}
        onMouseEnter={() => setSubmenuOpen(false)}
        onClick={() => {
          void onPaste(insertParentId, insertIndex);
          onClose();
        }}
      />

      <MenuDivider />

      {/* Group 4: Delete */}
      <MenuItem
        label="删除"
        danger
        disabled={isSystemRoot}
        onMouseEnter={() => setSubmenuOpen(false)}
        onClick={() => {
          void onDelete(node);
          onClose();
        }}
      />

      <MenuDivider />

      {/* Group 5: Add */}
      <MenuItem
        label="添加网页..."
        onMouseEnter={() => setSubmenuOpen(false)}
        onClick={() => {
          onOpenNodeModal({
            mode: 'add-bookmark',
            parentId: insertParentId,
            index: insertIndex,
          });
          onClose();
        }}
      />
      <MenuItem
        label="添加文件夹..."
        onMouseEnter={() => setSubmenuOpen(false)}
        onClick={() => {
          onOpenNodeModal({
            mode: 'add-folder',
            parentId: insertParentId,
            index: insertIndex,
          });
          onClose();
        }}
      />

      <MenuDivider />

      {/* Group 6: Manager & Bar */}
      <MenuItem
        label="打开书签管理器"
        onMouseEnter={() => setSubmenuOpen(false)}
        onClick={async () => {
          onClose();
          const opened = await openChromeBookmarkManager();
          if (!opened) {
            onNotify('普通网页预览模式无法打开 chrome://bookmarks/，请在浏览器扩展中使用', 'info');
          }
        }}
      />

      <div
        ref={submenuTriggerRef}
        className="relative"
        onMouseEnter={() => setSubmenuOpen(true)}
      >
        <MenuItem
          label="显示书签栏"
          rightSlot={<ChevronRight size={14} className="opacity-65 shrink-0" />}
          onClick={() => setSubmenuOpen((v) => !v)}
        />

        {submenuOpen && (
          <div
            className={`glass-surface absolute bottom-0 w-52 rounded-2xl p-1.5 animate-scale-in z-50 ${
              submenuSide === 'left' ? 'right-full mr-1.5' : 'left-full ml-1.5'
            }`}
            role="menu"
          >
            <button
              type="button"
              onClick={() => {
                onToggleBookmarksBar();
                onClose();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] hover:bg-white/12 light:hover:bg-black/8 transition-colors text-left"
            >
              <span className="w-4 flex items-center justify-center shrink-0">
                {showBookmarksBar && <Check size={14} className="text-indigo-400" />}
              </span>
              <span>显示新标签页书签栏</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onNotify('按 Ctrl+Shift+B 可切换浏览器原生书签栏', 'info');
                onClose();
              }}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs opacity-75 hover:opacity-100 hover:bg-white/12 light:hover:bg-black/8 transition-colors text-left"
            >
              <span>浏览器原生书签栏</span>
              <kbd className="text-[10px] px-1.5 py-0.5 rounded border border-current/20 opacity-80">
                Ctrl+Shift+B
              </kbd>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
