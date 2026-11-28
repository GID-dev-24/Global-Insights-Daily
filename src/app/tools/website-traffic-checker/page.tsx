import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { WebsiteTrafficCheckerClient } from '@/components/tools/clients/WebsiteTrafficCheckerClient';
import { getSeoToolBySlug } from '@/lib/content/repository';

export async function generateMetadata(): Promise<Metadata> {
  const tool = await getSeoToolBySlug('website-traffic-checker');
  if (!tool) return {};
  return {
    title: tool.seoTitle,
    description: tool.seoDescription,
    robots: { index: false, follow: false },
  };
}

export default async function WebsiteTrafficCheckerPage() {
  const tool = await getSeoToolBySlug('website-traffic-checker');
  if (!tool) notFound();

  return (
    <ToolPageShell tool={tool}>
      <WebsiteTrafficCheckerClient sampleInputs={tool.sampleInputs} />
    </ToolPageShell>
  );
}
