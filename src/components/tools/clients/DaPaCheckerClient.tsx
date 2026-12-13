'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ToolDataTable } from '@/components/tools/ToolDataTable';
import { ToolLoadingPanel } from '@/components/tools/ToolLoadingPanel';
import { downloadTextFile } from '@/components/tools/downloadFile';
import {
  GoogleRecaptcha,
  type GoogleRecaptchaHandle,
} from '@/components/ui/GoogleRecaptcha';
import { MAX_DA_PA_DOMAINS, parseDaPaDomainInput } from '@/lib/da-pa/domains';
import type { DaPaCheckResponse, DaPaMetricItem } from '@/types/tools';

const STORAGE_KEY = 'da_pa_checker_used';

function hasAlreadyUsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.localStorage.getItem(STORAGE_KEY) === 'true' ||
      window.sessionStorage.getItem(STORAGE_KEY) === 'true'
    );
  } catch {
    return false;
  }
}

function markAsUsed(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, 'true');
  } catch {}
  try {
    window.sessionStorage.setItem(STORAGE_KEY, 'true');
  } catch {}
}

interface DaPaCheckerClientProps {
  sampleInputs: string[];
}

function escapeCsvValue(value: string | number | null): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildDaPaMetricsCsv(rows: DaPaMetricItem[]): string {
  const header = [
    'Domain',
    'Domain Authority',
    'Page Authority',
    'Linking Root Domains',
    'Ranking Keywords',
    'Spam Score %',
    'Link',
  ];
  const lines = rows.map((row) =>
    [
      row.domain,
      row.domain_authority,
      row.home_page_authority,
      row.linking_root_domains,
      row.ranking_keywords,
      row.spam_score !== null ? `${row.spam_score}%` : '',
      row.link ?? '',
    ]
      .map(escapeCsvValue)
      .join(','),
  );
  return [header.map(escapeCsvValue).join(','), ...lines].join('\n');
}

function formatMetricNumber(value: number | null): string {
  return value === null ? '—' : value.toLocaleString('en-US');
}

export function DaPaCheckerClient({ sampleInputs }: DaPaCheckerClientProps) {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [alreadyUsed, setAlreadyUsed] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [results, setResults] = useState<DaPaMetricItem[] | null>(null);
  const recaptchaRef = useRef<GoogleRecaptchaHandle>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAlreadyUsed(hasAlreadyUsed());
  }, []);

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

    if (alreadyUsed || hasAlreadyUsed()) {
      setAlreadyUsed(true);
      return;
    }

    const parsed = parseDaPaDomainInput(input, MAX_DA_PA_DOMAINS);
    if (parsed.valid.length === 0) {
      setError('Please enter at least one valid domain or website URL (for example, example.com).');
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
      const response = await fetch('/api/da-pa-check', {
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
        let message = 'DA/PA check request failed.';
        try {
          const errData = (await response.json()) as { error?: string };
          if (errData && typeof errData.error === 'string' && errData.error.trim()) {
            message = errData.error;
          }
        } catch {}
        throw new Error(message);
      }

      const data = (await response.json()) as DaPaCheckResponse;
      if (!data || !Array.isArray(data.results)) {
        throw new Error('Unexpected response from server. Please try again.');
      }

      markAsUsed();
      setAlreadyUsed(true);
      setResults(data.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check DA/PA metrics. Please try again.');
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

    if (alreadyUsed || hasAlreadyUsed()) {
      setAlreadyUsed(true);
      return;
    }
    setResults(null);
    recaptchaRef.current?.reset();
    setCaptchaToken(null);
  };

  const handleExportCsv = () => {
    if (!results || results.length === 0) return;
    downloadTextFile('da-pa-results.csv', buildDaPaMetricsCsv(results), 'text/csv;charset=utf-8;');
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
            id="dapa-urls"
            name="urls"
            rows={5}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (error) setError(null);
            }}
            disabled={alreadyUsed}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'dapa-error' : undefined}
            placeholder=""
            className="w-full rounded-[2px] border border-[var(--border-strong)] bg-white p-3 font-mono text-[13px] text-[var(--ink-primary)] focus:border-[var(--accent)] disabled:bg-[var(--bg-subtle)] disabled:opacity-70"
          />

          <GoogleRecaptcha
            ref={recaptchaRef}
            onTokenChange={handleCaptchaTokenChange}
            onExpired={() => setError('reCAPTCHA expired. Please verify again.')}
            onError={() => setError('reCAPTCHA failed to load. Please try again.')}
          />

          {alreadyUsed ? (
            <p role="status" className="text-xs font-medium text-[var(--ink-secondary)]">
              You have already used your free DA/PA check.
            </p>
          ) : null}

          {error ? (
            <p id="dapa-error" role="alert" className="text-xs font-medium text-[var(--accent)]">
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
              {loading ? 'Checking Authority…' : 'Check Authority'}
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

      {loading ? <ToolLoadingPanel message="Evaluating authority & link metrics…" /> : null}

      {results && !loading ? (
        <section
          aria-label="Authority check results"
          className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                Authority Results ({results.length})
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Domain Authority, Page Authority, Linking Root Domains, Ranking Keywords, and Spam Score.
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
            caption="Domain Authority, Page Authority, Linking Root Domains, Ranking Keywords, and Spam Score"
            headers={[
              'Domain',
              'Domain Authority',
              'Page Authority',
              'Linking Root Domains',
              'Ranking Keywords',
              'Spam Score',
            ]}
          >
            {results.map((row) => (
              <tr key={row.domain} className="hover:bg-[var(--bg-subtle)]">
                <td className="px-3.5 py-3">
                  <p className="font-semibold text-[var(--ink-primary)]">{row.domain}</p>
                  {row.link ? (
                    <a
                      href={row.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block max-w-[240px] truncate text-[11px] text-[var(--accent)] hover:underline"
                    >
                      {row.link}
                    </a>
                  ) : null}
                </td>
                <td className="px-3.5 py-3 tabular-nums">
                  {row.domain_authority !== null ? (
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-extrabold text-[var(--ink-primary)]">
                        {row.domain_authority}
                      </span>
                      <div className="h-1.5 w-16 overflow-hidden rounded-[2px] bg-[var(--border-hairline)]">
                        <div
                          className="h-full bg-[var(--accent)]"
                          style={{
                            width: `${Math.max(0, Math.min(100, row.domain_authority))}%`,
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-[var(--ink-muted)]">—</span>
                  )}
                </td>
                <td className="px-3.5 py-3 font-display text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                  {row.home_page_authority !== null ? row.home_page_authority : '—'}
                </td>
                <td className="px-3.5 py-3 font-semibold text-[var(--ink-secondary)] tabular-nums">
                  {formatMetricNumber(row.linking_root_domains)}
                </td>
                <td className="px-3.5 py-3 font-semibold text-[var(--ink-secondary)] tabular-nums">
                  {formatMetricNumber(row.ranking_keywords)}
                </td>
                <td className="px-3.5 py-3 tabular-nums">
                  {row.spam_score !== null ? (
                    <span
                      className={`inline-block rounded-[2px] px-2 py-0.5 text-xs font-bold ${
                        row.spam_score <= 4
                          ? 'bg-emerald-50 text-emerald-800'
                          : row.spam_score <= 9
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-red-50 text-[var(--accent)]'
                      }`}
                    >
                      {row.spam_score}%
                    </span>
                  ) : (
                    <span className="text-xs text-[var(--ink-muted)]">—</span>
                  )}
                </td>
              </tr>
            ))}
          </ToolDataTable>
        </section>
      ) : null}
    </div>
  );
}
