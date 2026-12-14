import { useEffect, useRef } from 'react';

interface AdSlotProps {
  variant: 'top-banner' | 'sidebar-bottom' | 'below-fold-banner';
}

const SLOT_META = {
  'top-banner': {
    comment: ' Google AdSense: Top Leaderboard Banner (728x90 / Responsive) ',
    label: 'Advertisement · Top Banner (728 × 90)',
    heightClass: 'min-h-[90px] h-[90px]',
  },
  'sidebar-bottom': {
    comment: ' Google AdSense: Sidebar Rectangle Unit (300x250 / Responsive) ',
    label: 'Advertisement · Sidebar Unit (300 × 250)',
    heightClass: 'min-h-[250px] h-[250px]',
  },
  'below-fold-banner': {
    comment: ' Google AdSense: Below-the-Fold Banner (728x90 / Responsive) ',
    label: 'Advertisement · Content Banner (728 × 90)',
    heightClass: 'min-h-[90px] h-[90px]',
  },
} as const;

export function AdSlot({ variant }: AdSlotProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const meta = SLOT_META[variant];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const commentNode = document.createComment(meta.comment);
    el.insertBefore(commentNode, el.firstChild);
    return () => {
      if (commentNode.parentNode === el) {
        el.removeChild(commentNode);
      }
    };
  }, [meta.comment]);

  return (
    <aside
      ref={containerRef}
      aria-label="Advertisement"
      data-adsense-slot={variant}
      className={`w-full ${meta.heightClass} flex items-center justify-center rounded-xl border border-dashed border-[#D6D1C6] dark:border-[#323835] bg-[#ECE9E0]/60 dark:bg-[#222624]/60 px-4 text-center select-none`}
    >
      <div className="flex flex-col items-center gap-1">
        <span className="text-[11px] font-medium tracking-wide text-[#6E6A61] dark:text-[#9CA39E]">
          {meta.label}
        </span>
        <span className="text-[11px] text-[#6E6A61]/75 dark:text-[#9CA39E]/70">
          Reserved fixed-height slot (Zero CLS)
        </span>
      </div>
    </aside>
  );
}
