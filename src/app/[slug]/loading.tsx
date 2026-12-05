import { ArticleDetailSkeleton, RouteShellSkeleton } from '@/components/ui/Skeletons';

export default function ArticleLoading() {
  return (
    <RouteShellSkeleton>
      <ArticleDetailSkeleton />
    </RouteShellSkeleton>
  );
}
