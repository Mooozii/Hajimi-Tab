import { ChevronRight, ExternalLink, FolderInput, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ShortcutGroup, ShortcutItem } from '../types';
import { GroupIcon } from './GroupIcon';

interface ContextMenuProps {
  item: ShortcutItem;
  currentGroupId: string;
  groups: ShortcutGroup[];
  x: number;
  y: number;
  onClose: () => void;
  onOpenNewTab: (item: ShortcutItem) => void;
  onEdit: (item: ShortcutItem) => void;
  onMoveToGroup: (itemId: string, targetGroupId: string) => void;
  onDelete: (itemId: string) => void;
}

export function ContextMenu({
  item,
  currentGroupId,
  groups,
  x,
  y,
  onClose,
  onOpenNewTab,
  onEdit,
  onMoveToGroup,
  onDelete,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  const [moveOpen, setMoveOpen] = useState(false);

  const otherGroups = groups.filter((g) => g.id !== currentGroupId);

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 12;
    const nextLeft = Math.min(x, Math.max(pad, window.innerWidth - rect.width - pad));
    const nextTop = Math.min(y, Math.max(pad, window.innerHeight - rect.height - pad));
    setPos({ left: nextLeft, top: nextTop });
  }, [x, y, moveOpen]);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    const handleViewportChange = () => onClose();

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
      className="glass-surface fixed z-50 w-48 rounded-2xl p-1.5 animate-scale-in text-sm select-none"
      role="menu"
      aria-label={`操作 ${item.title}`}
    >
      <div className="px-2.5 py-1.5 text-[11px] font-medium opacity-55 truncate border-b border-white/10 light:border-black/10 mb-1">
        {item.title}
      </div>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onOpenNewTab(item);
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/10 light:hover:bg-black/5 transition-colors text-left"
      >
        <ExternalLink size={15} className="opacity-75" />
        <span>在新标签页打开</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onEdit(item);
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-white/10 light:hover:bg-black/5 transition-colors text-left"
      >
        <Pencil size={15} className="opacity-75" />
        <span>编辑图标</span>
      </button>

      {otherGroups.length > 0 && (
        <div>
          <button
            type="button"
            role="menuitem"
            onClick={() => setMoveOpen((v) => !v)}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-white/10 light:hover:bg-black/5 transition-colors text-left"
          >
            <span className="flex items-center gap-2.5">
              <FolderInput size={15} className="opacity-75" />
              <span>移动到其他分组</span>
            </span>
            <ChevronRight
              size={14}
              className={`opacity-60 transition-transform duration-150 ${
                moveOpen ? 'rotate-90' : ''
              }`}
            />
          </button>

          {moveOpen && (
            <div className="mt-0.5 ml-2 pl-2 border-l border-white/10 light:border-black/10 space-y-0.5 max-h-40 overflow-y-auto thin-scrollbar">
              {otherGroups.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => {
                    onMoveToGroup(item.id, group.id);
                    onClose();
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs hover:bg-indigo-500/20 transition-colors text-left"
                >
                  <GroupIcon name={group.icon} size={13} className="opacity-75 shrink-0" />
                  <span className="truncate">{group.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="my-1 border-t border-white/10 light:border-black/10" />

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onDelete(item.id);
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-rose-400 light:text-rose-600 hover:bg-rose-500/15 transition-colors text-left"
      >
        <Trash2 size={15} />
        <span>删除</span>
      </button>
    </div>
  );
}
