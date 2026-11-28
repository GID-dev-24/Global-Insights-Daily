interface HeadingItem {
  id: string;
  level: 2 | 3;
  text: string;
}

export function TableOfContents({ headings }: { headings: HeadingItem[] }) {
  if (headings.length < 2) return null;

  return (
    <nav
      aria-label="Table of contents"
      className="my-6 border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4"
    >
      <p className="mb-2.5 font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
        In This Article
      </p>
      <ol className="space-y-1.5 text-[13.5px]">
        {headings.map((heading, idx) => (
          <li
            key={heading.id}
            className={heading.level === 3 ? 'pl-4' : ''}
          >
            <a
              href={`#${heading.id}`}
              className="inline-flex items-baseline gap-2 font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent)] hover:underline"
            >
              <span className="text-xs font-bold text-[var(--accent)] tabular-nums">
                {idx + 1}.
              </span>
              <span>{heading.text}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
