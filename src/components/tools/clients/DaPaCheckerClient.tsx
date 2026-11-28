'use client';

import { useEffect, useRef, useState } from 'react';
import { ToolDataTable } from '@/components/tools/ToolDataTable';
import { ToolLoadingPanel } from '@/components/tools/ToolLoadingPanel';
import { downloadTextFile } from '@/components/tools/downloadFile';
import {
  buildDaPaCsv,
  parseMultiUrlInput,
  runDemoDaPaCheck,
} from '@/lib/tools/seoService';
import type { DaPaResultRow } from '@/types/tools';

interface DaPaCheckerClientProps {
  sampleInputs: string[];
}

export function DaPaCheckerClient({ sampleInputs }: DaPaCheckerClientProps) {
  const [input, setInput] = useState(sampleInputs.join('\n'));
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<DaPaResultRow[] | null>(null);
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

    const parsed = parseMultiUrlInput(input, 20);
    if (parsed.valid.length === 0) {
      setError('Please enter at least one valid website URL (for example, https://example.com).');
      setResults(null);
      return;
    }

    if (parsed.invalidLines.length > 0 || parsed.truncated) {
      const notes: string[] = [];
      if (parsed.invalidLines.length > 0) {
        notes.push(`Skipped ${parsed.invalidLines.length} invalid line(s).`);
      }
      if (parsed.truncated) {
        notes.push('Processed the first 20 unique URLs.');
      }
      setWarning(notes.join(' '));
    }

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setLoading(true);
    timerRef.current = window.setTimeout(() => {
      setResults(runDemoDaPaCheck(parsed.valid));
      setLoading(false);
    }, 350);
  };

  const handleReset = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setInput('');
    setError(null);
    setWarning(null);
    setLoading(false);
    setResults(null);
  };

  const handleExportCsv = () => {
    if (!results || results.length === 0) return;
    downloadTextFile('da-pa-demo-results.csv', buildDaPaCsv(results), 'text/csv;charset=utf-8;');
  };

  return (
    <div className="space-y-6">
      <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="dapa-urls"
              className="block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
            >
              Website URLs (Single or Bulk — One Per Line, Max 20)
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
            id="dapa-urls"
            name="urls"
            rows={5}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'dapa-error' : undefined}
            placeholder="https://example.com&#10;https://another-domain.org/guide…"
            className="w-full rounded-[2px] border border-[var(--border-strong)] bg-white p-3 font-mono text-[13px] text-[var(--ink-primary)] focus:border-[var(--accent)]"
          />

          {error ? (
            <p id="dapa-error" role="alert" className="text-xs font-medium text-[var(--accent)]">
              {error}
            </p>
          ) : null}

          {warning ? (
            <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2">
              {warning}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="rounded-[2px] bg-[var(--accent)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {loading ? 'Checking Authority…' : 'Check Authority'}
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

      {loading ? <ToolLoadingPanel message="Calculating simulated authority & link metrics…" /> : null}

      {results && !loading ? (
        <section aria-label="Authority check results" className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                Authority Results ({results.length})
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Simulated demo data generated deterministically — not live third-party SEO scores.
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

          <ToolDataTable
            caption="Simulated Domain Authority, Page Authority, Spam Score, and Referring Domains"
            headers={['Domain', 'Domain Authority', 'Page Authority', 'Spam Score', 'Referring Domains']}
          >
            {results.map((row) => (
              <tr key={row.id} className="hover:bg-[var(--bg-subtle)]">
                <td className="px-3.5 py-3">
                  <p className="font-semibold text-[var(--ink-primary)]">{row.domain}</p>
                  <p className="max-w-[240px] truncate text-[11px] text-[var(--ink-muted)]">
                    {row.normalizedUrl}
                  </p>
                </td>
                <td className="px-3.5 py-3 tabular-nums">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-extrabold text-[var(--ink-primary)]">
                      {row.domainAuthority}
                    </span>
                    <div className="h-1.5 w-16 overflow-hidden rounded-[2px] bg-[var(--border-hairline)]">
                      <div
                        className="h-full bg-[var(--accent)]"
                        style={{ width: `${row.domainAuthority}%` }}
                      />
                    </div>
                  </div>
                </td>
                <td className="px-3.5 py-3 font-display text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                  {row.pageAuthority}
                </td>
                <td className="px-3.5 py-3 tabular-nums">
                  <span
                    className={`inline-block rounded-[2px] px-2 py-0.5 text-xs font-bold ${
                      row.spamScore <= 4
                        ? 'bg-emerald-50 text-emerald-800'
                        : row.spamScore <= 9
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-red-50 text-[var(--accent)]'
                    }`}
                  >
                    {row.spamScore}%
                  </span>
                </td>
                <td className="px-3.5 py-3 font-semibold text-[var(--ink-secondary)] tabular-nums">
                  {row.referringDomains.toLocaleString('en-US')}
                </td>
              </tr>
            ))}
          </ToolDataTable>
        </section>
      ) : null}
    </div>
  );
}
