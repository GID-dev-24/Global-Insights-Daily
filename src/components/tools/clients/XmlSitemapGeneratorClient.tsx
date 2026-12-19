'use client';

import { useEffect, useRef, useState } from 'react';
import { ToolLoadingPanel } from '@/components/tools/ToolLoadingPanel';
import { downloadTextFile } from '@/components/tools/downloadFile';
import {
  OneTimeUsageNotice,
  formatToolCooldownNotice,
  useOneTimeToolUsage,
} from '@/components/tools/useOneTimeToolUsage';
import { CheckIcon, CopyLinkIcon } from '@/components/ui/icons';
import type { SitemapChangeFrequency } from '@/types/tools';

const STORAGE_KEY = 'xml_sitemap_generator_used';

type SitemapSource = 'sitemap' | 'sitemap-index' | 'crawl' | 'none';

interface SitemapApiResponse {
  xml: string;
  urls: string[];
  count: number;
  source: SitemapSource;
  sitemapSource: string | null;
  robotsUrl: string;
  warnings: string[];
  nextAvailableAt?: number;
}

interface SitemapApiError {
  error: string;
  code?: string;
  message: string;
  nextAvailableAt?: number | null;
  source?: SitemapSource;
  warnings?: string[];
}

export function XmlSitemapGeneratorClient({
  sampleInputs,
}: {
  sampleInputs: string[];
}) {
  const [websiteUrl, setWebsiteUrl] = useState(sampleInputs[0] ?? 'https://example.com');
  const [changeFrequency, setChangeFrequency] = useState<SitemapChangeFrequency>('weekly');
  const [priority, setPriority] = useState('0.8');
  const [maxPages, setMaxPages] = useState(25);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    xml: string;
    count: number;
    source: SitemapSource;
    sitemapSource: string | null;
    normalizedUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const controllerRef = useRef<AbortController | null>(null);
  const { alreadyUsed, nextAvailableAt, checkUsedNow, markAsUsed } = useOneTimeToolUsage(
    STORAGE_KEY,
    { toolSlug: 'xml-sitemap-generator' },
  );

  useEffect(() => {
    return () => {
      if (controllerRef.current !== null) {
        controllerRef.current.abort();
      }
    };
  }, []);

  const cancelRequest = () => {
    if (controllerRef.current !== null) {
      controllerRef.current.abort();
      controllerRef.current = null;
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (checkUsedNow()) {
      return;
    }
    setError(null);
    setWarnings([]);
    setResult(null);
    setCopied(false);
    cancelRequest();

    const controller = new AbortController();
    controllerRef.current = controller;

    setLoading(true);

    try {
      const response = await fetch('/api/tools/sitemap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          websiteUrl,
          maxPages,
          changeFrequency,
          priority,
        }),
      });

      if (controller.signal.aborted) return;

      const data = (await response.json()) as
        | SitemapApiResponse
        | SitemapApiError;

      if (!response.ok) {
        const errorData = data as SitemapApiError;
        if (errorData.code === 'tool_cooldown') {
          markAsUsed(errorData.nextAvailableAt ?? undefined);
          setLoading(false);
          return;
        }
        if (errorData.error === 'no_urls') {
          setError(errorData.message);
          setWarnings(errorData.warnings ?? []);
        } else if (
          errorData.error === 'invalid_url' ||
          errorData.error === 'blocked_url'
        ) {
          setError(errorData.message);
        } else if (errorData.error === 'timeout') {
          setError('The sitemap generation request timed out. Please try again.');
        } else if (errorData.error === 'rate_limited') {
          setError('Too many requests. Please wait a moment and try again.');
        } else {
          setError(
            errorData.message || 'Unable to generate sitemap. Please try again later.',
          );
        }
        setLoading(false);
        return;
      }

      if (!('xml' in data) || !data.xml) {
        setError('No sitemap content was returned.');
        setLoading(false);
        return;
      }

      const responseData = data as SitemapApiResponse;
      let normalizedUrl = websiteUrl;
      try {
        normalizedUrl = new URL(websiteUrl).origin;
      } catch {
        // Preserve raw URL fallback when bare domain was normalized server-side
      }
      markAsUsed(responseData.nextAvailableAt);
      setResult({
        xml: responseData.xml,
        count: responseData.count,
        source: responseData.source,
        sitemapSource: responseData.sitemapSource,
        normalizedUrl,
      });
      setWarnings(responseData.warnings ?? []);
    } catch {
      if (controller.signal.aborted) return;
      setError('Unable to connect to the sitemap service. Please try again later.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        controllerRef.current = null;
      }
    }
  };

  const handleReset = () => {
    cancelRequest();
    setWebsiteUrl('');
    setChangeFrequency('weekly');
    setPriority('0.8');
    setMaxPages(25);
    setError(null);
    setWarnings([]);
    setLoading(false);
    setCopied(false);
    if (checkUsedNow()) {
      return;
    }
    setResult(null);
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.xml);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    if (!result) return;
    downloadTextFile('sitemap.xml', result.xml, 'application/xml;charset=utf-8;');
  };

  const sourceLabel = (() => {
    switch (result?.source) {
      case 'sitemap':
        return 'Discovered from existing sitemap';
      case 'sitemap-index':
        return 'Discovered from sitemap index';
      case 'crawl':
        return 'Discovered by crawling internal links';
      default:
        return 'No URLs discovered';
    }
  })();

  return (
    <div className="space-y-6">
      <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="sitemap-url"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
            >
              Website URL
            </label>
            <input
              id="sitemap-url"
              name="websiteUrl"
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              disabled={alreadyUsed}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'sitemap-error' : undefined}
              placeholder="https://example.com…"
              className="h-11 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3.5 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)] disabled:bg-[var(--bg-subtle)] disabled:opacity-70"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="sitemap-freq"
                className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
              >
                Change Frequency
              </label>
              <select
                id="sitemap-freq"
                value={changeFrequency}
                disabled={alreadyUsed}
                onChange={(e) =>
                  setChangeFrequency(e.target.value as SitemapChangeFrequency)
                }
                className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)] disabled:bg-[var(--bg-subtle)] disabled:opacity-70"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sitemap-priority"
                className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
              >
                Default Priority
              </label>
              <select
                id="sitemap-priority"
                value={priority}
                disabled={alreadyUsed}
                onChange={(e) => setPriority(e.target.value)}
                className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)] disabled:bg-[var(--bg-subtle)] disabled:opacity-70"
              >
                <option value="1.0">1.0 (Highest)</option>
                <option value="0.8">0.8 (Standard)</option>
                <option value="0.6">0.6 (Moderate)</option>
                <option value="0.5">0.5 (Archive)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sitemap-max"
                className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
              >
                Maximum Pages
              </label>
              <select
                id="sitemap-max"
                value={maxPages}
                disabled={alreadyUsed}
                onChange={(e) => setMaxPages(Number(e.target.value))}
                className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)] disabled:bg-[var(--bg-subtle)] disabled:opacity-70"
              >
                <option value={10}>10 pages</option>
                <option value={25}>25 pages</option>
                <option value={50}>50 pages</option>
                <option value={100}>100 pages</option>
              </select>
            </div>
          </div>

          <OneTimeUsageNotice
            show={alreadyUsed}
            message={formatToolCooldownNotice('XML sitemap generator', nextAvailableAt)}
          />

          {error ? (
            <p id="sitemap-error" role="alert" className="text-xs font-medium text-[var(--accent)]">
              {error}
            </p>
          ) : null}

          {warnings.length > 0 && !error ? (
            <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2">
              {warnings.join(' ')}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={loading || alreadyUsed}
              className="rounded-[2px] bg-[var(--accent)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {loading ? 'Generating Sitemap…' : 'Generate Sitemap'}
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

      {loading ? (
        <ToolLoadingPanel message="Discovering pages and generating XML sitemap…" />
      ) : null}

      {result && !loading ? (
        <section aria-label="Generated XML sitemap" className="space-y-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                XML Sitemap ({result.count} URLs)
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                {sourceLabel} for {result.normalizedUrl}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {copied ? (
                  <>
                    <CheckIcon className="h-3.5 w-3.5 text-emerald-700" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <CopyLinkIcon className="h-3.5 w-3.5" />
                    <span>Copy XML</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="rounded-[2px] bg-[var(--accent)] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
              >
                Download XML
              </button>
            </div>
          </div>

          <pre className="max-h-[380px] overflow-auto border border-[var(--border-hairline)] bg-[#1f2024] p-4 font-mono text-xs leading-relaxed text-neutral-100">
            <code>{result.xml}</code>
          </pre>

          <span className="sr-only" aria-live="polite">
            {copied ? 'XML sitemap copied to clipboard.' : ''}
          </span>
        </section>
      ) : null}
    </div>
  );
}
