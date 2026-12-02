import { useEffect, useState } from 'react';
import type { ShortcutItem } from '../types';
import { getChromeFaviconUrl, getInitialChar, hashStringToColor } from '../utils/url';

interface SiteIconProps {
  item: Pick<ShortcutItem, 'title' | 'url' | 'iconMode' | 'bgColor' | 'customIcon'>;
  size: number;
  radiusPercent: number;
  className?: string;
}

export function SiteIcon({ item, size, radiusPercent, className = '' }: SiteIconProps) {
  const [faviconFailed, setFaviconFailed] = useState(false);

  useEffect(() => {
    setFaviconFailed(false);
  }, [item.url, item.iconMode]);

  const borderRadius = radiusPercent >= 50 ? '9999px' : `${radiusPercent}%`;
  const boxStyle = {
    width: `${size}px`,
    height: `${size}px`,
    borderRadius,
  };

  // Tier 1: User-uploaded custom image (stored locally as compressed Data URL)
  if (item.iconMode === 'custom' && item.customIcon) {
    return (
      <div
        className={`relative overflow-hidden shadow-md ring-1 ring-white/15 select-none ${className}`}
        style={boxStyle}
      >
        <img
          src={item.customIcon}
          alt={item.title}
          className="w-full h-full object-cover pointer-events-none"
          draggable={false}
        />
      </div>
    );
  }

  // Tier 2: Chrome built-in /_favicon/ local cache (only in MV3 extension runtime)
  const chromeFaviconUrl =
    item.iconMode === 'auto' ? getChromeFaviconUrl(item.url, 64) : null;

  if (chromeFaviconUrl && !faviconFailed) {
    const imgSize = Math.round(size * 0.56);
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden shadow-md bg-white/90 dark:bg-white/88 ring-1 ring-white/25 select-none ${className}`}
        style={boxStyle}
      >
        <img
          src={chromeFaviconUrl}
          alt={item.title}
          width={imgSize}
          height={imgSize}
          className="object-contain pointer-events-none"
          style={{ width: `${imgSize}px`, height: `${imgSize}px` }}
          draggable={false}
          onError={() => setFaviconFailed(true)}
        />
      </div>
    );
  }

  // Tier 3: Soft solid-color initial-letter monogram fallback
  const color = item.bgColor || hashStringToColor(item.url);
  const initial = getInitialChar(item.title, item.url);
  const fontSize = Math.max(14, Math.round(size * 0.42));

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden shadow-md ring-1 ring-white/20 select-none ${className}`}
      style={{
        ...boxStyle,
        backgroundColor: color,
        backgroundImage:
          'linear-gradient(135deg, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0) 55%, rgba(0,0,0,0.16) 100%)',
      }}
    >
      <span
        className="font-semibold text-white tracking-tight leading-none drop-shadow-sm pointer-events-none"
        style={{ fontSize: `${fontSize}px` }}
      >
        {initial}
      </span>
    </div>
  );
}
