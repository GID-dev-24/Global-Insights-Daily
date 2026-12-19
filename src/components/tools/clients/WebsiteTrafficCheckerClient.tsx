'use client';

import { useCallback, useRef, useState } from 'react';
import { ToolDataTable } from '@/components/tools/ToolDataTable';
import { ToolLoadingPanel } from '@/components/tools/ToolLoadingPanel';
import { ToolStatCard } from '@/components/tools/ToolStatCard';
import { downloadTextFile } from '@/components/tools/downloadFile';
import {
  OneTimeUsageNotice,
  formatToolCooldownNotice,
  useOneTimeToolUsage,
} from '@/components/tools/useOneTimeToolUsage';
import {
  GoogleRecaptcha,
  type GoogleRecaptchaHandle,
} from '@/components/ui/GoogleRecaptcha';
import { MAX_DA_PA_DOMAINS, parseDaPaDomainInput } from '@/lib/da-pa/domains';
import { buildTrafficCsv } from '@/lib/traffic/csv';
import type { TrafficCheckItem, TrafficCheckResponse } from '@/types/tools';

const STORAGE_KEY = 'website_traffic_checker_used';

function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return '—';
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatCompactCount(num: number): string {
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${Math.round(num / 1_000)}k`;
  return String(num);
}

function formatMonthLabel(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length >= 2) {
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    if (Number.isFinite(year) && Number.isFinite(month) && month >= 1 && month <= 12) {
      return new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit' }).format(
        new Date(Date.UTC(year, month - 1, 1)),
      );
    }
  }
  return dateStr;
}

export function WebsiteTrafficCheckerClient({
  sampleInputs,
}: {
  sampleInputs: string[];
}) {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [results, setResults] = useState<TrafficCheckItem[] | null>(null);
  const recaptchaRef = useRef<GoogleRecaptchaHandle>(null);
  const submittingRef = useRef(false);

  const { alreadyUsed, nextAvailableAt, checkUsedNow, markAsUsed } = useOneTimeToolUsage(
    STORAGE_KEY,
    { toolSlug: 'website-traffic-checker' },
  );

  const handleCaptchaTokenChange = useCallback((token: string | null) => {
    setCaptchaToken(token);
    if (token) {
      setError((prev) => (prev && prev.includes('reCAPTCHA') ? null : prev));
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;

    setError(null);
    setWarning(null);

    if (checkUsedNow()) {
      return;
    }

    const parsed = parseDaPaDomainInput(input, MAX_DA_PA_DOMAINS);
    if (parsed.valid.length === 0) {
      setError('Please enter at least one valid domain or website URL (for example, google.com).');
      setResults(null);
      return;
    }

    if (parsed.invalidLines.length > 0 || parsed.truncated) {
      const notes: string[] = [];
      if (parsed.invalidLines.length > 0) {
        notes.push(`Skipped ${parsed.invalidLines.length} invalid entry/entries.`);
      }
      if (parsed.truncated) {
        notes.push(`Processed the first ${MAX_DA_PA_DOMAINS} unique domains.`);
      }
      setWarning(notes.join(' '));
    }

    if (!captchaToken) {
      setError('Please complete the Google reCAPTCHA verification.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const response = await fetch('/api/traffic-check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          domains: parsed.valid,
          captchaToken,
        }),
      });

      if (!response.ok) {
        let message = 'Traffic check request failed.';
        try {
          const errData = (await response.json()) as {
            error?: string;
            code?: string;
            nextAvailableAt?: number | null;
          };
          if (errData?.code === 'tool_cooldown') {
            markAsUsed(errData.nextAvailableAt ?? undefined);
            return;
          }
          if (errData && typeof errData.error === 'string' && errData.error.trim()) {
            message = errData.error;
          }
        } catch {}
        throw new Error(message);
      }

      const data = (await response.json()) as TrafficCheckResponse & { nextAvailableAt?: number };
      if (!data || !Array.isArray(data.results)) {
        throw new Error('Unexpected response from server. Please try again.');
      }

      markAsUsed(data.nextAvailableAt);
      setResults(data.results);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to analyze website traffic. Please try again.',
      );
    } finally {
      submittingRef.current = false;
      setLoading(false);
      recaptchaRef.current?.reset();
      setCaptchaToken(null);
    }
  };

  const handleReset = () => {
    setInput('');
    setError(null);
    setWarning(null);
    if (checkUsedNow()) {
      return;
    }
    setResults(null);
    recaptchaRef.current?.reset();
    setCaptchaToken(null);
  };

  const handleExportCsv = () => {
    if (!results || results.length === 0) return;
    downloadTextFile('website-traffic-results.csv', buildTrafficCsv(results), 'text/csv;charset=utf-8;');
  };

  return (
    <div className="space-y-6">
      <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="traffic-urls"
                className="block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
              >
                Domains or URLs (Single or Bulk — One Per Line, Max {MAX_DA_PA_DOMAINS})
              </label>
              <button
                type="button"
                onClick={() => {
                  setInput(sampleInputs.join('\n'));
                  setError(null);
                }}
                disabled={alreadyUsed || loading}
                className="text-xs font-semibold text-[var(--accent)] hover:underline disabled:opacity-50"
              >
                Load Example Domains
              </button>
            </div>
            <textarea
              id="traffic-urls"
              name="urls"
              rows={5}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (error) setError(null);
              }}
              disabled={alreadyUsed}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'traffic-error' : undefined}
              placeholder=""
              className="w-full rounded-[2px] border border-[var(--border-strong)] bg-white p-3 font-mono text-[13px] text-[var(--ink-primary)] focus:border-[var(--accent)] disabled:bg-[var(--bg-subtle)] disabled:opacity-70"
            />
          </div>

          <GoogleRecaptcha
            ref={recaptchaRef}
            onTokenChange={handleCaptchaTokenChange}
            onExpired={() => setError('reCAPTCHA expired. Please verify again.')}
            onError={() => setError('reCAPTCHA failed to load. Please try again.')}
          />

          <OneTimeUsageNotice
            show={alreadyUsed}
            message={formatToolCooldownNotice('traffic check', nextAvailableAt)}
          />

          {error ? (
            <p id="traffic-error" role="alert" className="text-xs font-medium text-[var(--accent)]">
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
              disabled={loading || alreadyUsed}
              className="rounded-[2px] bg-[var(--accent)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {loading ? 'Analyzing Traffic…' : 'Check Traffic'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={loading}
              className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-60"
            >
              Reset
            </button>
          </div>
        </form>
      </section>

      {loading ? <ToolLoadingPanel message="Fetching Similarweb traffic estimates…" /> : null}

      {results && !loading ? (
        <div className="space-y-6" aria-label="Traffic estimate results">
          <div className="flex flex-wrap items-center justify-between gap-3 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:px-6">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                Traffic Results ({results.length})
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                All traffic values are estimated Similarweb data, not actual Google Analytics visits.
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

          {results.map((item) => {
            const channelList = [
              { label: 'Organic Search', value: item.trafficSources.organicSearch },
              { label: 'Paid Search', value: item.trafficSources.paidSearch },
              { label: 'Direct', value: item.trafficSources.direct },
              { label: 'Referral', value: item.trafficSources.referral },
              { label: 'Social', value: item.trafficSources.social },
              { label: 'Email', value: item.trafficSources.email },
              { label: 'AI Referrals', value: item.trafficSources.aiReferrals },
            ].filter((c): c is { label: string; value: number } => c.value !== null);

            const maxMonthly = item.estimatedMonthlyVisits.length
              ? Math.max(...item.estimatedMonthlyVisits.map((m) => m.visits), 1)
              : 1;

            return (
              <section
                key={item.domain}
                className="space-y-6 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                      {item.domain}
                    </h3>
                    {item.title ? (
                      <p className="text-sm font-medium text-[var(--ink-secondary)]">
                        {item.title}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-muted)]">
                      {item.category ? <span>Category: {item.category}</span> : null}
                      {item.snapshotDate ? <span>Snapshot: {item.snapshotDate}</span> : null}
                      {item.isDataFromGA ? <span>GA Connected</span> : null}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-[2px] border px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
                      item.dataAvailable
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {item.dataAvailable ? 'Estimated Data' : 'Traffic Data Unavailable'}
                  </span>
                </div>

                {!item.dataAvailable ? (
                  <div className="border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
                    <p className="font-bold">Traffic data unavailable</p>
                    <p className="mt-1">
                      Similarweb does not currently have enough measurable traffic data for{' '}
                      <span className="font-mono font-semibold">{item.domain}</span>. No estimated
                      visit or engagement figures are displayed.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Primary Metrics */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <ToolStatCard
                        label="Est. Monthly Visits"
                        value={item.visits !== null ? item.visits.toLocaleString('en-US') : '—'}
                        helper="Similarweb estimate"
                        accent
                        subtle
                      />
                      <ToolStatCard
                        label="Global Rank"
                        value={
                          item.globalRank !== null
                            ? `#${item.globalRank.toLocaleString('en-US')}`
                            : '—'
                        }
                        subtle
                      />
                      <ToolStatCard
                        label="Country Rank"
                        value={
                          item.countryRank?.Rank !== null && item.countryRank?.Rank !== undefined
                            ? `#${item.countryRank.Rank.toLocaleString('en-US')}`
                            : '—'
                        }
                        helper={
                          item.countryRank?.Country ||
                          item.countryRank?.CountryCode ||
                          undefined
                        }
                        subtle
                      />
                      <ToolStatCard
                        label="Category Rank"
                        value={
                          item.categoryRank !== null
                            ? `#${item.categoryRank.toLocaleString('en-US')}`
                            : '—'
                        }
                        helper={item.category ?? undefined}
                        subtle
                      />
                    </div>

                    {/* Engagement Metrics */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <ToolStatCard
                        label="Bounce Rate"
                        value={
                          item.bounceRatePercent !== null ? `${item.bounceRatePercent}%` : '—'
                        }
                        subtle
                      />
                      <ToolStatCard
                        label="Pages per Visit"
                        value={item.pagesPerVisit !== null ? item.pagesPerVisit.toFixed(2) : '—'}
                        subtle
                      />
                      <ToolStatCard
                        label="Avg. Visit Duration"
                        value={formatDuration(item.timeOnSiteSeconds)}
                        subtle
                      />
                    </div>

                    {/* 3-Month Estimated Monthly Visits Chart */}
                    {item.estimatedMonthlyVisits.length > 0 ? (
                      <div className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
                        <h4 className="mb-4 font-display text-sm font-bold text-[var(--ink-primary)]">
                          Estimated Monthly Visits ({item.estimatedMonthlyVisits.length}-Month Trend)
                        </h4>
                        <div
                          className="grid items-end gap-4 pt-2"
                          style={{
                            height: '180px',
                            gridTemplateColumns: `repeat(${item.estimatedMonthlyVisits.length}, minmax(0, 1fr))`,
                          }}
                        >
                          {item.estimatedMonthlyVisits.map((point) => {
                            const heightPct =
                              point.visits > 0
                                ? Math.max(12, Math.round((point.visits / maxMonthly) * 100))
                                : 4;
                            return (
                              <div
                                key={point.date}
                                className="flex h-full flex-col items-center justify-end gap-1.5"
                              >
                                <span className="text-[11px] font-bold text-[var(--ink-secondary)] tabular-nums">
                                  {formatCompactCount(point.visits)}
                                </span>
                                <div
                                  className="w-full max-w-[52px] rounded-t-[2px] bg-[var(--accent)]"
                                  style={{ height: `${heightPct}%` }}
                                  title={`${point.date}: ${point.visits.toLocaleString('en-US')}`}
                                />
                                <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                                  {formatMonthLabel(point.date)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    {/* Traffic Sources & Top Countries */}
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                      {channelList.length > 0 ? (
                        <div className="border border-[var(--border-hairline)] p-4">
                          <h4 className="mb-3 font-display text-sm font-bold text-[var(--ink-primary)]">
                            Traffic Analysis by Channel
                          </h4>
                          <ul className="space-y-3">
                            {channelList.map((src) => (
                              <li key={src.label} className="space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-semibold text-[var(--ink-primary)]">
                                    {src.label}
                                  </span>
                                  <span className="font-medium text-[var(--ink-secondary)] tabular-nums">
                                    {src.value}%
                                  </span>
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-[2px] bg-[var(--border-hairline)]">
                                  <div
                                    className="h-full bg-[var(--accent)]"
                                    style={{
                                      width: `${Math.max(0, Math.min(100, src.value))}%`,
                                    }}
                                  />
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}

                      {item.topCountryShares.length > 0 ? (
                        <div>
                          <h4 className="mb-3 font-display text-sm font-bold text-[var(--ink-primary)]">
                            Top Countries
                          </h4>
                          <ToolDataTable
                            caption="Top countries by traffic share"
                            headers={['Country', 'Traffic Share']}
                          >
                            {item.topCountryShares.map((country) => (
                              <tr
                                key={`${country.country}-${country.countryCode ?? ''}`}
                                className="hover:bg-[var(--bg-subtle)]"
                              >
                                <td className="px-3 py-2.5 font-medium text-[var(--ink-primary)]">
                                  {country.country}
                                  {country.countryCode ? ` (${country.countryCode})` : ''}
                                </td>
                                <td className="px-3 py-2.5 font-semibold text-[var(--accent)] tabular-nums">
                                  {country.sharePercent}%
                                </td>
                              </tr>
                            ))}
                          </ToolDataTable>
                        </div>
                      ) : null}
                    </div>

                    {/* Top Organic Keywords */}
                    {item.topKeywords.length > 0 ? (
                      <div>
                        <h4 className="mb-3 font-display text-sm font-bold text-[var(--ink-primary)]">
                          Top Organic Keywords
                        </h4>
                        <ToolDataTable
                          caption="Top organic keywords"
                          headers={['Keyword', 'Volume', 'CPC']}
                        >
                          {item.topKeywords.map((kw) => (
                            <tr key={kw.keyword} className="hover:bg-[var(--bg-subtle)]">
                              <td className="px-3 py-2.5 font-medium text-[var(--ink-primary)]">
                                {kw.keyword}
                              </td>
                              <td className="px-3 py-2.5 text-[var(--ink-secondary)] tabular-nums">
                                {kw.volume !== null ? kw.volume.toLocaleString('en-US') : '—'}
                              </td>
                              <td className="px-3 py-2.5 text-[var(--ink-secondary)] tabular-nums">
                                {kw.cpc !== null ? `$${kw.cpc.toFixed(2)}` : '—'}
                              </td>
                            </tr>
                          ))}
                        </ToolDataTable>
                      </div>
                    ) : null}
                  </>
                )}

                {/* AI Traffic (handled independently of dataAvailable) */}
                {item.aiTraffic && item.aiTraffic.available ? (
                  <div className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                        AI Traffic Referrals
                      </h4>
                      <div className="flex items-center gap-3 text-xs text-[var(--ink-secondary)]">
                        {item.aiTraffic.visits !== null ? (
                          <span>
                            Visits: {item.aiTraffic.visits.toLocaleString('en-US')}
                          </span>
                        ) : null}
                        {item.aiTraffic.sharePercent !== null ? (
                          <span>Share: {item.aiTraffic.sharePercent}%</span>
                        ) : null}
                      </div>
                    </div>
                    {item.aiTraffic.sources.length > 0 ? (
                      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {item.aiTraffic.sources.map((src) => (
                          <li
                            key={src.name}
                            className="flex items-center justify-between border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                          >
                            <span className="font-semibold text-[var(--ink-primary)]">
                              {src.name}
                            </span>
                            <span className="text-[var(--ink-secondary)] tabular-nums">
                              {src.visits !== null ? src.visits.toLocaleString('en-US') : '—'}
                              {src.sharePercent !== null ? ` (${src.sharePercent}%)` : ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
