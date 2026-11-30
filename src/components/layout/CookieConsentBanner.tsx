'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';

const STORAGE_KEY = 'gid_privacy_preferences_v1';
const STORAGE_CHANGE_EVENT = 'gid-consent-change';

interface ConsentState {
  essential: true;
  advertisingConsentReady: boolean;
  acknowledgedAt: string;
}

function subscribeConsentStore(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(STORAGE_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(STORAGE_CHANGE_EVENT, callback);
  };
}

function getClientBannerVisibility(): boolean {
  try {
    return !window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return false;
  }
}

export function CookieConsentBanner({
  adsEnabled,
}: {
  adsEnabled: boolean;
}) {
  const visible = useSyncExternalStore(
    subscribeConsentStore,
    getClientBannerVisibility,
    () => false,
  );
  const [showPreferences, setShowPreferences] = useState(false);
  const [adPreference, setAdPreference] = useState(false);

  const savePreference = (allowAds: boolean) => {
    try {
      const payload: ConsentState = {
        essential: true,
        advertisingConsentReady: adsEnabled ? allowAds : false,
        acknowledgedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
    } catch {
      // ignore storage errors in restricted environments
    }
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie and privacy notice"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3.5 text-xs text-[var(--ink-primary)] shadow-lg"
    >
      <div className="editorial-container flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-3xl space-y-1">
          <p className="font-semibold text-[var(--ink-primary)]">
            Privacy &amp; Cookie Notice
          </p>
          <p className="leading-relaxed text-[var(--ink-secondary)]">
            {adsEnabled
              ? 'Global Insights Daily uses essential browser storage for site operation and supports user consent preferences for advertising where configured. Review our '
              : 'Global Insights Daily currently operates without third-party advertising trackers or analytics cookies. Essential browser storage is used only for basic site preferences. Review our '}
            <Link href="/cookie-policy" className="font-semibold text-[var(--accent)] underline">
              Cookie Policy
            </Link>{' '}
            and{' '}
            <Link href="/privacy-policy" className="font-semibold text-[var(--accent)] underline">
              Privacy Policy
            </Link>
            .
          </p>

          {showPreferences ? (
            <div className="mt-2 border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2.5">
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
                <input type="checkbox" checked disabled className="accent-[var(--accent)]" />
                <span>Essential functional storage (always active)</span>
              </label>
              {adsEnabled ? (
                <label className="mt-1.5 flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
                  <input
                    type="checkbox"
                    checked={adPreference}
                    onChange={(e) => setAdPreference(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  <span>Advertising cookies (only when Google-certified CMP is active)</span>
                </label>
              ) : (
                <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                  Advertising and third-party analytics technologies are currently disabled.
                </p>
              )}
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreferences((p) => !p)}
            className="rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)]"
          >
            {showPreferences ? 'Hide Preferences' : 'Preferences'}
          </button>
          {showPreferences ? (
            <button
              type="button"
              onClick={() => savePreference(adPreference)}
              className="rounded-[2px] bg-[var(--accent)] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
            >
              Save Preferences
            </button>
          ) : (
            <button
              type="button"
              onClick={() => savePreference(false)}
              className="rounded-[2px] bg-[var(--accent)] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
            >
              Acknowledge
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
