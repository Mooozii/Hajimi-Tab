import {
  BookOpen,
  Briefcase,
  Code2,
  Compass,
  Globe,
  Home,
  Layers,
  Play,
  Sparkles,
  Star,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { GroupIconName } from '../types';

export const GROUP_ICON_OPTIONS: Array<{ name: GroupIconName; label: string; Icon: LucideIcon }> = [
  { name: 'home', label: '首页', Icon: Home },
  { name: 'code', label: '开发', Icon: Code2 },
  { name: 'sparkles', label: '灵感', Icon: Sparkles },
  { name: 'compass', label: '探索', Icon: Compass },
  { name: 'briefcase', label: '工作', Icon: Briefcase },
  { name: 'play', label: '影音', Icon: Play },
  { name: 'book', label: '阅读', Icon: BookOpen },
  { name: 'star', label: '收藏', Icon: Star },
  { name: 'layers', label: '工具', Icon: Layers },
  { name: 'globe', label: '网络', Icon: Globe },
];

const ICON_MAP: Record<GroupIconName, LucideIcon> = GROUP_ICON_OPTIONS.reduce(
  (acc, item) => {
    acc[item.name] = item.Icon;
    return acc;
  },
  {} as Record<GroupIconName, LucideIcon>
);

interface GroupIconProps {
  name: GroupIconName;
  className?: string;
  size?: number;
}

export function GroupIcon({ name, className = '', size = 16 }: GroupIconProps) {
  const Icon = ICON_MAP[name] ?? Layers;
  return <Icon size={size} className={className} />;
}
