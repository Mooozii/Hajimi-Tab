import { Bookmark, Monitor, Moon, Pencil, SlidersHorizontal, Sun } from 'lucide-react';
import type { ThemeMode } from '../types';
import { isChromeExtension } from '../utils/env';

interface TopBarProps {
  theme: ThemeMode;
  onCustomizeChrome: () => void;
  onCycleTheme: () => void;
  onToggleSettings: () => void;
  onToggleBookmarks: () => void;
}

const THEME_LABELS: Record<ThemeMode, string> = {
  dark: '深色主题',
  light: '浅色主题',
  system: '跟随系统',
};

export function TopBar({
  theme,
  onCustomizeChrome,
  onCycleTheme,
  onToggleSettings,
  onToggleBookmarks,
}: TopBarProps) {
  const isExtension = isChromeExtension();

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  return (
    <header className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-4 sm:px-6 py-4 pointer-events-none">
      <div className="pointer-events-auto flex items-center gap-2">
        {!isExtension && (
          <span
            className="glass-pill hidden md:inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[11px] opacity-80"
            title="当前运行在普通网页预览模式，使用 localStorage 与示例书签数据"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            本地预览模式
          </span>
        )}
      </div>

      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onClick={onCustomizeChrome}
          className="glass-pill h-9 px-3 rounded-full flex items-center gap-1.5 text-xs sm:text-sm font-medium transition-all duration-150 hover:scale-[1.03] active:scale-[0.98]"
          title="自定义 Chrome 外观与主题"
        >
          <Pencil size={14} />
          <span className="hidden sm:inline text-xs">自定义 Chrome</span>
        </button>

        <button
          type="button"
          onClick={onCycleTheme}
          className="glass-pill h-9 w-9 sm:w-auto sm:px-3 rounded-full flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium transition-all duration-150 hover:scale-[1.03] active:scale-[0.98]"
          title={`切换主题（当前：${THEME_LABELS[theme]}）`}
          aria-label={`切换主题（当前：${THEME_LABELS[theme]}）`}
        >
          <ThemeIcon size={15} />
          <span className="hidden md:inline text-xs opacity-85">{THEME_LABELS[theme]}</span>
        </button>

        <button
          type="button"
          onClick={onToggleSettings}
          className="glass-pill h-9 px-3.5 rounded-full flex items-center gap-2 text-xs sm:text-sm font-medium transition-all duration-150 hover:scale-[1.03] active:scale-[0.98]"
          title="打开设置"
        >
          <SlidersHorizontal size={15} />
          <span className="hidden sm:inline">设置</span>
        </button>

        <button
          type="button"
          onClick={onToggleBookmarks}
          className="glass-pill h-9 px-3.5 rounded-full flex items-center gap-2 text-xs sm:text-sm font-medium transition-all duration-150 hover:scale-[1.03] active:scale-[0.98]"
          title="打开书签抽屉"
        >
          <Bookmark size={15} className="text-indigo-400" />
          <span className="hidden sm:inline">书签</span>
        </button>
      </div>
    </header>
  );
}
