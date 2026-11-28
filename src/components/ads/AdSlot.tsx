import { siteSettings } from '@/config/site';

export type AdPlacement =
  | 'homepage-between-sections'
  | 'article-sidebar'
  | 'article-inline'
  | 'category-sidebar';

interface AdSlotProps {
  id: string;
  placement: AdPlacement;
}

const RESERVED_HEIGHT_BY_PLACEMENT: Record<AdPlacement, string> = {
  'homepage-between-sections': 'min-h-[90px]',
  'article-sidebar': 'min-h-[250px]',
  'article-inline': 'min-h-[120px]',
  'category-sidebar': 'min-h-[250px]',
};

/**
 * Optional Google AdSense slot container.
 * Remains completely disabled (renders null with zero layout gap) until a valid
 * publisher ID and user consent readiness are configured.
 */
export function AdSlot({ id, placement }: AdSlotProps) {
  const isEnabled =
    Boolean(siteSettings.adsensePublisherId) && siteSettings.adsenseConsentReady;

  if (!isEnabled) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      data-ad-slot={id}
      data-ad-placement={placement}
      className={`my-4 flex items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs text-[var(--ink-muted)] ${RESERVED_HEIGHT_BY_PLACEMENT[placement]}`}
    >
      <span>Sponsored Advertisement</span>
    </aside>
  );
}
