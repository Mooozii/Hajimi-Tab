import { ArrowRight, ChevronDown, Search, Settings2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { SearchEngine } from '../types';
import { buildSearchUrl } from '../utils/url';

interface SearchBarProps {
  engines: SearchEngine[];
  activeEngine: SearchEngine;
  openInNewTab: boolean;
  disableGlobalHotkey?: boolean;
  onSelectEngine: (engineId: string) => void;
  onOpenEngineManager: () => void;
}

export function SearchBar({
  engines,
  activeEngine,
  openInNewTab,
  disableGlobalHotkey = false,
  onSelectEngine,
  onOpenEngineManager,
}: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Press '/' anywhere outside inputs to focus search bar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disableGlobalHotkey) return;
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;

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

      e.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disableGlobalHotkey]);

  // Close engine dropdown on click outside or Escape
  useEffect(() => {
    if (!dropdownOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [dropdownOpen]);

  const executeSearch = (newTabOverride = false) => {
    const targetUrl = buildSearchUrl(activeEngine.urlTemplate, query);
    if (!targetUrl) return;

    if (openInNewTab || newTabOverride) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = targetUrl;
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    executeSearch(false);
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-[600px] mx-auto z-10">
      <form
        onSubmit={handleSubmit}
        className={`glass-pill flex items-center h-12 sm:h-[52px] rounded-full px-2 transition-all duration-200 ${
          isFocused
            ? 'ring-2 ring-indigo-400/60 scale-[1.01]'
            : 'hover:border-white/25'
        }`}
      >
        {/* Search Engine Selector */}
        <button
          type="button"
          onClick={() => setDropdownOpen((v) => !v)}
          className="flex items-center gap-1.5 h-9 pl-2 pr-2.5 rounded-full hover:bg-white/10 light:hover:bg-black/5 transition-colors shrink-0"
          title={`切换搜索引擎（当前：${activeEngine.name}）`}
          aria-expanded={dropdownOpen}
        >
          <span
            className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white shadow-sm shrink-0"
            style={{ backgroundColor: activeEngine.color }}
          >
            {activeEngine.shortLabel}
          </span>
          <ChevronDown
            size={14}
            className={`opacity-70 transition-transform duration-150 ${
              dropdownOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        <div className="h-5 w-px bg-current opacity-15 mx-1 shrink-0" />

        {/* Search Input */}
        <div className="flex-1 flex items-center min-w-0 px-2">
          <Search size={16} className="opacity-45 mr-2.5 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                if (query) {
                  setQuery('');
                } else {
                  inputRef.current?.blur();
                }
              } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                executeSearch(true);
              }
            }}
            placeholder={`使用 ${activeEngine.name} 搜索...`}
            className="w-full bg-transparent border-none outline-none text-sm sm:text-[15px] placeholder:opacity-45"
            aria-label="聚合搜索框"
          />
        </div>

        {/* Right Actions / Hotkey Hint */}
        <div className="flex items-center gap-1 pr-1 shrink-0">
          {query ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center opacity-60 hover:opacity-100 hover:bg-white/10 transition-colors"
                title="清空输入"
                aria-label="清空输入"
              >
                <X size={15} />
              </button>
              <button
                type="submit"
                className="w-8 h-8 rounded-full flex items-center justify-center bg-indigo-500 hover:bg-indigo-400 text-white shadow-sm transition-colors"
                title="搜索"
                aria-label="执行搜索"
              >
                <ArrowRight size={15} />
              </button>
            </>
          ) : (
            !isFocused && (
              <kbd
                className="hidden sm:inline-flex items-center justify-center px-2 py-0.5 mr-1 text-[11px] font-medium rounded-md border border-current/15 opacity-45 select-none"
                title="按 / 键快速聚焦搜索框"
              >
                /
              </kbd>
            )
          )}
        </div>
      </form>

      {/* Engine Switcher Dropdown */}
      {dropdownOpen && (
        <div className="glass-surface absolute left-0 top-full mt-2 w-64 rounded-2xl p-1.5 animate-scale-in z-30">
          <div className="max-h-64 overflow-y-auto thin-scrollbar space-y-0.5">
            {engines.map((engine) => {
              const selected = engine.id === activeEngine.id;
              return (
                <button
                  key={engine.id}
                  type="button"
                  onClick={() => {
                    onSelectEngine(engine.id);
                    setDropdownOpen(false);
                    inputRef.current?.focus();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-sm transition-colors ${
                    selected
                      ? 'bg-indigo-500/20 text-indigo-300 dark:text-indigo-200 light:text-indigo-700 font-medium'
                      : 'hover:bg-white/10 light:hover:bg-black/5'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                      style={{ backgroundColor: engine.color }}
                    >
                      {engine.shortLabel}
                    </span>
                    <span className="truncate">{engine.name}</span>
                  </span>
                  {selected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="border-t border-white/10 light:border-black/10 mt-1.5 pt-1.5">
            <button
              type="button"
              onClick={() => {
                setDropdownOpen(false);
                onOpenEngineManager();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs opacity-75 hover:opacity-100 hover:bg-white/10 light:hover:bg-black/5 transition-colors"
            >
              <Settings2 size={14} />
              <span>管理搜索引擎...</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
