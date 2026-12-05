import { ArchiveSkeleton, RouteShellSkeleton } from '@/components/ui/Skeletons';

export default function CategoryLoading() {
  return (
    <RouteShellSkeleton>
      <ArchiveSkeleton variant="category" />
    </RouteShellSkeleton>
  );
}
