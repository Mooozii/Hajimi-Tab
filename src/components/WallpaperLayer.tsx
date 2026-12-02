import { getWallpaperPreset } from '../constants/wallpapers';
import type { WallpaperConfig } from '../types';

interface WallpaperLayerProps {
  wallpaper: WallpaperConfig;
  customWallpaperUrl: string | null;
  customLqipUrl?: string;
  customDominantColor?: string;
}

export function WallpaperLayer({
  wallpaper,
  customWallpaperUrl,
  customLqipUrl,
  customDominantColor,
}: WallpaperLayerProps) {
  const preset = getWallpaperPreset(wallpaper.presetId);
  const resolvedCustomUrl = customWallpaperUrl || customLqipUrl || null;
  const isCustomActive = wallpaper.type === 'custom' && Boolean(resolvedCustomUrl);

  const blurPx = Math.max(0, wallpaper.blur);
  const dimAlpha = Math.max(0, Math.min(75, wallpaper.dim)) / 100;
  const isLightPreset = preset.suggestedTheme === 'light';

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {isCustomActive && resolvedCustomUrl ? (
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundColor: customDominantColor || '#0b1020',
            backgroundImage: `url("${resolvedCustomUrl}")`,
            filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
            transform: blurPx > 0 ? 'scale(1.08)' : undefined,
          }}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: preset.baseColor,
            backgroundImage: preset.cssBackground,
            filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
            transform: blurPx > 0 ? 'scale(1.08)' : undefined,
          }}
        >
          {/* Subtle crisp vector rings & luminous arcs so optical blur is immediately visible on preset gradients too */}
          <svg
            className="w-full h-full"
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
          >
            <circle
              cx="260"
              cy="220"
              r="210"
              fill="none"
              stroke={isLightPreset ? 'rgba(99, 102, 241, 0.16)' : 'rgba(255, 255, 255, 0.1)'}
              strokeWidth="1.5"
            />
            <circle
              cx="1180"
              cy="670"
              r="280"
              fill="none"
              stroke={isLightPreset ? 'rgba(14, 165, 233, 0.16)' : 'rgba(255, 255, 255, 0.08)'}
              strokeWidth="1.5"
            />
            <path
              d="M -80 620 Q 420 340 860 560 T 1560 320"
              fill="none"
              stroke={isLightPreset ? 'rgba(139, 92, 246, 0.15)' : 'rgba(196, 181, 253, 0.11)'}
              strokeWidth="2"
            />
            <circle
              cx="1120"
              cy="190"
              r="85"
              fill={isLightPreset ? 'rgba(255, 255, 255, 0.25)' : 'rgba(255, 255, 255, 0.045)'}
            />
          </svg>
        </div>
      )}

      {/* Darkening scrim for high legibility over bright wallpapers */}
      <div
        className="absolute inset-0"
        style={{ backgroundColor: `rgba(0, 0, 0, ${dimAlpha})` }}
      />
    </div>
  );
}
