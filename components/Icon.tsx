// Icon Component - Maps icon names to Lucide icons
// Replaces emojis with minimal line icons

import React from 'react';
import { View, StyleSheet } from 'react-native';
import {
  Dumbbell,
  Footprints,
  Timer,
  Flame,
  Target,
  Trophy,
  Medal,
  Star,
  Crown,
  Heart,
  Zap,
  TrendingUp,
  Activity,
  Bike,
  Mountain,
  Waves,
  Wind,
  Snowflake,
  Sun,
  Moon,
  Clock,
  Calendar,
  Check,
  CheckCircle2,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  ArrowLeft,
  ArrowRight,
  Plus,
  Minus,
  Search,
  Settings,
  User,
  Users,
  Home,
  Camera,
  Video,
  Image,
  Share2,
  Upload,
  Download,
  Play,
  Pause,
  Square,
  Circle,
  CircleDot,
  Shield,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Bell,
  BellOff,
  Mail,
  MessageSquare,
  Send,
  Bookmark,
  Flag,
  Award,
  Gift,
  Sparkles,
  Loader2,
  MoreHorizontal,
  MoreVertical,
  Menu,
  List,
  Filter,
  SortAsc,
  SortDesc,
  RefreshCw,
  RotateCcw,
  Trash2,
  Edit3,
  Copy,
  Clipboard,
  ExternalLink,
  Link,
  Instagram,
  AtSign,
  Sprout,
  Layers,
  Rocket,
  type LucideIcon,
} from 'lucide-react-native';
import { Theme } from '@/constants/theme';

// Icon name type
export type IconName =
  | 'dumbbell'
  | 'footprints'
  | 'timer'
  | 'flame'
  | 'target'
  | 'trophy'
  | 'medal'
  | 'star'
  | 'crown'
  | 'heart'
  | 'zap'
  | 'trending-up'
  | 'activity'
  | 'bike'
  | 'mountain'
  | 'waves'
  | 'wind'
  | 'snowflake'
  | 'sun'
  | 'moon'
  | 'clock'
  | 'calendar'
  | 'check'
  | 'check-circle'
  | 'x'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-up'
  | 'chevron-down'
  | 'arrow-left'
  | 'arrow-right'
  | 'plus'
  | 'minus'
  | 'search'
  | 'settings'
  | 'user'
  | 'users'
  | 'home'
  | 'camera'
  | 'video'
  | 'image'
  | 'share'
  | 'upload'
  | 'download'
  | 'play'
  | 'pause'
  | 'square'
  | 'circle'
  | 'circle-dot'
  | 'shield'
  | 'lock'
  | 'unlock'
  | 'eye'
  | 'eye-off'
  | 'bell'
  | 'bell-off'
  | 'mail'
  | 'message'
  | 'send'
  | 'bookmark'
  | 'flag'
  | 'award'
  | 'gift'
  | 'sparkles'
  | 'loader'
  | 'more-horizontal'
  | 'more-vertical'
  | 'menu'
  | 'list'
  | 'filter'
  | 'sort-asc'
  | 'sort-desc'
  | 'refresh'
  | 'rotate'
  | 'trash'
  | 'edit'
  | 'copy'
  | 'clipboard'
  | 'external-link'
  | 'link'
  | 'instagram'
  | 'at-sign'
  | 'sprout'
  | 'layers'
  | 'rocket';

