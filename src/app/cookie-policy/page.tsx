import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StaticEditorialContent, StaticEditorialShell } from '@/components/layout/StaticEditorialPage';
import { ArticleDetailSkeleton } from '@/components/ui/Skeletons';
import {
  getBaseSiteSettings,
  getCategories,
  getSiteSettings,
  getStaticPageBySlug,
} from '@/lib/content/repository';
import { buildStaticPageMetadata } from '@/lib/seo/metadata';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';

export async function generateMetadata(): Promise<Metadata> {
  await deferBuildToRequestWhenWordPressConfigured();
  const page = await getStaticPageBySlug('cookie-policy');
  return buildStaticPageMetadata(
    {
      path: '/cookie-policy',
      title: page?.seoTitle ?? 'Cookie Policy',
      description: page?.seoDescription ?? '',
      seo: page?.seo,
    },
    getBaseSiteSettings(),
  );
}

async function CookiePolicyContent() {
  await deferBuildToRequestWhenWordPressConfigured();
  const [page, settings, categories] = await Promise.all([
    getStaticPageBySlug('cookie-policy'),
    getSiteSettings(),
    getCategories(),
  ]);
  if (!page) notFound();

  const adsEnabled =
    Boolean(settings.adsensePublisherId) && settings.adsenseConsentReady;

  return (
    <StaticEditorialContent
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
    </StaticEditorialContent>
  );
}

export default function CookiePolicyPage() {
  return (
    <StaticEditorialShell>
      <Suspense fallback={<ArticleDetailSkeleton />}>
        <CookiePolicyContent />
      </Suspense>
    </StaticEditorialShell>
  );
}
