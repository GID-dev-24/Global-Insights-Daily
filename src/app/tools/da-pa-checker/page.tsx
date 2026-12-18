import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { DaPaCheckerClient } from '@/components/tools/clients/DaPaCheckerClient';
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
    getSeoToolBySlug('da-pa-checker'),
    getPageSeoBySlug('da-pa-checker'),
  ]);
  if (!tool) return {};
  return buildToolMetadata(tool, getBaseSiteSettings(), seo);
}

async function DaPaCheckerContent() {
  const [tool, page] = await Promise.all([
    getSeoToolBySlug('da-pa-checker'),
    getStaticPageBySlug('da-pa-checker'),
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
      <DaPaCheckerClient sampleInputs={tool.sampleInputs} />
    </ToolPageShell>
  );
}

export default function DaPaCheckerPage() {
  return (
    <Suspense fallback={<ArticleDetailSkeleton />}>
      <DaPaCheckerContent />
    </Suspense>
  );
}
