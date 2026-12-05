import { HomePageSkeleton, RouteShellSkeleton } from '@/components/ui/Skeletons';

export default function HomeLoading() {
  return (
    <RouteShellSkeleton>
      <HomePageSkeleton />
    </RouteShellSkeleton>
  );
}
