import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { XmlSitemapGeneratorClient } from '@/components/tools/clients/XmlSitemapGeneratorClient';
import {
  getBaseSiteSettings,
  getPageSeoBySlug,
  getSeoToolBySlug,
} from '@/lib/content/repository';
import { buildToolMetadata } from '@/lib/seo/metadata';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';

export async function generateMetadata(): Promise<Metadata> {
  await deferBuildToRequestWhenWordPressConfigured();
  const [tool, seo] = await Promise.all([
    getSeoToolBySlug('xml-sitemap-generator'),
    getPageSeoBySlug('xml-sitemap-generator'),
  ]);
  if (!tool) return {};
  return buildToolMetadata(tool, getBaseSiteSettings(), seo);
}

export default async function XmlSitemapGeneratorPage() {
  const tool = await getSeoToolBySlug('xml-sitemap-generator');
  if (!tool) notFound();

  return (
    <ToolPageShell tool={tool}>
      <XmlSitemapGeneratorClient sampleInputs={tool.sampleInputs} />
    </ToolPageShell>
  );
}
