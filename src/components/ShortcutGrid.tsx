import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { AppSettings, ShortcutGroup, ShortcutItem } from '../types';
import { SiteIcon } from './SiteIcon';
import { SortableShortcutTile } from './SortableShortcutTile';

interface ShortcutGridProps {
  group: ShortcutGroup;
  settings: AppSettings;
  onReorder: (groupId: string, oldIndex: number, newIndex: number) => void;
  onAddClick: () => void;
  onItemContextMenu: (item: ShortcutItem, clientX: number, clientY: number) => void;
}

function getResponsiveColumnCap(viewportWidth: number): number {
  if (viewportWidth < 460) return 3;
  if (viewportWidth < 680) return 4;
  if (viewportWidth < 960) return 6;
  return 10;
}

export function ShortcutGrid({
  group,
  settings,
  onReorder,
  onAddClick,
  onItemContextMenu,
}: ShortcutGridProps) {
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const effectiveColumns = Math.min(
    settings.gridColumns,
    getResponsiveColumnCap(viewportWidth)
  );

  const activeDragItem = useMemo(
    () => group.items.find((i) => i.id === activeDragId) ?? null,
    [group.items, activeDragId]
  );

  const itemIds = useMemo(() => group.items.map((i) => i.id), [group.items]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = group.items.findIndex((i) => i.id === active.id);
    const newIndex = group.items.findIndex((i) => i.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      onReorder(group.id, oldIndex, newIndex);
    }
  };

  const handleDragCancel = () => {
    setActiveDragId(null);
  };

  const cellBaseWidth = Math.max(settings.iconSize + 28, 92);
  const gridMaxWidth =
    effectiveColumns * cellBaseWidth + (effectiveColumns - 1) * settings.iconGap;
  const addRadius = settings.iconRadius >= 50 ? '9999px' : `${settings.iconRadius}%`;

  return (
    <section className="w-full mx-auto px-3 sm:px-6 mt-8 sm:mt-10" aria-label={`${group.name} 图标网格`}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext items={itemIds} strategy={rectSortingStrategy}>
          <div
            className="mx-auto grid justify-items-center"
            style={{
              maxWidth: `${gridMaxWidth}px`,
              gridTemplateColumns: `repeat(${effectiveColumns}, minmax(0, 1fr))`,
              gap: `${settings.iconGap}px`,
            }}
          >
            {group.items.map((item) => (
              <SortableShortcutTile
                key={item.id}
                item={item}
                iconSize={settings.iconSize}
                iconRadius={settings.iconRadius}
                showLabel={settings.showIconLabels}
                openInNewTab={settings.openLinksInNewTab}
                onContextMenu={onItemContextMenu}
              />
            ))}

            {/* Quick Add Shortcut Tile */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={onAddClick}
                className="glass-card flex items-center justify-center border-dashed border-white/25 light:border-black/20 hover:border-indigo-400/70 hover:bg-white/15 light:hover:bg-white/80 transition-all duration-200 hover:-translate-y-1 active:scale-95 group"
                style={{
                  width: `${settings.iconSize}px`,
                  height: `${settings.iconSize}px`,
                  borderRadius: addRadius,
                }}
                title="添加快捷方式"
                aria-label="添加快捷方式"
              >
                <Plus
                  size={Math.round(settings.iconSize * 0.36)}
                  className="opacity-65 group-hover:opacity-100 group-hover:scale-110 transition-all"
                />
              </button>
              {settings.showIconLabels && (
                <span className="mt-2 text-xs font-medium opacity-70 label-shadow select-none">
                  添加
                </span>
              )}
            </div>
          </div>
        </SortableContext>

        <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)' }}>
          {activeDragItem ? (
            <div className="flex flex-col items-center scale-105 opacity-95 pointer-events-none">
              <SiteIcon
                item={activeDragItem}
                size={settings.iconSize}
                radiusPercent={settings.iconRadius}
                className="shadow-2xl ring-2 ring-indigo-400/60"
              />
              {settings.showIconLabels && (
                <span className="mt-2 text-xs font-medium opacity-95 label-shadow">
                  {activeDragItem.title}
                </span>
              )}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </section>
  );
}
