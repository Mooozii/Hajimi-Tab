import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { BookmarkModalRequest } from './BookmarkContextMenu';
import { normalizeUrl } from '../utils/url';

interface BookmarkNodeModalProps {
  request: BookmarkModalRequest;
  onClose: () => void;
  onSubmit: (payload: { title: string; url?: string }) => Promise<void>;
}

const MODAL_TITLES: Record<BookmarkModalRequest['mode'], string> = {
  'edit-bookmark': '修改书签',
  'edit-folder': '修改文件夹名称',
  'add-bookmark': '添加网页',
  'add-folder': '添加文件夹',
};

export function BookmarkNodeModal({
  request,
  onClose,
  onSubmit,
}: BookmarkNodeModalProps) {
  const isBookmark =
    request.mode === 'edit-bookmark' || request.mode === 'add-bookmark';

  const [title, setTitle] = useState(
    request.mode === 'edit-bookmark' || request.mode === 'edit-folder'
      ? request.node.title
      : ''
  );
  const [url, setUrl] = useState(
    request.mode === 'edit-bookmark' ? (request.node.url ?? '') : ''
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError(isBookmark ? '请输入书签名称' : '请输入文件夹名称');
      return;
    }

    let safeUrl: string | undefined;
    if (isBookmark) {
      const normalized = normalizeUrl(url);
      if (!normalized) {
        setError('请输入有效的 http 或 https 网址');
        return;
      }
      safeUrl = normalized;
    }

    setSubmitting(true);
    try {
      await onSubmit({ title: trimmedTitle, url: safeUrl });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={MODAL_TITLES[request.mode]}
    >
      <div
        className="glass-surface w-full max-w-sm rounded-3xl p-6 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold">{MODAL_TITLES[request.mode]}</h2>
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
            <label className="block text-xs font-medium opacity-75 mb-1.5">
              名称
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder={isBookmark ? '例如 GitHub' : '例如 新建文件夹'}
              autoFocus
              className="glass-input w-full h-10 px-3.5 rounded-xl text-sm"
            />
          </div>

          {isBookmark && (
            <div>
              <label className="block text-xs font-medium opacity-75 mb-1.5">
                网址
              </label>
              <input
                type="text"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setError(null);
                }}
                placeholder="https://github.com"
                className="glass-input w-full h-10 px-3.5 rounded-xl text-sm"
              />
            </div>
          )}

          {error && (
            <p className="text-xs text-rose-400 light:text-rose-600 font-medium">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl text-sm opacity-75 hover:opacity-100 hover:bg-white/10 light:hover:bg-black/5 transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-5 rounded-xl text-sm font-medium bg-indigo-500 hover:bg-indigo-400 disabled:opacity-60 text-white shadow-sm transition-colors"
            >
              {submitting ? '保存中...' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
