import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { XmlSitemapGeneratorClient } from '@/components/tools/clients/XmlSitemapGeneratorClient';
import { getSeoToolBySlug } from '@/lib/content/repository';

export async function generateMetadata(): Promise<Metadata> {
  const tool = await getSeoToolBySlug('xml-sitemap-generator');
  if (!tool) return {};
  return {
    title: tool.seoTitle,
    description: tool.seoDescription,
    robots: { index: false, follow: false },
  };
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
