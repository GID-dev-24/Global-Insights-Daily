import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { DaPaCheckerClient } from '@/components/tools/clients/DaPaCheckerClient';
import {
  getBaseSiteSettings,
  getPageSeoBySlug,
  getSeoToolBySlug,
  getStaticPageBySlug,
} from '@/lib/content/repository';
import { buildToolMetadata } from '@/lib/seo/metadata';
import { deferBuildToRequestWhenWordPressConfigured } from '@/lib/wordpress/runtime';

export async function generateMetadata(): Promise<Metadata> {
  await deferBuildToRequestWhenWordPressConfigured();
  const [tool, seo] = await Promise.all([
    getSeoToolBySlug('da-pa-checker'),
    getPageSeoBySlug('da-pa-checker'),
  ]);
  if (!tool) return {};
  return buildToolMetadata(tool, getBaseSiteSettings(), seo);
}

export default async function DaPaCheckerPage() {
  const tool = await getSeoToolBySlug('da-pa-checker');
  if (!tool) notFound();
  const page = await getStaticPageBySlug('da-pa-checker');

  return (
    <ToolPageShell tool={tool} editorialBlocks={page?.content ?? []} seo={page?.seo}>
      <DaPaCheckerClient sampleInputs={tool.sampleInputs} />
    </ToolPageShell>
  );
}
