import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageShell } from '@/components/tools/ToolPageShell';
import { DaPaCheckerClient } from '@/components/tools/clients/DaPaCheckerClient';
import { getSeoToolBySlug } from '@/lib/content/repository';

export async function generateMetadata(): Promise<Metadata> {
  const tool = await getSeoToolBySlug('da-pa-checker');
  if (!tool) return {};
  return {
    title: tool.seoTitle,
    description: tool.seoDescription,
    robots: { index: false, follow: false },
  };
}

export default async function DaPaCheckerPage() {
  const tool = await getSeoToolBySlug('da-pa-checker');
  if (!tool) notFound();

  return (
    <ToolPageShell tool={tool}>
      <DaPaCheckerClient sampleInputs={tool.sampleInputs} />
    </ToolPageShell>
  );
}
