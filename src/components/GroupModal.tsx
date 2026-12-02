import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { GroupIconName, ShortcutGroup } from '../types';
import { GROUP_ICON_OPTIONS } from './GroupIcon';

interface GroupModalProps {
  mode: 'create' | 'edit';
  initialGroup?: ShortcutGroup;
  onClose: () => void;
  onSubmit: (name: string, icon: GroupIconName) => void;
}

export function GroupModal({ mode, initialGroup, onClose, onSubmit }: GroupModalProps) {
  const [name, setName] = useState(initialGroup?.name ?? '');
  const [icon, setIcon] = useState<GroupIconName>(initialGroup?.icon ?? 'layers');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('请输入分组名称');
      return;
    }
    onSubmit(trimmed, icon);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'create' ? '新建分组' : '编辑分组'}
    >
      <div
        className="glass-surface w-full max-w-sm rounded-3xl p-6 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold">
            {mode === 'create' ? '新建分组' : '编辑分组'}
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
          <div>
            <label className="block text-xs font-medium opacity-75 mb-1.5">分组名称</label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="例如：工作、AI、摸鱼"
              maxLength={24}
              autoFocus
              className="glass-input w-full h-10 px-3.5 rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium opacity-75 mb-2">选择图标</label>
            <div className="grid grid-cols-5 gap-2">
              {GROUP_ICON_OPTIONS.map(({ name: iconName, label, Icon }) => {
                const selected = icon === iconName;
                return (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setIcon(iconName)}
                    title={label}
                    className={`h-10 rounded-xl flex items-center justify-center transition-all ${
                      selected
                        ? 'bg-indigo-500 text-white shadow-sm scale-105'
                        : 'bg-white/5 light:bg-black/5 opacity-75 hover:opacity-100 hover:bg-white/10'
                    }`}
                  >
                    <Icon size={17} />
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-400 light:text-rose-600 font-medium">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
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
              {mode === 'create' ? '创建' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
