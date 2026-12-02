export interface WallpaperPreset {
  id: string;
  name: string;
  baseColor: string;
  cssBackground: string;
  previewBackground: string;
  suggestedTheme: 'dark' | 'light';
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'aurora-night',
    name: '极光午夜',
    baseColor: '#0b1020',
    cssBackground:
      'radial-gradient(at 15% 18%, rgba(79, 70, 229, 0.45) 0px, transparent 55%), radial-gradient(at 82% 16%, rgba(14, 165, 233, 0.35) 0px, transparent 50%), radial-gradient(at 72% 85%, rgba(168, 85, 247, 0.32) 0px, transparent 55%), radial-gradient(at 18% 82%, rgba(20, 184, 166, 0.25) 0px, transparent 50%)',
    previewBackground:
      'radial-gradient(at 15% 18%, rgba(79, 70, 229, 0.65) 0px, transparent 60%), radial-gradient(at 82% 16%, rgba(14, 165, 233, 0.5) 0px, transparent 55%), radial-gradient(at 72% 85%, rgba(168, 85, 247, 0.48) 0px, transparent 60%), #0b1020',
    suggestedTheme: 'dark',
  },
  {
    id: 'sunset-silk',
    name: '落日丝绸',
    baseColor: '#1b1124',
    cssBackground:
      'radial-gradient(at 18% 22%, rgba(244, 63, 94, 0.42) 0px, transparent 54%), radial-gradient(at 84% 20%, rgba(245, 158, 11, 0.34) 0px, transparent 52%), radial-gradient(at 64% 84%, rgba(139, 92, 246, 0.38) 0px, transparent 55%), radial-gradient(at 12% 88%, rgba(190, 24, 93, 0.28) 0px, transparent 50%)',
    previewBackground:
      'radial-gradient(at 18% 22%, rgba(244, 63, 94, 0.6) 0px, transparent 60%), radial-gradient(at 84% 20%, rgba(245, 158, 11, 0.52) 0px, transparent 58%), radial-gradient(at 64% 84%, rgba(139, 92, 246, 0.55) 0px, transparent 60%), #1b1124',
    suggestedTheme: 'dark',
  },
  {
    id: 'ocean-mist',
    name: '深海微光',
    baseColor: '#071526',
    cssBackground:
      'radial-gradient(at 20% 24%, rgba(6, 182, 212, 0.36) 0px, transparent 54%), radial-gradient(at 78% 18%, rgba(59, 130, 246, 0.4) 0px, transparent 52%), radial-gradient(at 68% 82%, rgba(14, 116, 144, 0.35) 0px, transparent 54%), radial-gradient(at 14% 80%, rgba(30, 64, 175, 0.32) 0px, transparent 52%)',
    previewBackground:
      'radial-gradient(at 20% 24%, rgba(6, 182, 212, 0.55) 0px, transparent 60%), radial-gradient(at 78% 18%, rgba(59, 130, 246, 0.58) 0px, transparent 58%), radial-gradient(at 68% 82%, rgba(14, 116, 144, 0.5) 0px, transparent 60%), #071526',
    suggestedTheme: 'dark',
  },
  {
    id: 'nebula-dusk',
    name: '星云暮色',
    baseColor: '#120c24',
    cssBackground:
      'radial-gradient(at 24% 16%, rgba(192, 38, 211, 0.36) 0px, transparent 52%), radial-gradient(at 80% 28%, rgba(99, 102, 241, 0.42) 0px, transparent 54%), radial-gradient(at 30% 85%, rgba(56, 189, 248, 0.24) 0px, transparent 52%), radial-gradient(at 82% 84%, rgba(147, 51, 234, 0.36) 0px, transparent 54%)',
    previewBackground:
      'radial-gradient(at 24% 16%, rgba(192, 38, 211, 0.55) 0px, transparent 58%), radial-gradient(at 80% 28%, rgba(99, 102, 241, 0.6) 0px, transparent 60%), radial-gradient(at 82% 84%, rgba(147, 51, 234, 0.52) 0px, transparent 60%), #120c24',
    suggestedTheme: 'dark',
  },
  {
    id: 'forest-dew',
    name: '静谧松林',
    baseColor: '#091815',
    cssBackground:
      'radial-gradient(at 18% 20%, rgba(16, 185, 129, 0.34) 0px, transparent 54%), radial-gradient(at 82% 24%, rgba(20, 184, 166, 0.28) 0px, transparent 50%), radial-gradient(at 65% 84%, rgba(52, 211, 153, 0.22) 0px, transparent 54%), radial-gradient(at 14% 82%, rgba(5, 150, 105, 0.3) 0px, transparent 52%)',
    previewBackground:
      'radial-gradient(at 18% 20%, rgba(16, 185, 129, 0.54) 0px, transparent 60%), radial-gradient(at 82% 24%, rgba(20, 184, 166, 0.46) 0px, transparent 56%), radial-gradient(at 14% 82%, rgba(5, 150, 105, 0.48) 0px, transparent 58%), #091815',
    suggestedTheme: 'dark',
  },
  {
    id: 'minimal-graphite',
    name: '极简石墨',
    baseColor: '#0d0f14',
    cssBackground:
      'radial-gradient(at 50% 0%, rgba(148, 163, 184, 0.16) 0px, transparent 58%), radial-gradient(at 15% 85%, rgba(71, 85, 105, 0.22) 0px, transparent 54%), radial-gradient(at 88% 82%, rgba(100, 116, 139, 0.18) 0px, transparent 52%)',
    previewBackground:
      'radial-gradient(at 50% 0%, rgba(148, 163, 184, 0.28) 0px, transparent 62%), radial-gradient(at 15% 85%, rgba(71, 85, 105, 0.34) 0px, transparent 58%), #0d0f14',
    suggestedTheme: 'dark',
  },
  {
    id: 'cloud-porcelain',
    name: '天青瓷韵',
    baseColor: '#e8eff8',
    cssBackground:
      'radial-gradient(at 16% 18%, rgba(125, 211, 252, 0.55) 0px, transparent 54%), radial-gradient(at 84% 20%, rgba(196, 181, 253, 0.48) 0px, transparent 52%), radial-gradient(at 72% 84%, rgba(251, 207, 232, 0.42) 0px, transparent 54%), radial-gradient(at 18% 82%, rgba(165, 243, 252, 0.45) 0px, transparent 52%)',
    previewBackground:
      'radial-gradient(at 16% 18%, rgba(125, 211, 252, 0.72) 0px, transparent 58%), radial-gradient(at 84% 20%, rgba(196, 181, 253, 0.65) 0px, transparent 58%), radial-gradient(at 72% 84%, rgba(251, 207, 232, 0.58) 0px, transparent 60%), #e8eff8',
    suggestedTheme: 'light',
  },
  {
    id: 'matcha-glass',
    name: '清风抹茶',
    baseColor: '#eaf3ee',
    cssBackground:
      'radial-gradient(at 20% 18%, rgba(110, 231, 183, 0.42) 0px, transparent 54%), radial-gradient(at 82% 24%, rgba(147, 197, 253, 0.38) 0px, transparent 52%), radial-gradient(at 68% 84%, rgba(253, 230, 138, 0.38) 0px, transparent 54%), radial-gradient(at 14% 80%, rgba(167, 243, 208, 0.45) 0px, transparent 52%)',
    previewBackground:
      'radial-gradient(at 20% 18%, rgba(110, 231, 183, 0.6) 0px, transparent 58%), radial-gradient(at 82% 24%, rgba(147, 197, 253, 0.55) 0px, transparent 58%), radial-gradient(at 68% 84%, rgba(253, 230, 138, 0.55) 0px, transparent 60%), #eaf3ee',
    suggestedTheme: 'light',
  },
];

export function getWallpaperPreset(presetId: string): WallpaperPreset {
  return WALLPAPER_PRESETS.find((p) => p.id === presetId) ?? WALLPAPER_PRESETS[0];
}
