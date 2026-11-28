'use client';

import { useEffect, useRef, useState } from 'react';
import { ToolDataTable } from '@/components/tools/ToolDataTable';
import { ToolLoadingPanel } from '@/components/tools/ToolLoadingPanel';
import { ToolStatCard } from '@/components/tools/ToolStatCard';
import { downloadTextFile } from '@/components/tools/downloadFile';
import {
  buildGoogleIndexCsv,
  parseMultiUrlInput,
  runDemoGoogleIndexCheck,
} from '@/lib/tools/seoService';
import type { GoogleIndexReport } from '@/types/tools';

export function GoogleIndexCheckerClient({
  sampleInputs,
}: {
  sampleInputs: string[];
}) {
  const [input, setInput] = useState(sampleInputs.join('\n'));
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<GoogleIndexReport | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setWarning(null);

    const parsed = parseMultiUrlInput(input, 25);
    if (parsed.valid.length === 0) {
      setError('Please enter at least one valid page URL (for example, https://example.com/article).');
      setReport(null);
      return;
    }

    if (parsed.invalidLines.length > 0 || parsed.truncated) {
      const notes: string[] = [];
      if (parsed.invalidLines.length > 0) {
        notes.push(`Skipped ${parsed.invalidLines.length} invalid line(s).`);
      }
      if (parsed.truncated) {
        notes.push('Checked the first 25 unique URLs.');
      }
      setWarning(notes.join(' '));
    }

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setLoading(true);
    timerRef.current = window.setTimeout(() => {
      setReport(runDemoGoogleIndexCheck(parsed.valid));
      setLoading(false);
    }, 350);
  };

  const handleReset = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setInput('');
    setError(null);
    setWarning(null);
    setLoading(false);
    setReport(null);
  };

  const handleExportCsv = () => {
    if (!report || report.rows.length === 0) return;
    downloadTextFile(
      'google-index-demo-report.csv',
      buildGoogleIndexCsv(report.rows),
      'text/csv;charset=utf-8;',
    );
  };

  return (
    <div className="space-y-6">
      <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="index-urls"
              className="block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
            >
              URLs to Check (One Per Line, Max 25)
            </label>
            <button
              type="button"
              onClick={() => {
                setInput(sampleInputs.join('\n'));
                setError(null);
              }}
              className="text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              Load Sample URLs
            </button>
          </div>

          <textarea
            id="index-urls"
            name="urls"
            rows={5}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'index-error' : undefined}
            placeholder="https://example.com/&#10;https://example.com/about-us…"
            className="w-full rounded-[2px] border border-[var(--border-strong)] bg-white p-3 font-mono text-[13px] text-[var(--ink-primary)] focus:border-[var(--accent)]"
          />

          {error ? (
            <p id="index-error" role="alert" className="text-xs font-medium text-[var(--accent)]">
              {error}
            </p>
          ) : null}

          {warning ? (
            <p className="border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              {warning}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="rounded-[2px] bg-[var(--accent)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {loading ? 'Checking Index Status…' : 'Check Index Status'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Reset
            </button>
          </div>
        </form>
      </section>

      {loading ? <ToolLoadingPanel message="Running simulated index status verification…" /> : null}

      {report && !loading ? (
        <section aria-label="Index check results" className="space-y-5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                Index Status Summary
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Simulated demonstration results — does not query live Google Search servers.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Export CSV
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <ToolStatCard label="Total URLs Checked" value={report.summary.total} />
            <ToolStatCard label="Simulated Indexed" value={report.summary.indexed} />
            <ToolStatCard
              label="Simulated Not Indexed"
              value={report.summary.notIndexed}
              accent={report.summary.notIndexed > 0}
            />
          </div>

          <ToolDataTable
            caption="Simulated Google Index Status per URL"
            headers={['URL', 'Host Domain', 'Simulated Status']}
          >
            {report.rows.map((row) => (
              <tr key={row.id} className="hover:bg-[var(--bg-subtle)]">
                <td className="px-3.5 py-3 font-mono text-xs text-[var(--ink-primary)] break-all">
                  {row.url}
                </td>
                <td className="px-3.5 py-3 text-xs text-[var(--ink-secondary)]">
                  {row.domain}
                </td>
                <td className="px-3.5 py-3">
                  <span
                    className={`inline-block rounded-[2px] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
                      row.status === 'Indexed'
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-red-50 text-[var(--accent)]'
                    }`}
                  >
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </ToolDataTable>
        </section>
      ) : null}
    </div>
  );
}
