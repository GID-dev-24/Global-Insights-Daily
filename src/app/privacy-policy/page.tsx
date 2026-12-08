import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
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
  const page = await getStaticPageBySlug('privacy-policy');
  return buildStaticPageMetadata(
    {
      path: '/privacy-policy',
      title: page?.seoTitle ?? 'Privacy Policy',
      description: page?.seoDescription ?? '',
      seo: page?.seo,
    },
    getBaseSiteSettings(),
  );
}

async function PrivacyPolicyContent() {
  await deferBuildToRequestWhenWordPressConfigured();
  const [page, settings, categories] = await Promise.all([
    getStaticPageBySlug('privacy-policy'),
    getSiteSettings(),
    getCategories(),
  ]);
  if (!page) notFound();

  const adsConfigured =
    Boolean(settings.adsensePublisherId) && settings.adsenseConsentReady;

  return (
    <StaticEditorialContent
      breadcrumbLabel="Privacy Policy"
      title={page.title}
      lastUpdated={page.lastUpdated}
      content={page.content}
      categories={categories}
    >
      <div className="mt-6 border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <p className="font-semibold text-[var(--ink-primary)]">
          Current Advertising Script Status
        </p>
        <p className="mt-1">
          {adsConfigured
            ? 'Google AdSense advertising is configured with consent gating via a Google-certified CMP for EEA, UK, and Switzerland visitors.'
            : 'Google AdSense advertising scripts and third-party ad cookies are currently disabled on this site until publisher approval and CMP configuration are enabled.'}
          {settings.editorialEmail ? (
            <>
              {' '}
              Questions may be sent to{' '}
              <a
                href={`mailto:${settings.editorialEmail}`}
                className="font-semibold text-[var(--accent)] underline"
              >
                {settings.editorialEmail}
              </a>
              .
            </>
          ) : (
            <>
              {' '}
              Visit{' '}
              <Link href="/contact-us" className="font-semibold text-[var(--accent)] underline">
                Contact Us
              </Link>{' '}
              for inquiries.
            </>
          )}
        </p>
      </div>
    </StaticEditorialContent>
  );
}

export default function PrivacyPolicyPage() {
  return (
    <StaticEditorialShell>
      <Suspense fallback={<ArticleDetailSkeleton />}>
        <PrivacyPolicyContent />
      </Suspense>
    </StaticEditorialShell>
  );
}
