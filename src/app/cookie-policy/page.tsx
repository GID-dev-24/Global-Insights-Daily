import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StaticEditorialPage } from '@/components/layout/StaticEditorialPage';
import {
  getCategories,
  getSiteSettings,
  getStaticPageBySlug,
} from '@/lib/content/repository';

export async function generateMetadata(): Promise<Metadata> {
  const page = await getStaticPageBySlug('cookie-policy');
  if (!page) return { title: 'Cookie Policy' };
  return {
    title: page.seoTitle,
    description: page.seoDescription,
  };
}

export default async function CookiePolicyPage() {
  const [page, settings, categories] = await Promise.all([
    getStaticPageBySlug('cookie-policy'),
    getSiteSettings(),
    getCategories(),
  ]);
  if (!page) notFound();

  const adsEnabled =
    Boolean(settings.adsensePublisherId) && settings.adsenseConsentReady;

  return (
    <StaticEditorialPage
      breadcrumbLabel="Cookie Policy"
      title={page.title}
      lastUpdated={page.lastUpdated}
      content={page.content}
      categories={categories}
    >
      <div className="mt-6 border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <p className="font-semibold text-[var(--ink-primary)]">
          Advertising &amp; Consent Management Status
        </p>
        <p className="mt-1">
          {adsEnabled
            ? 'Advertising services are configured with consent gating. Visitors in the EEA, UK, and Switzerland must be served a Google-certified Consent Management Platform (CMP) via Google Privacy & Messaging before personalized ads load.'
            : 'Third-party advertising and analytics cookies are currently inactive. Before enabling Google AdSense in regions requiring consent (such as the EEA, UK, and Switzerland), the publisher must configure Google Privacy & Messaging or another Google-certified CMP.'}
        </p>
      </div>
    </StaticEditorialPage>
  );
}
