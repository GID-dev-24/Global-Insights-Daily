export function ToolDataTable({
  caption,
  headers,
  children,
}: {
  caption: string;
  headers: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <table className="w-full min-w-[540px] border-collapse text-left text-[13px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
            {headers.map((header) => (
              <th
                key={header}
                scope="col"
                className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-hairline)]">{children}</tbody>
      </table>
    </div>
  );
}
