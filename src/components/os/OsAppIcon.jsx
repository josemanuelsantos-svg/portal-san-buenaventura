import React from 'react';
import {
  Users,
  Utensils,
  AlertTriangle,
  UserCheck,
  Laptop,
  Wrench,
  ClipboardList,
  Trophy,
  HeartPulse,
  GraduationCap,
  Compass,
  Sparkles,
  Shield,
  Zap,
  FileText,
  FileSpreadsheet,
  Award,
  Target,
  DoorOpen,
  BookOpen,
  Shirt,
  Sun,
  Clock,
  FolderOpen,
  Globe,
  ArrowLeftRight,
  Radio,
  Presentation,
  LayoutGrid,
  SlidersHorizontal,
  Info,
  Lock,
} from 'lucide-react';
import { OS_ICON_SIZES, OS_DOCK_SIZES } from '../../design/designTokens';

export const OS_LUCIDE_ICON_MAP = {
  Users,
  Utensils,
  AlertTriangle,
  UserCheck,
  Laptop,
  Wrench,
  ClipboardList,
  Trophy,
  HeartPulse,
  GraduationCap,
  Compass,
  Sparkles,
  Shield,
  Zap,
  FileText,
  FileSpreadsheet,
  Award,
  Target,
  DoorOpen,
  BookOpen,
  Shirt,
  Sun,
  Clock,
  FolderOpen,
  Globe,
  ArrowLeftRight,
  Radio,
  Presentation,
  LayoutGrid,
  SlidersHorizontal,
  Info,
};

export default function OsAppIcon({
  app,
  variant = 'desktop', // 'desktop' | 'dock' | 'small' | 'mini'
  iconSizeId = 'medium',
  dockSizeId = 'medium',
  locked = false,
}) {
  if (!app) return null;

  let boxClass = 'w-[58px] h-[58px] rounded-[16px]';
  let glyphClass = 'w-6 h-6';

  if (variant === 'desktop') {
    const cfg = OS_ICON_SIZES[iconSizeId] || OS_ICON_SIZES.medium;
    boxClass = cfg.desktopBox;
    glyphClass = cfg.desktopGlyph;
  } else if (variant === 'dock') {
    const cfg = OS_DOCK_SIZES[dockSizeId] || OS_DOCK_SIZES.medium;
    boxClass = cfg.box;
    glyphClass = cfg.glyph;
  } else if (variant === 'small') {
    boxClass = 'w-8 h-8 rounded-[10px]';
    glyphClass = 'w-4 h-4';
  } else if (variant === 'mini') {
    boxClass = 'w-5 h-5 rounded-[6px]';
    glyphClass = 'w-3 h-3';
  }

  if (app.icon === 'SixtyCrest') {
    const textSize =
      variant === 'dock'
        ? 'text-base'
        : variant === 'small'
          ? 'text-xs'
          : variant === 'mini'
            ? 'text-[9px]'
            : 'text-[20px]';
    return (
      <div
        className={`relative ${boxClass} ${app.squircle} shadow-[0_8px_18px_-4px_rgba(15,23,42,0.14),inset_0_1px_1px_rgba(255,255,255,0.9)] flex flex-col items-center justify-center select-none`}
      >
        <span className={`font-extrabold tracking-tight leading-none text-amber-600 ${textSize}`}>
          60
        </span>
        {variant === 'desktop' && (
          <span className="text-[7px] font-bold uppercase tracking-[0.16em] text-amber-700/80 mt-0.5">
            Años
          </span>
        )}
        {locked && (
          <span
            className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-slate-900/90 text-white flex items-center justify-center ring-2 ring-white/90"
            title="Requiere cuenta @sanbuenaventura.org"
          >
            <Lock className="w-2.5 h-2.5" />
          </span>
        )}
      </div>
    );
  }

  const Comp = OS_LUCIDE_ICON_MAP[app.icon] || Sparkles;
  const squircleStyle = app.squircle || 'bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] text-white';

  return (
    <div
      className={`relative ${boxClass} ${squircleStyle} shadow-[0_10px_20px_-6px_rgba(15,23,42,0.22),inset_0_1px_1px_rgba(255,255,255,0.4)] flex items-center justify-center select-none`}
    >
      <Comp className={glyphClass} strokeWidth={1.9} />
      {locked && (
        <span
          className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-slate-900/90 text-white flex items-center justify-center ring-2 ring-white/90"
          title="Requiere cuenta @sanbuenaventura.org"
        >
          <Lock className="w-2.5 h-2.5" />
        </span>
      )}
    </div>
  );
}

export function OsFolderIcon({ apps = [], iconSizeId = 'medium' }) {
  const cfg = OS_ICON_SIZES[iconSizeId] || OS_ICON_SIZES.medium;
  const previewApps = apps.slice(0, 4);

  return (
    <div
      className={`${cfg.desktopBox} bg-white/45 dark:bg-slate-800/55 backdrop-blur-xl border border-white/75 dark:border-white/15 shadow-[0_10px_22px_-6px_rgba(15,23,42,0.18),inset_0_1px_1px_rgba(255,255,255,0.65)] p-1.5 grid grid-cols-2 grid-rows-2 gap-1 place-items-center select-none`}
    >
      {[0, 1, 2, 3].map((slot) => {
        const item = previewApps[slot];
        return item ? (
          <OsAppIcon key={item.id} app={item} variant="mini" />
        ) : (
          <span
            key={`empty-${slot}`}
            className="w-5 h-5 rounded-[6px] bg-black/[0.04] dark:bg-white/[0.06]"
          />
        );
      })}
    </div>
  );
}
