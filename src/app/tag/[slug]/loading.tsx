import { ArchiveSkeleton, RouteShellSkeleton } from '@/components/ui/Skeletons';

export default function TagLoading() {
  return (
    <RouteShellSkeleton>
      <ArchiveSkeleton variant="tag" />
    </RouteShellSkeleton>
  );
}
