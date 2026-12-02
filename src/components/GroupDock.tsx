import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ShortcutGroup } from '../types';
import { GroupIcon } from './GroupIcon';

interface GroupDockProps {
  groups: ShortcutGroup[];
  activeGroupId: string;
  disableGlobalHotkeys?: boolean;
  onSelectGroup: (groupId: string) => void;
  onAddGroup: () => void;
  onEditGroup: (group: ShortcutGroup) => void;
  onDeleteGroup: (groupId: string) => void;
}

export function GroupDock({
  groups,
  activeGroupId,
  disableGlobalHotkeys = false,
  onSelectGroup,
  onAddGroup,
  onEditGroup,
  onDeleteGroup,
}: GroupDockProps) {
  const [menuState, setMenuState] = useState<{
    group: ShortcutGroup;
    x: number;
    y: number;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Number keys 1..9 switch group when not typing inside an input/modal
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (disableGlobalHotkeys) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const num = Number(e.key);
      if (!Number.isInteger(num) || num < 1 || num > 9) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      const targetGroup = groups[num - 1];
      if (targetGroup) {
        onSelectGroup(targetGroup.id);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [groups, onSelectGroup, disableGlobalHotkeys]);

  // Close group right-click menu
  useEffect(() => {
    if (!menuState) return;
    const handleDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        setMenuState(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuState(null);
    };
    window.addEventListener('pointerdown', handleDown);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuState]);

  return (
    <>
      <nav
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 max-w-[92vw]"
        aria-label="分组导航栏"
      >
        <div className="glass-pill rounded-full p-1.5 flex items-center gap-1 overflow-x-auto thin-scrollbar">
          {groups.map((group, idx) => {
            const isActive = group.id === activeGroupId;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => onSelectGroup(group.id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMenuState({ group, x: e.clientX, y: e.clientY });
                }}
                title={`${group.name}${idx < 9 ? ` (快捷键 ${idx + 1})` : ''} · 右键重命名或删除`}
                className={`relative flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-150 shrink-0 ${
                  isActive
                    ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/25'
                    : 'opacity-75 hover:opacity-100 hover:bg-white/10 light:hover:bg-black/5'
                }`}
              >
                <GroupIcon name={group.icon} size={14} />
                <span>{group.name}</span>
              </button>
            );
          })}

          <div className="w-px h-5 bg-current opacity-15 mx-0.5 shrink-0" />

          <button
            type="button"
            onClick={onAddGroup}
            className="w-9 h-9 rounded-full flex items-center justify-center opacity-75 hover:opacity-100 hover:bg-white/10 light:hover:bg-black/5 transition-colors shrink-0"
            title="新建分组"
            aria-label="新建分组"
          >
            <Plus size={16} />
          </button>
        </div>
      </nav>

      {/* Group Context Menu */}
      {menuState && (
        <div
          ref={menuRef}
          style={{
            left: `${Math.min(menuState.x, window.innerWidth - 170)}px`,
            top: `${Math.max(12, menuState.y - 96)}px`,
          }}
          className="glass-surface fixed z-50 w-40 rounded-2xl p-1.5 animate-scale-in text-sm select-none"
          role="menu"
        >
          <button
            type="button"
            onClick={() => {
              onEditGroup(menuState.group);
              setMenuState(null);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-white/10 light:hover:bg-black/5 transition-colors text-left"
          >
            <Pencil size={14} className="opacity-75" />
            <span>重命名 / 图标</span>
          </button>

          {groups.length > 1 && (
            <button
              type="button"
              onClick={() => {
                onDeleteGroup(menuState.group.id);
                setMenuState(null);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-rose-400 light:text-rose-600 hover:bg-rose-500/15 transition-colors text-left"
            >
              <Trash2 size={14} />
              <span>删除分组</span>
            </button>
          )}
        </div>
      )}
    </>
  );
}
