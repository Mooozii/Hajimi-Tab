import { Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { ICON_COLORS } from '../constants/defaults';
import type { ShortcutDraft } from '../hooks/useAppState';
import type { IconMode, ShortcutGroup, ShortcutItem } from '../types';
import { compressIconToDataUrl } from '../utils/image';
import { extractHostname, hashStringToColor, normalizeUrl } from '../utils/url';
import { SiteIcon } from './SiteIcon';

interface ShortcutModalProps {
  mode: 'create' | 'edit';
  initialItem?: ShortcutItem;
  initialGroupId: string;
  groups: ShortcutGroup[];
  onClose: () => void;
  onSubmit: (targetGroupId: string, draft: ShortcutDraft) => void;
}

export function ShortcutModal({
  mode,
  initialItem,
  initialGroupId,
  groups,
  onClose,
  onSubmit,
}: ShortcutModalProps) {
  const [url, setUrl] = useState(initialItem?.url ?? '');
  const [title, setTitle] = useState(initialItem?.title ?? '');
  const [targetGroupId, setTargetGroupId] = useState(initialGroupId);
  const [iconMode, setIconMode] = useState<IconMode>(initialItem?.iconMode ?? 'auto');
  const [bgColor, setBgColor] = useState(initialItem?.bgColor ?? ICON_COLORS[0]);
  const [customIcon, setCustomIcon] = useState<string | undefined>(initialItem?.customIcon);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleUrlBlur = () => {
    const normalized = normalizeUrl(url);
    if (normalized) {
      if (!title.trim()) {
        setTitle(extractHostname(normalized));
      }
      if (!initialItem?.bgColor) {
        setBgColor(hashStringToColor(normalized));
      }
    }
  };

  const handleIconFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const dataUrl = await compressIconToDataUrl(file, 128);
      setCustomIcon(dataUrl);
      setIconMode('custom');
    } catch (err) {
      setError(err instanceof Error ? err.message : '图片处理失败');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const normalized = normalizeUrl(url);
    if (!normalized) {
      setError('请输入有效的 http 或 https 网址（例如 https://github.com）');
      return;
    }
    if (iconMode === 'custom' && !customIcon) {
      setError('请先上传一张自定义图标图片，或切换为自动/纯色图标');
      return;
    }

    onSubmit(targetGroupId, {
      title: title.trim() || extractHostname(normalized),
      url: normalized,
      iconMode,
      bgColor,
      customIcon,
    });
    onClose();
  };

  const previewUrl = normalizeUrl(url) ?? 'https://example.com';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'create' ? '添加快捷方式' : '编辑快捷方式'}
    >
      <div
        className="glass-surface w-full max-w-md rounded-3xl p-6 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold">
            {mode === 'create' ? '添加快捷方式' : '编辑快捷方式'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-white/10 light:hover:bg-black/5 transition-colors"
            aria-label="关闭弹窗"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Live Preview */}
          <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-white/5 light:bg-black/5">
            <SiteIcon
              item={{
                title: title.trim() || extractHostname(previewUrl),
                url: previewUrl,
                iconMode,
                bgColor,
                customIcon,
              }}
              size={56}
              radiusPercent={24}
            />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate">
                {title.trim() || extractHostname(previewUrl)}
              </div>
              <div className="text-xs opacity-60 truncate mt-0.5">{previewUrl}</div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium opacity-75 mb-1.5">网站地址</label>
            <input
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError(null);
              }}
              onBlur={handleUrlBlur}
              placeholder="https://github.com"
              autoFocus
              className="glass-input w-full h-10 px-3.5 rounded-xl text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium opacity-75 mb-1.5">显示名称</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如 GitHub"
                className="glass-input w-full h-10 px-3.5 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium opacity-75 mb-1.5">所属分组</label>
              <select
                value={targetGroupId}
                onChange={(e) => setTargetGroupId(e.target.value)}
                className="glass-input w-full h-10 px-3 rounded-xl text-sm"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id} className="text-slate-900 bg-white">
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Icon Mode */}
          <div>
            <label className="block text-xs font-medium opacity-75 mb-1.5">图标样式</label>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/5 light:bg-black/5">
              {(
                [
                  { id: 'auto', label: '自动获取' },
                  { id: 'letter', label: '纯色首字母' },
                  { id: 'custom', label: '自定义图片' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setIconMode(tab.id)}
                  className={`h-8 rounded-lg text-xs font-medium transition-colors ${
                    iconMode === tab.id
                      ? 'bg-indigo-500 text-white shadow-sm'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Color Swatches (shown for auto fallback & letter mode) */}
          {iconMode !== 'custom' && (
            <div>
              <span className="block text-xs opacity-65 mb-2">
                {iconMode === 'auto' ? '缺失图标时的底色' : '背景纯色'}
              </span>
              <div className="flex flex-wrap gap-2">
                {ICON_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setBgColor(color)}
                    className={`w-6 h-6 rounded-full transition-transform ${
                      bgColor === color
                        ? 'ring-2 ring-white light:ring-slate-900 scale-110'
                        : 'hover:scale-110 opacity-85'
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={`选择颜色 ${color}`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Custom Image Upload */}
          {iconMode === 'custom' && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-dashed border-white/20 light:border-black/15">
              <div className="text-xs opacity-75">
                {customIcon ? '已选择本地图标（自动压缩至 128px）' : '支持 PNG / JPG / WebP / SVG'}
              </div>
              <label className="cursor-pointer inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-medium transition-colors shrink-0">
                <Upload size={13} />
                <span>{uploading ? '处理中...' : customIcon ? '更换图片' : '选择图片'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleIconFileChange}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {error && (
            <p className="text-xs text-rose-400 light:text-rose-600 font-medium">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl text-sm opacity-75 hover:opacity-100 hover:bg-white/10 light:hover:bg-black/5 transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              className="h-9 px-5 rounded-xl text-sm font-medium bg-indigo-500 hover:bg-indigo-400 text-white shadow-sm transition-colors"
            >
              {mode === 'create' ? '添加' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
