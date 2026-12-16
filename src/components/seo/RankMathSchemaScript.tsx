import { sanitizeRankMathJsonLd, serializeJsonLd } from '@/lib/seo/metadata';
import type { ArticleSeoMetadata, SiteSettings } from '@/types/editorial';

export function RankMathSchemaScript({
  seo,
  settings,
  stripTypes,
}: {
  seo?: ArticleSeoMetadata | null;
  settings: SiteSettings;
  stripTypes?: string[];
}) {
  const blocks = sanitizeRankMathJsonLd(seo?.schemaJsonLd, settings, { stripTypes });
  if (blocks.length === 0) return null;

  return (
    <>
      {blocks.map((block, idx) => (
        <script
          key={`rm-schema-${idx}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(block) }}
        />
      ))}
    </>
  );
}
