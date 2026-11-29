import { RankedListCard } from '@/components/articles/ArticleCard';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { ArticleSummary } from '@/types/editorial';

interface TrendingWidgetProps {
  articles: ArticleSummary[];
  title?: string;
}

export function TrendingWidget({ articles, title = 'Trending Now' }: TrendingWidgetProps) {
  return (
    <aside className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
      <SectionHeading title={title} showIcon={false} />
      <div className="space-y-4">
        {articles.map((article, idx) => (
          <RankedListCard
            key={article.id}
            article={article}
            rank={idx + 1}
            eager={idx === 0}
          />
        ))}
      </div>
    </aside>
  );
}
