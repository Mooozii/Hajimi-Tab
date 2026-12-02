import {
  Check,
  Database,
  Download,
  Image as ImageIcon,
  LayoutGrid,
  Monitor,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { ICON_COLORS } from '../constants/defaults';
import { WALLPAPER_PRESETS } from '../constants/wallpapers';
import type { CustomWallpaperMeta } from '../hooks/useCustomWallpaper';
import { exportStateToJson, parseAndValidateImportJson } from '../services/storage';
import type {
  AppSettings,
  AppState,
  SearchEngine,
  ThemeMode,
  WallpaperConfig,
} from '../types';
import { isValidSearchTemplate } from '../utils/url';

export type SettingsTab = 'appearance' | 'layout' | 'search' | 'backup';

interface SettingsDrawerProps {
  open: boolean;
  initialTab: SettingsTab;
  state: AppState;
  customWallpaperUrl: string | null;
  customWallpaperMeta: CustomWallpaperMeta | null;
  isUploadingWallpaper: boolean;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateWallpaper: (patch: Partial<WallpaperConfig>) => void;
  onUploadWallpaper: (file: File) => Promise<void>;
  onRemoveWallpaper: () => Promise<void>;
  onResetLayout: () => void;
  onAddEngine: (engine: Omit<SearchEngine, 'id'>) => void;
  onUpdateEngine: (engineId: string, patch: Partial<Omit<SearchEngine, 'id'>>) => void;
  onDeleteEngine: (engineId: string) => void;
  onSelectEngine: (engineId: string) => void;
  onResetEngines: () => void;
  onImportState: (nextState: AppState) => void;
  onResetAllData: () => Promise<void>;
  onNotify: (text: string, variant?: 'info' | 'success' | 'error') => void;
}

function ToggleRow({
  label,
  description,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label
      className={`flex items-center justify-between gap-3 py-2.5 ${
        disabled ? 'opacity-45 pointer-events-none' : 'cursor-pointer'
      }`}
    >
      <div className="min-w-0">
        <div className="text-xs sm:text-sm font-medium">{label}</div>
        {description && <div className="text-[11px] opacity-60 mt-0.5">{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-[22px] rounded-full transition-colors shrink-0 p-0.5 ${
          checked ? 'bg-indigo-500' : 'bg-white/20 light:bg-black/20'
        }`}
      >
        <span
          className={`block w-[18px] h-[18px] rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-[18px]' : 'translate-x-0'
          }`}
        />
      </button>
    </label>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="py-2">
      <div className="flex items-center justify-between text-xs mb-1.5">
        <span className="font-medium opacity-85">{label}</span>
        <span className="tabular-nums opacity-70">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="aurora-range w-full"
      />
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SettingsDrawer({
  open,
  initialTab,
  state,
  customWallpaperUrl,
  customWallpaperMeta,
  isUploadingWallpaper,
  onClose,
  onUpdateSettings,
  onUpdateWallpaper,
  onUploadWallpaper,
  onRemoveWallpaper,
  onResetLayout,
  onAddEngine,
  onUpdateEngine,
  onDeleteEngine,
  onSelectEngine,
  onResetEngines,
  onImportState,
  onResetAllData,
  onNotify,
}: SettingsDrawerProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  // Search engine form state
  const [editingEngineId, setEditingEngineId] = useState<string | null>(null);
  const [engineName, setEngineName] = useState('');
  const [engineShort, setEngineShort] = useState('');
  const [engineTemplate, setEngineTemplate] = useState('');
  const [engineColor, setEngineColor] = useState(ICON_COLORS[0]);
  const [engineFormOpen, setEngineFormOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setConfirmResetAll(false);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const { settings } = state;

  const handleWallpaperFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      await onUploadWallpaper(file);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '壁纸保存失败', 'error');
    }
  };

  const handleExportJson = () => {
    const content = exportStateToJson(state);
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `aurora-newtab-backup-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('JSON 配置已导出', 'success');
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseAndValidateImportJson(text);
      if (!result.ok) {
        onNotify(result.error, 'error');
        return;
      }
      onImportState(result.state);
    } catch {
      onNotify('读取配置文件失败', 'error');
    }
  };

  const openCreateEngineForm = () => {
    setEditingEngineId(null);
    setEngineName('');
    setEngineShort('');
    setEngineTemplate('');
    setEngineColor(ICON_COLORS[0]);
    setEngineFormOpen(true);
  };

  const openEditEngineForm = (engine: SearchEngine) => {
    setEditingEngineId(engine.id);
    setEngineName(engine.name);
    setEngineShort(engine.shortLabel);
    setEngineTemplate(engine.urlTemplate);
    setEngineColor(engine.color);
    setEngineFormOpen(true);
  };

  const handleEngineSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = engineName.trim();
    const trimmedTemplate = engineTemplate.trim();
    if (!trimmedName) {
      onNotify('请输入搜索引擎名称', 'error');
      return;
    }
    if (!isValidSearchTemplate(trimmedTemplate)) {
      onNotify('请输入合法的搜索 URL 模板（例如 https://example.com/search?q=%s）', 'error');
      return;
    }

    const shortLabel = engineShort.trim().slice(0, 3) || trimmedName.slice(0, 1).toUpperCase();
    if (editingEngineId) {
      onUpdateEngine(editingEngineId, {
        name: trimmedName,
        shortLabel,
        urlTemplate: trimmedTemplate,
        color: engineColor,
      });
    } else {
      onAddEngine({
        name: trimmedName,
        shortLabel,
        urlTemplate: trimmedTemplate,
        color: engineColor,
      });
    }
    setEngineFormOpen(false);
  };

  const tabs: Array<{ id: SettingsTab; label: string; Icon: typeof Palette }> = [
    { id: 'appearance', label: '外观', Icon: Palette },
    { id: 'layout', label: '布局', Icon: LayoutGrid },
    { id: 'search', label: '搜索', Icon: Search },
    { id: 'backup', label: '备份', Icon: Database },
  ];

  return (
    <div
      className={`fixed inset-0 z-40 flex justify-end animate-fade-in ${
        activeTab === 'appearance'
          ? 'bg-transparent'
          : 'bg-black/25 backdrop-blur-[2px]'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="设置面板"
    >
      <aside
        className="glass-surface h-full w-[380px] sm:w-[430px] max-w-[94vw] flex flex-col animate-slide-right border-r-0 rounded-l-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-3 border-b border-white/10 light:border-black/10">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-base font-semibold">个性化与设置</h2>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-white/10 light:hover:bg-black/5 transition-colors"
              aria-label="关闭设置面板"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-white/5 light:bg-black/5">
            {tabs.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`h-8 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-all ${
                    active
                      ? 'bg-indigo-500 text-white shadow-sm'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <Icon size={13} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto thin-scrollbar px-5 py-4 space-y-5">
          {activeTab === 'appearance' && (
            <>
              {/* Theme Mode */}
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider opacity-60 mb-2.5">
                  主题外观
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'dark', label: '深色', Icon: Moon },
                      { id: 'light', label: '浅色', Icon: Sun },
                      { id: 'system', label: '跟随系统', Icon: Monitor },
                    ] as Array<{ id: ThemeMode; label: string; Icon: typeof Moon }>
                  ).map(({ id, label, Icon }) => {
                    const active = settings.theme === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onUpdateSettings({ theme: id })}
                        className={`h-10 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium transition-all ${
                          active
                            ? 'bg-indigo-500 text-white shadow-sm'
                            : 'bg-white/5 light:bg-black/5 opacity-80 hover:opacity-100 hover:bg-white/10'
                        }`}
                      >
                        <Icon size={14} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Preset Wallpapers */}
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider opacity-60 mb-2.5">
                  默认渐变壁纸
                </h3>
                <div className="grid grid-cols-4 gap-2.5">
                  {WALLPAPER_PRESETS.map((preset) => {
                    const isSelected =
                      settings.wallpaper.type === 'preset' &&
                      settings.wallpaper.presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onUpdateWallpaper({ type: 'preset', presetId: preset.id })
                        }
                        title={preset.name}
                        className={`group relative aspect-[4/3] rounded-xl overflow-hidden transition-all ${
                          isSelected
                            ? 'ring-2 ring-indigo-400 scale-[1.03]'
                            : 'ring-1 ring-white/15 light:ring-black/10 hover:scale-[1.03]'
                        }`}
                        style={{ background: preset.previewBackground }}
                      >
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-indigo-500 text-white flex items-center justify-center shadow">
                            <Check size={10} />
                          </span>
                        )}
                        <span className="absolute inset-x-0 bottom-0 px-1.5 py-1 text-[10px] font-medium text-white bg-gradient-to-t from-black/65 to-transparent truncate text-left">
                          {preset.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Local Custom Wallpaper (IndexedDB) */}
              <section>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider opacity-60">
                    本地自定义壁纸 (IndexedDB)
                  </h3>
                  <label className="cursor-pointer inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300 light:text-indigo-600">
                    <Upload size={13} />
                    <span>{isUploadingWallpaper ? '保存中...' : '上传壁纸'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleWallpaperFileChange}
                      className="hidden"
                    />
                  </label>
                </div>

                {customWallpaperUrl && customWallpaperMeta ? (
                  <div className="p-3 rounded-2xl bg-white/5 light:bg-black/5 flex items-center gap-3">
                    <img
                      src={customWallpaperUrl}
                      alt={customWallpaperMeta.name}
                      className="w-16 h-12 rounded-xl object-cover shrink-0 ring-1 ring-white/15"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium truncate">
                        {customWallpaperMeta.name}
                      </div>
                      <div className="text-[11px] opacity-60 mt-0.5">
                        {formatBytes(customWallpaperMeta.sizeBytes)} · 存储于本地 IndexedDB
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {settings.wallpaper.type !== 'custom' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateWallpaper({
                              type: 'custom',
                              customId: customWallpaperMeta.id,
                            })
                          }
                          className="h-7 px-2.5 rounded-lg bg-indigo-500 text-white text-[11px] font-medium"
                        >
                          应用
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void onRemoveWallpaper()}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-rose-400 hover:bg-rose-500/15 transition-colors"
                        title="移除本地壁纸"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center justify-center gap-1.5 py-5 px-4 rounded-2xl border border-dashed border-white/20 light:border-black/15 hover:border-indigo-400/70 hover:bg-white/5 transition-colors text-center">
                    <ImageIcon size={20} className="opacity-60" />
                    <span className="text-xs font-medium opacity-80">
                      选择本地高清图片作为壁纸
                    </span>
                    <span className="text-[11px] opacity-50">
                      独立存入 IndexedDB，不占用扩展存储配额
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleWallpaperFileChange}
                      className="hidden"
                    />
                  </label>
                )}
              </section>

              {/* Blur & Dim Sliders */}
              <section className="p-3.5 rounded-2xl bg-white/5 light:bg-black/5 space-y-1">
                <SliderRow
                  label="背景模糊度"
                  value={settings.wallpaper.blur}
                  min={0}
                  max={30}
                  unit="px"
                  onChange={(blur) => onUpdateWallpaper({ blur })}
                />
                <SliderRow
                  label="暗度遮罩"
                  value={settings.wallpaper.dim}
                  min={0}
                  max={75}
                  unit="%"
                  onChange={(dim) => onUpdateWallpaper({ dim })}
                />
              </section>
            </>
          )}

          {activeTab === 'layout' && (
            <>
              <section className="p-3.5 rounded-2xl bg-white/5 light:bg-black/5 divide-y divide-white/10 light:divide-black/10">
                <ToggleRow
                  label="显示顶部时钟"
                  checked={settings.showClock}
                  onChange={(showClock) => onUpdateSettings({ showClock })}
                />
                <ToggleRow
                  label="24 小时制"
                  checked={settings.use24Hour}
                  disabled={!settings.showClock}
                  onChange={(use24Hour) => onUpdateSettings({ use24Hour })}
                />
                <ToggleRow
                  label="显示秒数"
                  checked={settings.showSeconds}
                  disabled={!settings.showClock}
                  onChange={(showSeconds) => onUpdateSettings({ showSeconds })}
                />
                <ToggleRow
                  label="显示日期与星期"
                  checked={settings.showDate}
                  disabled={!settings.showClock}
                  onChange={(showDate) => onUpdateSettings({ showDate })}
                />
              </section>

              <section className="p-3.5 rounded-2xl bg-white/5 light:bg-black/5 divide-y divide-white/10 light:divide-black/10">
                <ToggleRow
                  label="显示图标名称"
                  checked={settings.showIconLabels}
                  onChange={(showIconLabels) => onUpdateSettings({ showIconLabels })}
                />
                <ToggleRow
                  label="显示顶部书签栏"
                  checked={settings.showBookmarksBar}
                  onChange={(showBookmarksBar) => onUpdateSettings({ showBookmarksBar })}
                />
                <ToggleRow
                  label="在新标签页打开快捷方式"
                  checked={settings.openLinksInNewTab}
                  onChange={(openLinksInNewTab) => onUpdateSettings({ openLinksInNewTab })}
                />
                <ToggleRow
                  label="在新标签页打开搜索结果"
                  checked={settings.openSearchInNewTab}
                  onChange={(openSearchInNewTab) => onUpdateSettings({ openSearchInNewTab })}
                />
              </section>

              <section className="p-3.5 rounded-2xl bg-white/5 light:bg-black/5 space-y-1">
                <SliderRow
                  label="每行列数"
                  value={settings.gridColumns}
                  min={4}
                  max={10}
                  unit=" 列"
                  onChange={(gridColumns) => onUpdateSettings({ gridColumns })}
                />
                <SliderRow
                  label="图标大小"
                  value={settings.iconSize}
                  min={48}
                  max={96}
                  unit="px"
                  onChange={(iconSize) => onUpdateSettings({ iconSize })}
                />
                <SliderRow
                  label="图标圆角"
                  value={settings.iconRadius}
                  min={0}
                  max={50}
                  unit="%"
                  onChange={(iconRadius) => onUpdateSettings({ iconRadius })}
                />
                <SliderRow
                  label="图标间距"
                  value={settings.iconGap}
                  min={12}
                  max={48}
                  unit="px"
                  onChange={(iconGap) => onUpdateSettings({ iconGap })}
                />
              </section>

              <button
                type="button"
                onClick={onResetLayout}
                className="w-full h-9 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium bg-white/5 light:bg-black/5 hover:bg-white/10 transition-colors"
              >
                <RotateCcw size={13} />
                <span>恢复默认布局参数</span>
              </button>
            </>
          )}

          {activeTab === 'search' && (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider opacity-60">
                  搜索引擎列表
                </h3>
                <button
                  type="button"
                  onClick={openCreateEngineForm}
                  className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-medium transition-colors"
                >
                  <Plus size={13} />
                  <span>新增引擎</span>
                </button>
              </div>

              {engineFormOpen && (
                <form
                  onSubmit={handleEngineSubmit}
                  className="p-3.5 rounded-2xl bg-white/5 light:bg-black/5 space-y-3 border border-indigo-400/30"
                >
                  <div className="text-xs font-semibold">
                    {editingEngineId ? '编辑搜索引擎' : '添加自定义搜索引擎'}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <input
                        type="text"
                        value={engineName}
                        onChange={(e) => setEngineName(e.target.value)}
                        placeholder="名称（如 MDN）"
                        className="glass-input w-full h-9 px-3 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <input
                        type="text"
                        value={engineShort}
                        onChange={(e) => setEngineShort(e.target.value)}
                        placeholder="缩写"
                        maxLength={3}
                        className="glass-input w-full h-9 px-3 rounded-xl text-xs"
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    value={engineTemplate}
                    onChange={(e) => setEngineTemplate(e.target.value)}
                    placeholder="搜索 URL（使用 %s 代表关键词）"
                    className="glass-input w-full h-9 px-3 rounded-xl text-xs"
                  />

                  <div className="flex flex-wrap gap-1.5">
                    {ICON_COLORS.slice(0, 8).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setEngineColor(c)}
                        className={`w-5 h-5 rounded-full ${
                          engineColor === c ? 'ring-2 ring-white light:ring-slate-900 scale-110' : ''
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEngineFormOpen(false)}
                      className="h-8 px-3 rounded-lg text-xs opacity-75 hover:opacity-100"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      className="h-8 px-3.5 rounded-lg bg-indigo-500 text-white text-xs font-medium"
                    >
                      保存
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-1.5">
                {state.searchEngines.map((engine) => {
                  const isActive = engine.id === state.activeEngineId;
                  return (
                    <div
                      key={engine.id}
                      className={`p-2.5 rounded-2xl flex items-center gap-2.5 transition-colors ${
                        isActive
                          ? 'bg-indigo-500/15 ring-1 ring-indigo-400/40'
                          : 'bg-white/5 light:bg-black/5'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectEngine(engine.id)}
                        className="flex-1 flex items-center gap-2.5 min-w-0 text-left"
                        title="设为默认搜索引擎"
                      >
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                          style={{ backgroundColor: engine.color }}
                        >
                          {engine.shortLabel}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium truncate">
                              {engine.name}
                            </span>
                            {isActive && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-300 light:text-indigo-700">
                                默认
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] opacity-55 truncate">
                            {engine.urlTemplate}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditEngineForm(engine)}
                          className="h-7 px-2 rounded-lg text-[11px] opacity-75 hover:opacity-100 hover:bg-white/10 light:hover:bg-black/10"
                        >
                          编辑
                        </button>
                        {state.searchEngines.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteEngine(engine.id)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-rose-400 hover:bg-rose-500/15"
                            title="删除引擎"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onResetEngines}
                className="w-full h-9 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium bg-white/5 light:bg-black/5 hover:bg-white/10 transition-colors"
              >
                <RotateCcw size={13} />
                <span>恢复默认搜索引擎</span>
              </button>
            </>
          )}

          {activeTab === 'backup' && (
            <>
              <section className="p-4 rounded-2xl bg-white/5 light:bg-black/5 space-y-3">
                <h3 className="text-sm font-semibold">配置导出与导入</h3>
                <p className="text-xs opacity-65 leading-relaxed">
                  导出的 JSON 文件包含所有图标分组、搜索引擎和布局偏好（不包含本地上传的大体积壁纸二进制文件）。
                </p>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="h-10 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium bg-indigo-500 hover:bg-indigo-400 text-white shadow-sm transition-colors"
                  >
                    <Download size={14} />
                    <span>导出 JSON 配置</span>
                  </button>

                  <label className="cursor-pointer h-10 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium bg-white/10 light:bg-black/10 hover:bg-white/15 light:hover:bg-black/15 transition-colors">
                    <Upload size={14} />
                    <span>导入 JSON 配置</span>
                    <input
                      type="file"
                      accept="application/json,.json"
                      onChange={handleImportJson}
                      className="hidden"
                    />
                  </label>
                </div>
              </section>

              <section className="p-4 rounded-2xl bg-white/5 light:bg-black/5 space-y-2.5">
                <h3 className="text-sm font-semibold text-rose-400 light:text-rose-600">
                  重置数据
                </h3>
                <p className="text-xs opacity-65">
                  将清空所有自定义图标、分组及本地壁纸，恢复到初始默认状态。
                </p>

                {!confirmResetAll ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetAll(true)}
                    className="h-9 px-4 rounded-xl text-xs font-medium bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 light:text-rose-600 transition-colors"
                  >
                    恢复出厂默认设置
                  </button>
                ) : (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        void onResetAllData();
                        setConfirmResetAll(false);
                      }}
                      className="h-9 px-4 rounded-xl text-xs font-medium bg-rose-500 hover:bg-rose-400 text-white transition-colors"
                    >
                      确认清空并重置
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetAll(false)}
                      className="h-9 px-3 rounded-xl text-xs opacity-75 hover:opacity-100"
                    >
                      取消
                    </button>
                  </div>
                )}
              </section>

              <section className="p-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300 light:text-emerald-700">
                  <ShieldCheck size={16} />
                  <span>100% 本地与零追踪承诺</span>
                </div>
                <ul className="text-[11px] opacity-80 space-y-1 leading-relaxed list-disc pl-4">
                  <li>仅申请 storage、favicon、bookmarks 三项基础权限</li>
                  <li>无 host_permissions、无 content_scripts、无任何远程统计脚本</li>
                  <li>所有图标数据存放在 chrome.storage.local，壁纸存放在 IndexedDB</li>
                  <li>完全断网环境下仍可秒开与管理所有本地快捷方式</li>
                </ul>
              </section>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
