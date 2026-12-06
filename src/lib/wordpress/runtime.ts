import 'server-only';

import { connection } from 'next/server';
import { isWordPressConfigured } from '@/lib/wordpress/client';

/**
 * Defer CMS-dependent Server Components to request time when WP_BASE_URL is configured.
 * Prevents `next build` workers from firing live WordPress REST bursts during deployment
 * while keeping offline static builds working when WP_BASE_URL is unset.
 */
export async function deferBuildToRequestWhenWordPressConfigured(): Promise<void> {
  if (isWordPressConfigured()) {
    await connection();
  }
}
