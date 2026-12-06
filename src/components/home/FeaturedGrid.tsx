import { OverlayArticleCard } from '@/components/articles/ArticleCard';
import type { ArticleSummary } from '@/types/editorial';

interface FeaturedGridProps {
  articles: ArticleSummary[];
}

export function FeaturedGrid({ articles }: FeaturedGridProps) {
  const [lead, second, third, fourth] = articles;
  if (!lead) return null;

  return (
    <section aria-label="Featured stories" className="py-4">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-12 lg:gap-2">
        <div className="col-span-2 sm:col-span-1 lg:col-span-6">
          <OverlayArticleCard
            article={lead}
            priority
            heightClass="h-[260px] sm:h-[320px] lg:h-[456px]"
            titleClass="text-xl sm:text-2xl lg:text-[26px] leading-tight"
            showExcerpt
            sizes="(max-width: 1024px) 100vw, 600px"
          />
        </div>

        <div className="col-span-2 sm:col-span-1 lg:col-span-6 flex flex-col gap-2">
          {second ? (
            <OverlayArticleCard
              article={second}
              eager
              heightClass="h-[200px] sm:h-[156px] lg:h-[224px]"
              titleClass="text-base sm:text-lg lg:text-[19px] leading-snug"
              sizes="(max-width: 1024px) 100vw, 600px"
            />
          ) : null}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {third ? (
              <OverlayArticleCard
                article={third}
                eager
                heightClass="h-[220px] sm:h-[164px] lg:h-[224px]"
                titleClass="text-base sm:text-[15px] lg:text-[16px] leading-snug line-clamp-3"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 295px"
              />
            ) : null}
            {fourth ? (
              <OverlayArticleCard
                article={fourth}
                eager
                heightClass="h-[220px] sm:h-[164px] lg:h-[224px]"
                titleClass="text-base sm:text-[15px] lg:text-[16px] leading-snug line-clamp-3"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 295px"
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
