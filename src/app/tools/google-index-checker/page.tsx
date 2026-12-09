import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { GoogleIndexCheckerClient } from '@/components/tools/clients/GoogleIndexCheckerClient';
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
    getSeoToolBySlug('google-index-checker'),
    getPageSeoBySlug('google-index-checker'),
  ]);
  if (!tool) return {};
  return buildToolMetadata(tool, getBaseSiteSettings(), seo);
}

export default async function GoogleIndexCheckerPage() {
  const tool = await getSeoToolBySlug('google-index-checker');
  if (!tool) notFound();
  const page = await getStaticPageBySlug('google-index-checker');

  return (
    <ToolPageShell tool={tool} editorialBlocks={page?.content ?? []}>
      <GoogleIndexCheckerClient sampleInputs={tool.sampleInputs} />
    </ToolPageShell>
  );
}
