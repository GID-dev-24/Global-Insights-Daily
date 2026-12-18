import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { GoogleIndexCheckerClient } from '@/components/tools/clients/GoogleIndexCheckerClient';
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
    getSeoToolBySlug('google-index-checker'),
    getPageSeoBySlug('google-index-checker'),
  ]);
  if (!tool) return {};
  return buildToolMetadata(tool, getBaseSiteSettings(), seo);
}

async function GoogleIndexCheckerContent() {
  const [tool, page] = await Promise.all([
    getSeoToolBySlug('google-index-checker'),
    getStaticPageBySlug('google-index-checker'),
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
      <GoogleIndexCheckerClient sampleInputs={tool.sampleInputs} />
    </ToolPageShell>
  );
}

export default function GoogleIndexCheckerPage() {
  return (
    <Suspense fallback={<ArticleDetailSkeleton />}>
      <GoogleIndexCheckerContent />
    </Suspense>
  );
}
