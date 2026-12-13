'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import ReCAPTCHA from 'react-google-recaptcha';

const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? '';

export interface GoogleRecaptchaHandle {
  reset: () => void;
}

export interface GoogleRecaptchaProps {
  onTokenChange: (token: string | null) => void;
  onExpired?: () => void;
  onError?: () => void;
  theme?: 'light' | 'dark';
  size?: 'normal' | 'compact';
  className?: string;
}

export const GoogleRecaptcha = forwardRef<GoogleRecaptchaHandle, GoogleRecaptchaProps>(
  function GoogleRecaptcha(
    { onTokenChange, onExpired, onError, theme = 'light', size = 'normal', className },
    ref,
  ) {
    const widgetRef = useRef<ReCAPTCHA | null>(null);
    const mountedRef = useRef(true);

    useEffect(() => {
      mountedRef.current = true;
      return () => {
        mountedRef.current = false;
        widgetRef.current = null;
      };
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        reset: () => {
          widgetRef.current?.reset();
          if (mountedRef.current) {
            onTokenChange(null);
          }
        },
      }),
      [onTokenChange],
    );

    if (!siteKey) {
      return (
        <p className="text-sm text-red-600">
          Google reCAPTCHA site key is missing. Please configure NEXT_PUBLIC_RECAPTCHA_SITE_KEY.
        </p>
      );
    }

    return (
      <div className={className ?? 'my-5 flex justify-center'}>
        <ReCAPTCHA
          ref={widgetRef}
          sitekey={siteKey}
          theme={theme}
          size={size}
          onChange={(token) => {
            if (!mountedRef.current) return;
            onTokenChange(token);
          }}
          onExpired={() => {
            if (!mountedRef.current) return;
            onTokenChange(null);
            onExpired?.();
          }}
          onErrored={() => {
            if (!mountedRef.current) return;
            onTokenChange(null);
            onError?.();
          }}
        />
      </div>
    );
  },
);
