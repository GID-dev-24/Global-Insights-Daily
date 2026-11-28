'use client';

import { useEffect, useRef, useState } from 'react';
import { ToolLoadingPanel } from '@/components/tools/ToolLoadingPanel';
import { downloadTextFile } from '@/components/tools/downloadFile';
import { CheckIcon, CopyLinkIcon } from '@/components/ui/icons';
import { generateDemoXmlSitemap } from '@/lib/tools/seoService';
import type { SitemapChangeFrequency, XmlSitemapResult } from '@/types/tools';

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
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<XmlSitemapResult | null>(null);
  const [copied, setCopied] = useState(false);

  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
    };
  }, []);

  const clearTimer = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setCopied(false);

    const preview = generateDemoXmlSitemap({
      websiteUrl,
      changeFrequency,
      priority,
      maxPages,
    });

    if (!preview) {
      setError('Please enter a valid website URL (for example, https://example.com).');
      setResult(null);
      return;
    }

    clearTimer();
    setResult(null);
    setProgress(25);

    let step = 25;
    intervalRef.current = window.setInterval(() => {
      step += 25;
      if (step >= 100) {
        clearTimer();
        setProgress(null);
        setResult(preview);
      } else {
        setProgress(step);
      }
    }, 120);
  };

  const handleReset = () => {
    clearTimer();
    setWebsiteUrl('');
    setChangeFrequency('weekly');
    setPriority('0.8');
    setMaxPages(25);
    setError(null);
    setProgress(null);
    setResult(null);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.xmlContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    if (!result) return;
    downloadTextFile('sitemap.xml', result.xmlContent, 'application/xml;charset=utf-8;');
  };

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
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'sitemap-error' : undefined}
              placeholder="https://example.com…"
              className="h-11 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3.5 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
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
                onChange={(e) =>
                  setChangeFrequency(e.target.value as SitemapChangeFrequency)
                }
                className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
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
                onChange={(e) => setPriority(e.target.value)}
                className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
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
                onChange={(e) => setMaxPages(Number(e.target.value))}
                className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
              >
                <option value={10}>10 pages</option>
                <option value={25}>25 pages</option>
                <option value={50}>50 pages</option>
                <option value={100}>100 pages</option>
              </select>
            </div>
          </div>

          {error ? (
            <p id="sitemap-error" role="alert" className="text-xs font-medium text-[var(--accent)]">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={progress !== null}
              className="rounded-[2px] bg-[var(--accent)] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {progress !== null ? 'Generating Sitemap…' : 'Generate Sitemap'}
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

      {progress !== null ? (
        <ToolLoadingPanel
          message="Formatting sample XML sitemap entries locally…"
          progress={progress}
        />
      ) : null}

      {result && progress === null ? (
        <section aria-label="Generated XML sitemap" className="space-y-4 border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                Sample XML Sitemap ({result.totalUrls} URLs)
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Generated locally for {result.normalizedUrl} using predefined sample paths (no live site crawl).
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
            <code>{result.xmlContent}</code>
          </pre>

          <span className="sr-only" aria-live="polite">
            {copied ? 'XML sitemap copied to clipboard.' : ''}
          </span>
        </section>
      ) : null}
    </div>
  );
}
