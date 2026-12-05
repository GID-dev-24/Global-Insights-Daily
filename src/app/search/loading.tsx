import { ArchiveSkeleton, RouteShellSkeleton } from '@/components/ui/Skeletons';

export default function SearchLoading() {
  return (
    <RouteShellSkeleton>
      <ArchiveSkeleton variant="search" />
    </RouteShellSkeleton>
  );
}
