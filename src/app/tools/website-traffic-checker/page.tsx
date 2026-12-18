import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { WebsiteTrafficCheckerClient } from '@/components/tools/clients/WebsiteTrafficCheckerClient';
import { ArticleDetailSkeleton } from '@/components/ui/Skeletons';
import {
  getBaseSiteSettings,
  getPageSeoBySlug,
  getSeoToolBySlug,
  getStaticPageBySlug,
} from '@/lib/content/repository';
import { buildToolMetadata } from '@/lib/seo/metadata';

export async function generateMetadata(): Promise<Metadata> {
  const [tool, seo] = await Promise.all([
    getSeoToolBySlug('website-traffic-checker'),
    getPageSeoBySlug('website-traffic-checker'),
  ]);
  if (!tool) return {};
  return buildToolMetadata(tool, getBaseSiteSettings(), seo);
}

async function WebsiteTrafficCheckerContent() {
  const [tool, page] = await Promise.all([
    getSeoToolBySlug('website-traffic-checker'),
    getStaticPageBySlug('website-traffic-checker'),
  ]);
  if (!tool) notFound();

  return (
    <ToolPageShell
      tool={tool}
      editorialBlocks={page?.content ?? []}
      seo={page?.seo}
      heading={page?.title}
      hideDefaultSections
    >
      <WebsiteTrafficCheckerClient sampleInputs={tool.sampleInputs} />
    </ToolPageShell>
  );
}

export default function WebsiteTrafficCheckerPage() {
  return (
    <Suspense fallback={<ArticleDetailSkeleton />}>
      <WebsiteTrafficCheckerContent />
    </Suspense>
  );
}