// Icon map
const iconMap: Record<IconName, LucideIcon> = {
  dumbbell: Dumbbell,
  footprints: Footprints,
  timer: Timer,
  flame: Flame,
  target: Target,
  trophy: Trophy,
  medal: Medal,
  star: Star,
  crown: Crown,
  heart: Heart,
  zap: Zap,
  'trending-up': TrendingUp,
  activity: Activity,
  bike: Bike,
  mountain: Mountain,
  waves: Waves,
  wind: Wind,
  snowflake: Snowflake,
  sun: Sun,
  moon: Moon,
  clock: Clock,
  calendar: Calendar,
  check: Check,
  'check-circle': CheckCircle2,
  x: X,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  'chevron-down': ChevronDown,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  plus: Plus,
  minus: Minus,
  search: Search,
  settings: Settings,
  user: User,
  users: Users,
  home: Home,
  camera: Camera,
  video: Video,
  image: Image,
  share: Share2,
  upload: Upload,
  download: Download,
  play: Play,
  pause: Pause,
  square: Square,
  circle: Circle,
  'circle-dot': CircleDot,
  shield: Shield,
  lock: Lock,
  unlock: Unlock,
  eye: Eye,
  'eye-off': EyeOff,
  bell: Bell,
  'bell-off': BellOff,
  mail: Mail,
  message: MessageSquare,
  send: Send,
  bookmark: Bookmark,
  flag: Flag,
  award: Award,
  gift: Gift,
  sparkles: Sparkles,
  loader: Loader2,
  'more-horizontal': MoreHorizontal,
  'more-vertical': MoreVertical,
  menu: Menu,
  list: List,
  filter: Filter,
  'sort-asc': SortAsc,
  'sort-desc': SortDesc,
  refresh: RefreshCw,
  rotate: RotateCcw,
  trash: Trash2,
  edit: Edit3,
  copy: Copy,
  clipboard: Clipboard,
  'external-link': ExternalLink,
  link: Link,
  instagram: Instagram,
  'at-sign': AtSign,
  sprout: Sprout,
  layers: Layers,
  rocket: Rocket,
};

// Category icon mapping
export const categoryIcons: Record<string, IconName> = {
  Strength: 'dumbbell',
  Endurance: 'footprints',
  Calisthenics: 'activity',
  Explosive: 'zap',
  Acrobatics: 'wind',
  All: 'target',
};

// Challenge icon mapping (emoji to icon name)
export const challengeIconMap: Record<string, IconName> = {
  // Strength
  '🏋️': 'dumbbell',
  '💪': 'dumbbell',
  '🦵': 'dumbbell',
  // Running/Cardio
  '🏃': 'footprints',
  '🏃‍♂️': 'footprints',
  '🏃‍♀️': 'footprints',
  // Calisthenics
  '✊': 'activity',
  '🤸': 'activity',
  '🧘': 'activity',
  // Explosive
  '⚡': 'zap',
  '🔥': 'flame',
  '💥': 'zap',
  // General
  '🏆': 'trophy',
  '🎯': 'target',
  '⭐': 'star',
  '👑': 'crown',
  '🥇': 'medal',
  '🥈': 'medal',
  '🥉': 'medal',
  // Timer/Clock
  '⏱️': 'timer',
  '⏳': 'clock',
  '🕐': 'clock',
  // Other
  '📹': 'video',
  '📸': 'camera',
  '📁': 'upload',
  '📤': 'share',
  '🔍': 'search',
  '👤': 'user',
  '🛡️': 'shield',
  '🔒': 'lock',
};

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export function Icon({
  name,
  size = 24,
  color = Theme.colors.accent,
  strokeWidth = 1.5,
}: IconProps) {
  const IconComponent = iconMap[name];

  if (!IconComponent) {
    console.warn(`Icon "${name}" not found`);
    return null;
  }

  return <IconComponent size={size} color={color} strokeWidth={strokeWidth} />;
}

// Icon with container (for cards, buttons, etc.)
interface IconContainerProps extends IconProps {
  containerSize?: number;
  backgroundColor?: string;
  borderColor?: string;
}

export function IconContainer({
  name,
  size = 20,
  color = Theme.colors.accent,
  strokeWidth = 1.5,
  containerSize = 44,
  backgroundColor = Theme.colors.card,
  borderColor = Theme.colors.border,
}: IconContainerProps) {
  return (
    <View
      style={[
        styles.container,
        {
          width: containerSize,
          height: containerSize,
          borderRadius: containerSize / 3,
          backgroundColor,
          borderColor,
        },
      ]}>
      <Icon name={name} size={size} color={color} strokeWidth={strokeWidth} />
    </View>
  );
}

// Helper to get icon name from emoji
export function getIconFromEmoji(emoji: string): IconName {
  return challengeIconMap[emoji] || 'target';
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
});

export default Icon;
