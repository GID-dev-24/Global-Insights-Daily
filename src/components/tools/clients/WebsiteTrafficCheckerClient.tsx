'use client';

import { useEffect, useRef, useState } from 'react';
import { ToolDataTable } from '@/components/tools/ToolDataTable';
import { ToolLoadingPanel } from '@/components/tools/ToolLoadingPanel';
import { ToolStatCard } from '@/components/tools/ToolStatCard';
import { normalizeWebsiteUrl, runDemoTrafficCheck } from '@/lib/tools/seoService';
import type { WebsiteTrafficReport } from '@/types/tools';

export function WebsiteTrafficCheckerClient({
  sampleInputs,
}: {
  sampleInputs: string[];
}) {
  const [urlInput, setUrlInput] = useState(sampleInputs[0] ?? 'https://example.com');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<WebsiteTrafficReport | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const parsed = normalizeWebsiteUrl(urlInput);
    if (!parsed) {
      setError('Please enter a valid website URL or domain (for example, https://example.com).');
      setReport(null);
      return;
    }

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setLoading(true);
    timerRef.current = window.setTimeout(() => {
      setReport(runDemoTrafficCheck(parsed));
      setLoading(false);
    }, 350);
  };

  const handleReset = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setUrlInput('');
    setError(null);
    setLoading(false);
    setReport(null);
  };

  const maxTrendVisitors = report
    ? Math.max(...report.monthlyTrend.map((point) => point.visitors), 1)
    : 1;

  return (
    <div className="space-y-6">
      <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="traffic-url"
                className="block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
              >
                Website URL
              </label>
              <button
                type="button"
                onClick={() => {
                  setUrlInput('https://example.com');
                  setError(null);
                }}
                className="text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                Use Sample Domain
              </button>
            </div>
            <input
              id="traffic-url"
              name="websiteUrl"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'traffic-error' : undefined}
              placeholder="https://example.com…"
              className="h-11 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3.5 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
            />
          </div>

          {error ? (
            <p id="traffic-error" role="alert" className="text-xs font-medium text-[var(--accent)]">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="rounded-[2px] bg-[var(--accent)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {loading ? 'Analyzing Traffic…' : 'Check Traffic'}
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

      {loading ? <ToolLoadingPanel message="Building deterministic traffic & audience profile…" /> : null}

      {report && !loading ? (
        <section aria-label="Traffic estimate results" className="space-y-6 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="border-b border-[var(--border-hairline)] pb-3">
            <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
              Estimated Traffic Overview: {report.domain}
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Deterministic demo estimates for evaluation — not live third-party analytics data.
            </p>
          </div>

          {/* Responsive Summary Statistics Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <ToolStatCard
              label="Est. Monthly Visitors"
              value={report.monthlyVisitors.toLocaleString('en-US')}
              helper={`${report.pagesPerVisit} pages / visit`}
              accent
            />
            <ToolStatCard
              label="Organic Traffic"
              value={report.organicTraffic.toLocaleString('en-US')}
              helper={`${Math.round((report.organicTraffic / report.monthlyVisitors) * 100)}% of total`}
            />
            <ToolStatCard
              label="Paid Traffic"
              value={report.paidTraffic.toLocaleString('en-US')}
              helper={`${Math.round((report.paidTraffic / report.monthlyVisitors) * 100)}% of total`}
            />
            <ToolStatCard
              label="Avg. Session / Bounce"
              value={report.avgSessionDuration}
              helper={`${report.bounceRatePercent}% bounce rate`}
            />
          </div>

          {/* 6-Month Traffic Trend Chart */}
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                Monthly Traffic Trend (6 Months — Demo)
              </h3>
              <div className="flex items-center gap-4 text-[11px] font-semibold text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 bg-[var(--accent)]" aria-hidden="true" />
                  Total Visitors
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 bg-[#1f2024]" aria-hidden="true" />
                  Organic Share
                </span>
              </div>
            </div>

            <div className="grid grid-cols-6 items-end gap-2 sm:gap-4 pt-2" style={{ height: '190px' }}>
              {report.monthlyTrend.map((point) => {
                const totalHeightPct = Math.max(16, Math.round((point.visitors / maxTrendVisitors) * 100));
                const organicHeightPct = Math.max(10, Math.round((point.organic / point.visitors) * 100));
                return (
                  <div key={point.month} className="flex h-full flex-col items-center justify-end gap-1.5">
                    <span className="text-[10px] font-bold text-[var(--ink-secondary)] tabular-nums">
                      {Math.round(point.visitors / 1000)}k
                    </span>
                    <div
                      className="relative flex w-full max-w-[44px] items-end overflow-hidden rounded-t-[2px] bg-[var(--accent)]"
                      style={{ height: `${totalHeightPct}%` }}
                      title={`${point.month}: ${point.visitors.toLocaleString('en-US')} total (${point.organic.toLocaleString('en-US')} organic)`}
                    >
                      <div
                        className="w-full bg-[#1f2024]/75"
                        style={{ height: `${organicHeightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                      {point.month}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Traffic Sources & Top Countries */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="border border-[var(--border-hairline)] p-4">
              <h3 className="mb-3 font-display text-sm font-bold text-[var(--ink-primary)]">
                Traffic Sources
              </h3>
              <ul className="space-y-3">
                {report.trafficSources.map((src) => (
                  <li key={src.source} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ink-primary)]">{src.source}</span>
                      <span className="font-medium text-[var(--ink-secondary)] tabular-nums">
                        {src.percentage}% ({src.visitors.toLocaleString('en-US')})
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-[2px] bg-[var(--border-hairline)]">
                      <div
                        className="h-full bg-[var(--accent)]"
                        style={{ width: `${src.percentage}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-3 font-display text-sm font-bold text-[var(--ink-primary)]">
                Top Countries
              </h3>
              <ToolDataTable
                caption="Estimated visitors by country"
                headers={['Country', 'Share', 'Est. Visitors']}
              >
                {report.topCountries.map((country) => (
                  <tr key={country.country} className="hover:bg-[var(--bg-subtle)]">
                    <td className="px-3 py-2.5 font-medium text-[var(--ink-primary)]">
                      {country.country}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[var(--accent)] tabular-nums">
                      {country.share}%
                    </td>
                    <td className="px-3 py-2.5 text-[var(--ink-secondary)] tabular-nums">
                      {country.visitors.toLocaleString('en-US')}
                    </td>
                  </tr>
                ))}
              </ToolDataTable>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
