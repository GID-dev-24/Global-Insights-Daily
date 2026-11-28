import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { GoogleIndexCheckerClient } from '@/components/tools/clients/GoogleIndexCheckerClient';
import { getSeoToolBySlug } from '@/lib/content/repository';

export async function generateMetadata(): Promise<Metadata> {
  const tool = await getSeoToolBySlug('google-index-checker');
  if (!tool) return {};
  return {
    title: tool.seoTitle,
    description: tool.seoDescription,
    robots: { index: false, follow: false },
  };
}

export default async function GoogleIndexCheckerPage() {
  const tool = await getSeoToolBySlug('google-index-checker');
  if (!tool) notFound();

  return (
    <ToolPageShell tool={tool}>
      <GoogleIndexCheckerClient sampleInputs={tool.sampleInputs} />
    </ToolPageShell>
  );
}
