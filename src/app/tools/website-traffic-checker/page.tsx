import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { WebsiteTrafficCheckerClient } from '@/components/tools/clients/WebsiteTrafficCheckerClient';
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
    getSeoToolBySlug('website-traffic-checker'),
    getPageSeoBySlug('website-traffic-checker'),
  ]);
  if (!tool) return {};
  return buildToolMetadata(tool, getBaseSiteSettings(), seo);
}

export default async function WebsiteTrafficCheckerPage() {
  const tool = await getSeoToolBySlug('website-traffic-checker');
  if (!tool) notFound();
  const page = await getStaticPageBySlug('website-traffic-checker');

  return (
    <ToolPageShell tool={tool} editorialBlocks={page?.content ?? []} seo={page?.seo}>
      <WebsiteTrafficCheckerClient sampleInputs={tool.sampleInputs} />
    </ToolPageShell>
  );
}
