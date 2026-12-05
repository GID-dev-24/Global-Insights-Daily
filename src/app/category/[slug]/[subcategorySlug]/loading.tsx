import { ArchiveSkeleton, RouteShellSkeleton } from '@/components/ui/Skeletons';

export default function SubcategoryLoading() {
  return (
    <RouteShellSkeleton>
      <ArchiveSkeleton variant="category" />
    </RouteShellSkeleton>
  );
}
