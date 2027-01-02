import React from 'react';
import { Lock } from 'lucide-react';
import { OS_ICON_SIZES, OS_DOCK_SIZES } from '../../design/designTokens';
import OsCustomAppArt from './OsCustomAppArt';

export default function OsAppIcon({
  app,
  variant = 'desktop', // 'desktop' | 'dock' | 'small' | 'mini'
  iconSizeId = 'medium',
  dockSizeId = 'medium',
  locked = false,
}) {
  if (!app) return null;

  let boxClass = 'w-[58px] h-[58px] rounded-[16px]';

  if (variant === 'desktop') {
    const cfg = OS_ICON_SIZES[iconSizeId] || OS_ICON_SIZES.medium;
    boxClass = cfg.desktopBox;
  } else if (variant === 'dock') {
    const cfg = OS_DOCK_SIZES[dockSizeId] || OS_DOCK_SIZES.medium;
    boxClass = cfg.box;
  } else if (variant === 'small') {
    boxClass = 'w-8 h-8 rounded-[10px]';
  } else if (variant === 'mini') {
    boxClass = 'w-5 h-5 rounded-[6px]';
  }

  return (
    <div className={`relative ${boxClass} select-none shrink-0`}>
      <OsCustomAppArt app={app} />
      {locked && (
        <span
          className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-slate-900/90 text-white flex items-center justify-center ring-2 ring-white/95 shadow-xs"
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
      className={`${cfg.desktopBox} bg-white/55 dark:bg-slate-800/60 backdrop-blur-xl border border-white/85 dark:border-white/15 shadow-[0_10px_22px_-6px_rgba(15,23,42,0.18),inset_0_1px_1px_rgba(255,255,255,0.75)] p-1.5 grid grid-cols-2 grid-rows-2 gap-1 place-items-center select-none`}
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
