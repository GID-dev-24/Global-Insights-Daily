import { ArchiveSkeleton, RouteShellSkeleton } from '@/components/ui/Skeletons';

export default function AuthorLoading() {
  return (
    <RouteShellSkeleton>
      <ArchiveSkeleton variant="author" />
    </RouteShellSkeleton>
  );
}
