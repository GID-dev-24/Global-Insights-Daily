import { CompactHorizontalCard } from '@/components/articles/ArticleCard';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { ArticleSummary } from '@/types/editorial';

interface SidebarListWidgetProps {
  title: string;
  href?: string;
  articles: ArticleSummary[];
}

export function SidebarListWidget({ title, href, articles }: SidebarListWidgetProps) {
  return (
    <aside className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <SectionHeading title={title} href={href} showIcon={false} />
      <div className="space-y-4">
        {articles.map((article) => (
          <CompactHorizontalCard key={article.id} article={article} />
        ))}
      </div>
    </aside>
  );
}
