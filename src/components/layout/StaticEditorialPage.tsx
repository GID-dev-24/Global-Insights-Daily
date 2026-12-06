import type { ReactNode } from 'react';
import { ArticleContent } from '@/components/articles/ArticleContent';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CategoryDirectoryWidget } from '@/components/sidebar/CategoryDirectoryWidget';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import type { CategoryWithCount, ContentBlock } from '@/types/editorial';

interface StaticEditorialPageProps {
  breadcrumbLabel: string;
  title: string;
  lastUpdated?: string;
  content: ContentBlock[];
  categories: CategoryWithCount[];
  sidebarTop?: ReactNode;
  children?: ReactNode;
}

export function StaticEditorialShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 py-6">
        <div className="editorial-container">{children}</div>
      </main>

      <SiteFooter />
    </>
  );
}

export function StaticEditorialContent({
  breadcrumbLabel,
  title,
  lastUpdated,
  content,
  categories,
  sidebarTop,
  children,
}: StaticEditorialPageProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <article className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:col-span-8">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: breadcrumbLabel }]} />
        <h1 className="font-display text-3xl font-extrabold text-[var(--ink-primary)]">
          {title}
        </h1>
        {lastUpdated ? (
          <p className="mt-2 text-xs font-medium text-[var(--ink-muted)]">
            Last Updated: {lastUpdated}
          </p>
        ) : null}

        {content.length > 0 ? (
          <div className="mt-6">
            <ArticleContent blocks={content} />
          </div>
        ) : null}

        {children}
      </article>

      <div className="space-y-6 lg:col-span-4">
        {sidebarTop}
        <CategoryDirectoryWidget categories={categories} />
      </div>
    </div>
  );
}

export function StaticEditorialPage(props: StaticEditorialPageProps) {
  return (
    <StaticEditorialShell>
      <StaticEditorialContent {...props} />
    </StaticEditorialShell>
  );
}
