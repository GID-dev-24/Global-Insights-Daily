import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { buildSiteMetadata } from '@/lib/seo/metadata';

const poppins = localFont({
  src: [
    { path: '../fonts/poppins-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/poppins-500.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/poppins-600.woff2', weight: '600', style: 'normal' },
    { path: '../fonts/poppins-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-poppins',
  display: 'swap',
});

export const metadata: Metadata = buildSiteMetadata();

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ffffff',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={poppins.variable}>
      <body className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--ink-primary)]">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
