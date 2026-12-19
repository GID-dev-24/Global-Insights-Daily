import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { XmlSitemapGeneratorClient } from '@/components/tools/clients/XmlSitemapGeneratorClient';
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
    getSeoToolBySlug('xml-sitemap-generator'),
    getPageSeoBySlug('xml-sitemap-generator'),
  ]);
  if (!tool) return {};
  return buildToolMetadata(tool, getBaseSiteSettings(), seo);
}

async function XmlSitemapGeneratorContent() {
  const [tool, page] = await Promise.all([
    getSeoToolBySlug('xml-sitemap-generator'),
    getStaticPageBySlug('xml-sitemap-generator'),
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
      <XmlSitemapGeneratorClient sampleInputs={tool.sampleInputs} />
    </ToolPageShell>
  );
}

export default function XmlSitemapGeneratorPage() {
  return (
    <Suspense fallback={<ArticleDetailSkeleton />}>
      <XmlSitemapGeneratorContent />
    </Suspense>
  );
}
