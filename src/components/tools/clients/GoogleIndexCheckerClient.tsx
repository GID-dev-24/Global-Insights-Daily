'use client';

import ReCAPTCHA from 'react-google-recaptcha';
import { useEffect, useRef, useState } from 'react';
import { ToolLoadingPanel } from '@/components/tools/ToolLoadingPanel';
import { ToolStatCard } from '@/components/tools/ToolStatCard';
import { validateIndexCheckerUrl } from '@/lib/index-checker/url';
import type { BrightDataCheckResult } from '@/types/tools';

const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
const STORAGE_KEY = 'google_index_checker_used';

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

function isValidCheckResult(data: unknown): data is BrightDataCheckResult {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Record<string, unknown>;
  return typeof candidate.indexed === 'boolean' && Array.isArray(candidate.results);
}

function getCheckedDomain(checkedUrl: string): string {
  try {
    return new URL(checkedUrl).hostname.replace(/^www\./i, '');
  } catch {
    return checkedUrl;
  }
}

export function GoogleIndexCheckerClient({ sampleInputs }: { sampleInputs: string[] }) {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [alreadyUsed, setAlreadyUsed] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [result, setResult] = useState<BrightDataCheckResult | null>(null);
  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAlreadyUsed(hasAlreadyUsed());
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;

    setError(null);

    if (alreadyUsed || hasAlreadyUsed()) {
      setAlreadyUsed(true);
      return;
    }

    const { normalizedUrl, error: urlError } = validateIndexCheckerUrl(input);
    if (urlError || !normalizedUrl) {
      setError(urlError ?? 'Please enter a website URL.');
      return;
    }

    if (!captchaToken) {
      setError('Please complete the Google reCAPTCHA verification.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const response = await fetch('/api/index-check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: normalizedUrl,
          captchaToken,
        }),
      });

      if (!response.ok) {
        let message = 'Index check request failed';
        try {
          const data = (await response.json()) as { error?: string };
          if (data && typeof data.error === 'string' && data.error.trim()) {
            message = data.error;
          }
        } catch {}
        throw new Error(message);
      }

      let data: unknown;
      try {
        data = await response.json();
      } catch {
        throw new Error('Unexpected response from server. Please try again.');
      }

      if (!isValidCheckResult(data)) {
        throw new Error('Unexpected response from server. Please try again.');
      }

      markAsUsed();
      setAlreadyUsed(true);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error. Please try again.');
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
    setResult(null);
    recaptchaRef.current?.reset();
    setCaptchaToken(null);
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
              URL to Check (One Per Line, Max 25)
            </label>
            <button
              type="button"
              onClick={() => setInput(sampleInputs[0] ?? '')}
              disabled={alreadyUsed || loading}
              className="text-xs font-semibold text-[var(--accent)] hover:underline disabled:opacity-50"
            >
              Load Example URL
            </button>
          </div>

          <textarea
            id="index-urls"
            name="urls"
            rows={5}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder=""
            disabled={alreadyUsed}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'index-error' : undefined}
            className="w-full rounded-[2px] border border-[var(--border-strong)] bg-white p-3 font-mono text-[13px] text-[var(--ink-primary)] focus:border-[var(--accent)] disabled:bg-[var(--bg-subtle)] disabled:opacity-70"
          />

          {siteKey ? (
            <div className="my-5 flex justify-center">
              <ReCAPTCHA
                ref={recaptchaRef}
                sitekey={siteKey}
                onChange={(token) => {
                  setCaptchaToken(token);
                  if (error) setError(null);
                }}
                onExpired={() => {
                  setCaptchaToken(null);
                  setError('reCAPTCHA expired. Please verify again.');
                }}
                onErrored={() => {
                  setCaptchaToken(null);
                  setError('reCAPTCHA failed to load. Please try again.');
                }}
              />
            </div>
          ) : (
            <p className="text-sm text-red-600">
              Google reCAPTCHA site key is missing. Please configure NEXT_PUBLIC_RECAPTCHA_SITE_KEY.
            </p>
          )}

          {alreadyUsed ? (
            <p role="status" className="text-xs font-medium text-[var(--ink-secondary)]">
              You have already used your free index check.
            </p>
          ) : null}

          {error ? (
            <p id="index-error" role="alert" className="text-xs font-medium text-[var(--accent)]">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={loading || alreadyUsed}
              className="rounded-[2px] bg-[var(--accent)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {loading ? 'Checking...' : 'Check Index'}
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

      {loading ? <ToolLoadingPanel message="Checking index status…" /> : null}

      {result && !loading ? (
        <section
          aria-label="Index check result"
          className="space-y-5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                Index Check Result
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Query: <span className="font-mono text-[var(--ink-secondary)]">{result.query}</span>
              </p>
            </div>
            <span
              className={`inline-flex items-center rounded-[2px] border px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
                result.indexed
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {result.indexed ? 'Indexed' : 'Not Indexed'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <ToolStatCard
              label="Index Status"
              value={result.indexed ? 'Indexed' : 'Not Indexed'}
              accent={result.indexed}
              subtle
            />
            <ToolStatCard
              label="Indexed Results"
              value={result.count}
              helper={
                result.count > result.results.length
                  ? `Showing top ${result.results.length}`
                  : 'Google SERP matches'
              }
              subtle
            />
            <ToolStatCard
              label="Checked Domain"
              value={getCheckedDomain(result.checkedUrl)}
              helper={result.checkedUrl}
              subtle
            />
          </div>

          {result.results.length > 0 ? (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
                Indexed Pages Found in Google Search
              </h3>
              <ol className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)]">
                {result.results.map((r, i) => (
                  <li key={`${r.rank}-${i}`} className="bg-[var(--bg-surface)] p-4">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-[2px] bg-[var(--bg-subtle)] px-1.5 font-mono text-[11px] font-bold text-[var(--ink-secondary)]">
                        #{r.rank}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        {r.link ? (
                          <a
                            href={r.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block font-display text-[15px] font-bold leading-snug text-[var(--accent)] hover:underline"
                          >
                            {r.title}
                          </a>
                        ) : (
                          <p className="font-display text-[15px] font-bold leading-snug text-[var(--ink-primary)]">
                            {r.title}
                          </p>
                        )}
                        <p className="truncate font-mono text-xs text-[var(--ink-muted)]">
                          {r.displayUrl}
                        </p>
                        {r.description ? (
                          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                            {r.description}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
              No matching pages were returned for <span className="font-mono">{result.query}</span> in Google search results at check time.
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
