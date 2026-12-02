import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { MouseEvent } from 'react';
import type { ShortcutItem } from '../types';
import { SiteIcon } from './SiteIcon';

interface SortableShortcutTileProps {
  item: ShortcutItem;
  iconSize: number;
  iconRadius: number;
  showLabel: boolean;
  openInNewTab: boolean;
  onContextMenu: (item: ShortcutItem, clientX: number, clientY: number) => void;
}

export function SortableShortcutTile({
  item,
  iconSize,
  iconRadius,
  showLabel,
  openInNewTab,
  onContextMenu,
}: SortableShortcutTileProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (isDragging) {
      e.preventDefault();
      return;
    }
    if (!openInNewTab && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      window.location.href = item.url;
    }
  };

  const labelMaxWidth = Math.max(iconSize + 24, 84);

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`group flex flex-col items-center touch-none select-none ${
        isDragging ? 'opacity-30 scale-95' : ''
      }`}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onContextMenu(item, e.clientX, e.clientY);
      }}
    >
      <a
        href={item.url}
        target={openInNewTab ? '_blank' : undefined}
        rel={openInNewTab ? 'noopener noreferrer' : undefined}
        onClick={handleClick}
        draggable={false}
        title={`${item.title}\n${item.url}`}
        className="flex flex-col items-center rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/80"
      >
        <div className="transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:scale-[1.04] group-active:scale-95">
          <SiteIcon
            item={item}
            size={iconSize}
            radiusPercent={iconRadius}
            className="transition-shadow duration-200 group-hover:shadow-xl"
          />
        </div>
        {showLabel && (
          <span
            className="mt-2 text-xs font-medium text-center truncate px-1 opacity-90 group-hover:opacity-100 label-shadow"
            style={{ maxWidth: `${labelMaxWidth}px` }}
          >
            {item.title}
          </span>
        )}
      </a>
    </div>
  );
}
